import { execFileSync } from 'node:child_process';
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const FRONT = process.env.FRONTEND_URL || 'http://127.0.0.1:8787';
const LOG = join(ROOT, 'v4-conversation', 'runs', 'comparacao-local.log');
mkdirSync(dirname(LOG), { recursive: true });
const log = (...a) => { const l = `[${new Date().toLocaleString('pt-BR')}] ${a.join(' ')}`; console.log(l); appendFileSync(LOG, l + '\n'); };
const LMS = join(homedir(), '.lmstudio', 'bin', process.platform === 'win32' ? 'lms.exe' : 'lms');
const Q4 = 'qwen/qwen3-4b-2507', Q2 = 'qwen/qwen3.5-2b';
const RUNS = {
  A: { nome: 'A · especialistas 2B, ATLAS e MAX 4B', modelos: { atlas: Q4, max: Q4, especialistas: Q2 } },
  B: { nome: 'B · todos no 4B', modelos: { atlas: Q4, max: Q4, especialistas: Q4 } },
};
const quais = (process.argv[2] || 'AB').toUpperCase().split('').filter((k) => RUNS[k]);
const md = readFileSync(join(ROOT, 'docs', 'briefing.md'), 'utf8');
const briefing = md.match(/```[a-z]*\n([\s\S]*?)```/)[1].trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (const k of quais) {
  const r = RUNS[k];
  try { execFileSync(LMS, ['unload', '--all'], { stdio: 'ignore' }); } catch { }
  const res = await fetch(FRONT + '/api/audits', { method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ briefing, engine: 'local', modelos: r.modelos, max_rodadas: 1 }) });
  const { id, error } = await res.json();
  if (!id) { log(`${r.nome}: não começou: ${error}`); continue; }
  log(`${r.nome}: começou · auditoria ${id}`);
  const t0 = Date.now();
  let a;
  for (;;) {
    await sleep(20000);
    try { a = await (await fetch(`${FRONT}/api/audits/${id}`)).json(); } catch { continue; }
    if (a.status !== 'running') break;
  }
  log(`${r.nome}: ${a.status} · execução ${a.executionId} · ${Math.round((Date.now() - t0) / 60000)} min · veredito ${a.result?.veredito || '-'}${a.error ? ' · ' + a.error : ''}`);
}
try { execFileSync(LMS, ['unload', '--all'], { stdio: 'ignore' }); } catch { }
log('fim');
