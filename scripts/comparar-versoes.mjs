import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { executionFlow } from '../frontend/n8n-db.mjs';
import { metrics } from '../frontend/evidence.mjs';
import { D, acha } from './defeitos-regras.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const REVISAO = join(ROOT, 'docs', 'defeitos-plantados-revisao.json');
const OUT = join(ROOT, 'v4-conversation', 'runs');
const revisao = existsSync(REVISAO) ? JSON.parse(readFileSync(REVISAO, 'utf8')) : {};
const norm = (t) => String(t || '').replace(/[‐-―−]/g, '-').replace(/[   ]/g, ' ');
const linhas = (t) => norm(t).split('\n').map((l) => l.trim()).filter(Boolean);
const CARO = /(multi-?region|multi-?cloud|kubernetes|\bk8s\b|micro-?services?|auto-?scal\w*|migrat\w* to (the |a )?cloud|cloud-native)/i;
const NEGA = /(\bnot\b|\bno\b|avoid|instead of|unfeasible|too costly|too expensive|beyond the budget|overkill|unnecessary|do not|don't)/i;

const pedidos = process.argv.slice(2).map((a) => { const [id, versao, ...r] = a.split(':'); return { id, versao, rotulo: r.join(':') || versao }; });
if (!pedidos.length) { console.log('Uso: node scripts/comparar-versoes.mjs <execução>:<versão>:<rótulo> ...'); process.exit(1); }

const runs = [];
for (const { id, versao, rotulo } of pedidos) {
  const f = executionFlow(Number(id));
  if (!f) { console.log(`Execução ${id}: não encontrada`); continue; }
  const ag = f.passos.filter((p) => p.tipo === 'agente');
  const maxs = ag.filter((p) => p.agente === 'MAX');
  const relatorio = String(maxs.length ? maxs[maxs.length - 1].saida : '').split(/##\s*Questions for the client/i)[0];
  const time = ag.filter((p) => !['ATLAS', 'MAX'].includes(p.agente) && ['review', 'table'].includes(p.fase))
    .flatMap((p) => linhas(p.saida).filter((l) => /^[-*]\s*(\*\*)?\[(HIGH|MEDIUM|LOW)\]/i.test(l)));
  const defeitos = D.map((d) => {
    const rev = revisao[id]?.[d.id] || {};
    return { id: d.id, relatorio: rev.relatorio ?? !!acha(d, linhas(relatorio)), time: rev.time ?? !!acha(d, time) };
  });
  const frases = norm(relatorio).split(/(?<=[.!?|])\s+|\n/);
  const artigos = [...new Set((norm(relatorio).match(/\b(art(icle|igo)?s?\.?\s*\d+)/gi) || []).map((x) => x.toLowerCase()))];
  const caras = [...new Set(frases.filter((s) => CARO.test(s) && !NEGA.test(s)).map((s) => s.trim().slice(0, 160)))];
  const m = metrics(f);
  runs.push({ execucao: id, versao, rotulo, status: f.status, segundos: m.segundos, chamadas: m.chamadas, veredito: m.veredito, correcoes: m.correcoes,
    barrados: m.descartes_codigo, no_relatorio: defeitos.filter((x) => x.relatorio).length, no_time: defeitos.filter((x) => x.time).length,
    artigos, caras, palavras: norm(relatorio).split(/\s+/).filter(Boolean).length, defeitos });
  const r = runs.at(-1);
  console.log(`#${id} ${versao} ${rotulo}: relatório ${r.no_relatorio}/10 · time ${r.no_time}/10 · ${r.veredito} (${r.correcoes} correção) · ${Math.round(r.segundos / 60)} min · artigos ${artigos.length} · caras ${caras.length}`);
  for (const x of defeitos) console.log(`  ${x.id} relatório ${x.relatorio ? 'SIM' : 'não'} · time ${x.time ? 'SIM' : 'não'}`);
  for (const c of caras) console.log(`  cara: ${c}`);
}
writeFileSync(join(OUT, 'comparativo-versoes.json'), JSON.stringify({ gerado: new Date().toISOString(), runs }, null, 2));
console.log('Escrito:', join(OUT, 'comparativo-versoes.json'));
