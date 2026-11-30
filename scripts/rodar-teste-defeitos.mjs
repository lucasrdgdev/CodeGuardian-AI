import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FRONT = process.env.FRONTEND_URL || 'http://127.0.0.1:8787';
const LOG = join(ROOT, 'v4-conversation', 'runs', 'teste-defeitos.log');
const log = (...a) => { const l = `[${new Date().toLocaleString('pt-BR')}] ${a.join(' ')}`; console.log(l); appendFileSync(LOG, l + '\n'); };
const LMS = join(homedir(), '.lmstudio', 'bin', process.platform === 'win32' ? 'lms.exe' : 'lms');
const Q4 = 'qwen/qwen3-4b-2507', Q2 = 'qwen/qwen3.5-2b', FL = 'gemini-3.6-flash', FL35 = 'gemini-3.5-flash', GM = 'gemma-4-26b-a4b-it', GQ = 'openai/gpt-oss-120b';
const RUNS = {
  flash: { nome: 'Gemini 3.6 Flash', engine: 'gemini', modelos: { atlas: FL, max: FL, especialistas: FL } },
  flash35: { nome: 'Gemini 3.5 Flash', engine: 'gemini', modelos: { atlas: FL35, max: FL35, especialistas: FL35 } },
  gemma: { nome: 'Gemma 4 26B-A4B (open model)', engine: 'gemini', modelos: { atlas: GM, max: GM, especialistas: GM } },
  groq: { nome: 'GPT-OSS 120B (Groq)', engine: 'groq', modelos: { atlas: GQ, max: GQ, especialistas: GQ } },
  A: { nome: 'local A · specialists 2B, ATLAS and MAX 4B', engine: 'local', modelos: { atlas: Q4, max: Q4, especialistas: Q2 } },
  B: { nome: 'local B · all 4B', engine: 'local', modelos: { atlas: Q4, max: Q4, especialistas: Q4 } },
};
const quais = process.argv.slice(2).length ? process.argv.slice(2) : ['flash', 'gemma', 'A', 'B'];
const md = readFileSync(join(ROOT, 'docs', 'briefing-defeitos-plantados.md'), 'utf8').replace(/\r\n/g, '\n');
const briefing = md.match(/```[a-z]*\n([\s\S]*?)```/)[1].trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function rodar(k) {
  const r = RUNS[k];
  if (r.engine === 'local') { try { execFileSync(LMS, ['unload', '--all'], { stdio: 'ignore' }); } catch { } }
  const res = await fetch(FRONT + '/api/audits', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ briefing, engine: r.engine, modelos: r.modelos, max_rodadas: 1 }) });
  const { id, error } = await res.json();
  if (!id) { log(`${r.nome}: did not start: ${error}`); return; }
  log(`${r.nome}: started · audit ${id}`);
  const t0 = Date.now();
  let a;
  for (;;) {
    await sleep(20000);
    try { a = await (await fetch(`${FRONT}/api/audits/${id}`)).json(); } catch { continue; }
    if (a.status !== 'running') break;
  }
  log(`${r.nome}: ${a.status} · execution ${a.executionId} · ${Math.round((Date.now() - t0) / 60000)} min · verdict ${a.result?.veredito || '-'}${a.error ? ' · ' + a.error : ''}`);
}

const nuvem = quais.filter((k) => ['gemini', 'groq'].includes(RUNS[k]?.engine));
const locais = quais.filter((k) => RUNS[k]?.engine === 'local');
await Promise.all([
  ...nuvem.map((k) => rodar(k)),
  (async () => { for (const k of locais) await rodar(k); })(),
]);
if (locais.length) { try { execFileSync(LMS, ['unload', '--all'], { stdio: 'ignore' }); } catch { } }
log('end');
