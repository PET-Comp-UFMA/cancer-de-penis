# ADR 0006 — Avaliação transitória server-side

## Decisão

O cliente envia somente `publishedRevision` e pares `questionId`/`optionId` ao endpoint `POST /api/avaliacoes/:catalogKey`. O servidor relê o snapshot publicado uma vez, valida a revisão e as respostas, calcula o resultado em memória e devolve apenas revisão, score, percentual e faixa.

Não há persistência, tabela, migration, log, analytics ou armazenamento de respostas, identidade ou score individual.

## Privacidade e contrato

O snapshot é obtido por uma porta local de leitura e convertido a partir da projeção pública já existente. Pesos, scores e faixas enviados pelo cliente são ignorados. Respostas incompletas, duplicadas, desconhecidas ou incompatíveis retornam erro sem ecoar o payload.

## Compatibilidade

O scoring anterior permanece disponível como reexport de compatibilidade. O resultado continua read-once e apenas em memória no contexto da sessão do navegador.
