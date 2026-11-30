import { readFileSync, appendFileSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const PROVEDOR = process.env.CG_PROVEDOR || 'lmstudio';
const CFG = {
  lmstudio: { url: process.env.CG_LMSTUDIO_URL || 'http://127.0.0.1:1234/v1', key: 'lm-studio' },
  gemini: { url: 'https://generativelanguage.googleapis.com/v1beta/openai', key: process.env.GEMINI_API_KEY },
}[PROVEDOR];
if (!CFG) throw new Error('CG_PROVEDOR deve ser lmstudio ou gemini');
if (!CFG.key) throw new Error('Defina a variável de ambiente GEMINI_API_KEY antes de rodar com o Gemini.');

const bloco = (file) => readFileSync(join(ROOT, file), 'utf8').match(/```[a-z]*\n([\s\S]*?)```/)[1].trim();
const SYS = bloco('agentes/02-requisitos.md');
const BRIEFING = bloco('docs/briefing.md');
const PLANO = `Summary: AgendaViva is an appointment scheduling system for a clinic with 3 locations (patients, front desk and doctors).
Guiding questions for Requirements: Are the acceptance criteria for cancellation and reminders measurable? How will sensitive data (CPF, health) be collected and validated?`;
const USER = `#BRIEFING
${BRIEFING}
#BRIEFING
#PLAN
${PLANO}
#PLAN
#PREVIOUS_SUMMARIES
You are the first specialist.
#PREVIOUS_SUMMARIES`;
const SECOES = ['Findings', 'gaps', 'Points of attention', 'Summary for the team'];

async function medir(modelo) {
  const t0 = Date.now();
  let tPrimeiro = null, texto = '', raciocinio = '', usage = null, buf = '';
  const r = await fetch(`${CFG.url}/chat/completions`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${CFG.key}` },
    body: JSON.stringify({
      model: modelo, temperature: 0.3, max_tokens: PROVEDOR === 'gemini' ? 8000 : 1300, stream: true,
      stream_options: { include_usage: true },
      messages: [{ role: 'system', content: SYS }, { role: 'user', content: USER }],
    }),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 300)}`);
  for await (const pedaco of r.body) {
    buf += Buffer.from(pedaco).toString('utf8');
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const linha = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!linha.startsWith('data:') || linha.includes('[DONE]')) continue;
      const d = JSON.parse(linha.slice(5));
      if (d.usage) usage = d.usage;
      const delta = d.choices?.[0]?.delta || {};
      if ((delta.content || delta.reasoning_content) && tPrimeiro === null) tPrimeiro = Date.now();
      if (delta.content) texto += delta.content;
      if (delta.reasoning_content) raciocinio += delta.reasoning_content;
    }
  }
  const total = (Date.now() - t0) / 1000;
  const leitura = ((tPrimeiro ?? Date.now()) - t0) / 1000;
  const entrada = usage?.prompt_tokens ?? Math.round((SYS.length + USER.length) / 3.5);
  const saida = usage?.completion_tokens ?? Math.round((texto.length + raciocinio.length) / 3.5);
  const formato = SECOES.filter(s => new RegExp('#+\\s*' + s, 'i').test(texto)).length;
  const achados = (texto.match(/\[(HIGH|MEDIUM|LOW)\]|\*\*(HIGH|MEDIUM|LOW)\*\*/gi) || []).length;
  return {
    modelo, total, leitura, entrada, saida,
    velLeitura: entrada / Math.max(leitura, 0.01),
    velEscrita: saida / Math.max(total - leitura, 0.01),
    formato, achados, pensou: raciocinio.length > 0, texto,
  };
}

const modelos = process.argv.slice(2);
if (!modelos.length) { console.log('Informe pelo menos um modelo. Ex.: node scripts/benchmark-llm.mjs qwen/qwen3-4b-2507'); process.exit(1); }

mkdirSync(join(ROOT, 'execucoes'), { recursive: true });
const arq = join(ROOT, 'execucoes', 'benchmark-llm.md');
if (!existsSync(arq)) {
  writeFileSync(arq, `# Benchmark de LLMs (tarefa: parecer da CLARA)

Gerado por \`scripts/benchmark-llm.mjs\`. Mesma tarefa para todos os modelos.
**Estimativa do workflow v2** = tempo desta tarefa x ~11 chamadas (aproximação: o Relatório é mais pesado e o revisor mais leve).

| Data | Provedor | Modelo | Tempo | Leitura (tok/s) | Escrita (tok/s) | Tokens entrada/saída | Formato (0–4) | Achados | Pensou? | Estimativa v2 |
|---|---|---|---|---|---|---|---|---|---|---|
`);
}

for (const m of modelos) {
  process.stdout.write(`\n>> ${m} ... `);
  try {
    const r = await medir(m);
    const est = Math.round((r.total * 11) / 60);
    console.log(`${r.total.toFixed(0)} s | leitura ${r.velLeitura.toFixed(1)} tok/s | escrita ${r.velEscrita.toFixed(1)} tok/s | formato ${r.formato}/4 | ${r.achados} achados | v2 ≈ ${est} min`);
    appendFileSync(arq, `| ${new Date().toISOString().slice(0, 16).replace('T', ' ')} | ${PROVEDOR} | \`${m}\` | ${r.total.toFixed(0)} s | ${r.velLeitura.toFixed(1)} | ${r.velEscrita.toFixed(1)} | ${r.entrada}/${r.saida} | ${r.formato} | ${r.achados} | ${r.pensou ? 'sim' : 'não'} | ~${est} min |\n`);
    const saidaArq = join(ROOT, 'execucoes', `benchmark-${m.replace(/[^a-z0-9.-]+/gi, '_')}.md`);
    writeFileSync(saidaArq, `# ${m} (${PROVEDOR})\n\n${r.texto}\n`);
  } catch (e) {
    console.log('ERRO:', e.message);
  }
}
console.log(`\nResultados em execucoes/benchmark-llm.md`);
