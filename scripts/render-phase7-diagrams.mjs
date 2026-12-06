import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const root = process.cwd();
const sourceDir = path.join(root, 'docs', 'arquitetura', 'diagramas');
const outputDir = path.join(sourceDir, 'png');
const run = promisify(execFile);
const windows = process.platform === 'win32';
const npx = windows ? 'npx.cmd' : 'npx';

await mkdir(outputDir, { recursive: true });

const files = (await readdir(sourceDir, { withFileTypes: true }))
  .filter(entry => entry.isFile() && entry.name.endsWith('.mmd'))
  .map(entry => entry.name)
  .sort();

if (files.length === 0) throw new Error('Nenhum diagrama .mmd encontrado.');

for (const file of files) {
  await readFile(path.join(sourceDir, file), 'utf8');
  const output = file.replace(/\.mmd$/i, '.png');
  const inputPath = path.join(sourceDir, file);
  const outputPath = path.join(outputDir, output);
  const input = path.relative(root, inputPath);
  const destination = path.relative(root, outputPath);
  const args = [
    '--yes', '@mermaid-js/mermaid-cli',
    '-i', input,
    '-o', destination,
    '-b', 'white', '--quiet',
  ];
  if (windows) {
    // Use paths relative to cwd so a repository under a directory with spaces
    // never needs to be interpolated into a shell command.
    const command = `npx --yes @mermaid-js/mermaid-cli -i ${input} -o ${destination} -b white --quiet`;
    await run(process.env.ComSpec ?? 'cmd.exe', ['/d', '/c', command], {
      cwd: root, windowsHide: true, maxBuffer: 8 * 1024 * 1024,
    });
  } else {
    await run(npx, args, { cwd: root, maxBuffer: 8 * 1024 * 1024 });
  }
  console.log(`gerado ${output}`);
}

console.log(`total ${files.length} PNG(s) em ${path.relative(root, outputDir)}`);
