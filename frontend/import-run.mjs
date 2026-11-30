import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const [file, label] = process.argv.slice(2);
if (!file) { console.log('Usage: node frontend/import-run.mjs <run.json> [label]'); process.exit(1); }
const raw = readFileSync(file, 'utf8');
const run = JSON.parse(raw.slice(raw.indexOf('{')));
const final = run.roteiro_markdown ? run : run.data?.resultData?.runData?.['Final result']?.[0]?.data?.main?.[0]?.[0]?.json;
if (!final) { console.log('No "Final result" in this run: did it finish?'); process.exit(1); }

const passos = final.passos || String(final.roteiro_markdown || '').split(/\n---\n/).slice(1).map((b) => {
  const m = b.trim().match(/^## (.+)\n+([\s\S]*)$/);
  return m ? { etapa: m[1].trim(), texto: m[2].trim() } : null;
}).filter(Boolean);
const briefing = final.briefing || (String(final.roteiro_markdown).match(/## Briefing\n\n([\s\S]*?)\n\n---/) || [])[1] || '';
const inicio = final.inicio || (String(final.roteiro_markdown).match(/- Start: (\S+)/) || [])[1] || run.startedAt;
const d = new Date(inicio); const p = (n) => String(n).padStart(2, '0');
const id = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}_run`;
const audit = { id, status: 'done', startedAt: d.toISOString(), finishedAt: run.stoppedAt, briefing, source: label || 'imported n8n run', result: { ...final, passos } };
const dir = join(dirname(fileURLToPath(import.meta.url)), 'audits');
mkdirSync(dir, { recursive: true });
writeFileSync(join(dir, `${id}.json`), JSON.stringify(audit, null, 2));
console.log('Saved audit', id, `(${passos.length} steps, verdict ${final.veredito}, ${final.duracao_s} s)`);
