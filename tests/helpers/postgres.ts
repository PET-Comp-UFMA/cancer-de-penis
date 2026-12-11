import { execFile, spawn, type ChildProcess } from 'node:child_process';
import { promisify } from 'node:util';
import { setTimeout as delay } from 'node:timers/promises';
import { createServer } from 'node:net';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomBytes, randomUUID } from 'node:crypto';
import { Pool } from 'pg';

const BIN = process.env.PG_BIN || process.env.PG18local || 'C:\\Program Files\\PostgreSQL\\18\\bin';
const root = path.resolve(process.cwd());
const EXE = process.platform === 'win32' ? '.exe' : '';

export function freePort() {
  return new Promise<number>((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const port = (server.address() as { port: number }).port;
      server.close(() => resolve(port));
    });
  });
}

const fixtureRoot = path.join(root, '.auth-test');

/** Remove only one execution-owned fixture directory; junctions are never traversed. */
export async function removeOwnedTempDirectory(directory: string, namePattern: RegExp) {
  const resolved = path.resolve(directory);
  if (path.relative(fixtureRoot, path.dirname(resolved)) || !namePattern.test(path.basename(resolved))) {
    throw new Error(`Refusing to remove unexpected test directory: ${resolved}`);
  }
  let stats;
  try { stats = await fs.lstat(resolved); } catch (error: unknown) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw error;
  }
  const expected = path.join(await fs.realpath(root), '.auth-test', path.basename(resolved));
  if (!stats.isDirectory() || stats.isSymbolicLink() || path.relative(expected, await fs.realpath(resolved))) {
    console.warn(`Test fixture cleanup skipped for non-directory target: ${resolved}`);
    return false;
  }
  try {
    await fs.rm(resolved, { recursive: true, force: true, maxRetries: 2, retryDelay: 100 });
    return true;
  } catch (error) {
    console.warn(`Test fixture cleanup could not remove ${resolved}: ${error instanceof Error ? error.message : String(error)}`);
    return false;
  }
}

export async function stopProcessTree(child: ChildProcess) {
  if (child.pid === undefined || child.exitCode !== null || child.signalCode !== null) return false;
  try {
    if (process.platform === 'win32') {
      await promisify(execFile)('taskkill.exe', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true, timeout: 10_000 });
      return true;
    }
    // These Next servers start in their own POSIX process group.
    process.kill(-child.pid, 'SIGTERM');
    const deadline = Date.now() + 10_000;
    while (Date.now() < deadline) {
      await delay(100);
      process.kill(-child.pid, 0);
    }
  } catch (error) {
    if (process.platform !== 'win32' && (error as NodeJS.ErrnoException).code === 'ESRCH') return true;
  }
  console.warn(`Could not confirm shutdown of test server ${child.pid}; keeping its fixture.`);
  return false;
}

function run(file: string, args: string[], env?: NodeJS.ProcessEnv) {
  return new Promise<void>((resolve, reject) => {
    // pg_ctl starts a daemon. Inherited pipes can keep execFile callbacks pending on Windows.
    const child = spawn(file, args, { windowsHide: true, env, stdio: 'ignore' });
    child.once('exit', code => code === 0 ? resolve() : reject(new Error(`${path.basename(file)} failed (${code})`)));
    child.on('error', reject);
  });
}

export type PostgresFixture = {
  url: string;
  pool: Pool;
  query: Pool['query'];
  stop: () => Promise<void>;
};

export async function startPostgres(): Promise<PostgresFixture> {
  const id = randomUUID();
  const dataDir = path.join(root, '.auth-test', id);
  await fs.mkdir(dataDir, { recursive: true });
  const password = randomBytes(32).toString('base64url');
  // initdb exige que o diretório de dados esteja vazio; mantenha o pwfile ao lado.
  const pwFile = path.join(root, '.auth-test', `${id}.pw`);
  const logFile = path.join(dataDir, 'postgres.log');
  await fs.writeFile(pwFile, password, { mode: 0o600 });
  const port = await freePort();
  const env = { ...process.env, PGCLIENTENCODING: 'UTF8' };
  try {
    await run(path.join(BIN, `initdb${EXE}`), ['-D', dataDir, '-U', 'postgres', '--pwfile', pwFile, '--auth=scram-sha-256', '--no-locale'], env);
  } finally { await fs.unlink(pwFile).catch(() => undefined); }
  const options = `-h 127.0.0.1 -p ${port}`;
  let pool: Pool | undefined;
  try {
    await run(path.join(BIN, `pg_ctl${EXE}`), ['-D', dataDir, '-o', options, '-w', 'start', '-l', logFile], env);
    const url = `postgresql://postgres:${encodeURIComponent(password)}@127.0.0.1:${port}/postgres?sslmode=disable`;
    pool = new Pool({ connectionString: url, max: 4, connectionTimeoutMillis: 5000 });
    await pool.query('select 1');
    return {
      url, pool, query: pool.query.bind(pool) as Pool['query'],
      stop: async () => {
        await pool?.end().catch(() => undefined);
        try {
          await run(path.join(BIN, `pg_ctl${EXE}`), ['-D', dataDir, '-m', 'fast', '-w', 'stop'], env);
          await removeOwnedTempDirectory(dataDir, /^[0-9a-f-]{36}$/);
        } catch {
          console.warn(`PostgreSQL shutdown was not confirmed; fixture retained: ${dataDir}`);
        }
      },
    };
  } catch (error) {
    await pool?.end().catch(() => undefined);
    try {
      await run(path.join(BIN, `pg_ctl${EXE}`), ['-D', dataDir, '-m', 'fast', '-w', 'stop'], env);
      await removeOwnedTempDirectory(dataDir, /^[0-9a-f-]{36}$/);
    } catch {
      console.warn(`PostgreSQL shutdown was not confirmed; fixture retained: ${dataDir}`);
    }
    throw error;
  }
}

export async function waitForHttp(url: string, child?: ChildProcess) {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.status === 200) return;
    } catch { /* process is still starting */ }
    if (child?.exitCode !== null && child?.exitCode !== undefined) throw new Error(`Next exited with ${child.exitCode}`);
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

export async function startNext(databaseUrl: string, origin: string) {
  const port = Number(new URL(origin).port);
  if (!port) throw new Error('startNext requires an origin with an allocated port');
  const child = spawn(process.execPath, [path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next'), 'dev', '--webpack', '-p', String(port)], {
    cwd: root, detached: process.platform !== 'win32', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, DATABASE_URL: databaseUrl, DATABASE_SSL: 'false', APP_ORIGIN: origin, AUTH_SECRET: randomBytes(32).toString('base64url') },
  });
  // Consume output without exposing process environment, connection strings or credentials.
  child.stdout?.resume(); child.stderr?.resume();
  try { await waitForHttp(`${origin}/api/auth/session`, child); } catch (error) {
    await stopProcessTree(child);
    throw error;
  }
  return {
    baseUrl: origin,
    stop: () => stopProcessTree(child),
  };
}
