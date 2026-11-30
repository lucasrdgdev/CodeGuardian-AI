import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { executionFlow } from '../frontend/n8n-db.mjs';
import { evidenceMarkdown, metrics } from '../frontend/evidence.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'v4-conversation', 'runs');
mkdirSync(OUT, { recursive: true });
const args = process.argv.slice(2);
const opcao = (nome) => (args.find((a) => a.startsWith(`--${nome}=`)) || '').split('=').slice(1).join('=');
const TABELA = opcao('tabela') || 'tabela-comparativa';
const TITULO = opcao('titulo') || 'Comparação das execuções';
const pedidos = args.filter((a) => !a.startsWith('--')).map((a) => { const [id, rotulo] = a.split(':'); return { id, rotulo: rotulo || 'execucao' }; });
if (!pedidos.length) { console.log('Uso: node scripts/exportar-evidencias.mjs <execução>:<rótulo> ... [--tabela=nome] [--titulo="..."]'); process.exit(1); }

const linhas = [];
for (const { id, rotulo } of pedidos) {
  const f = executionFlow(id);
  if (!f) { console.log(`Execução ${id}: não encontrada no banco do n8n.`); continue; }
  const dia = new Date(String(f.startedAt).replace(' ', 'T') + 'Z').toLocaleDateString('sv-SE');
  const arq = join(OUT, `${dia}_exec${id}-${rotulo}-evidencias.md`);
  writeFileSync(arq, evidenceMarkdown(f));
  const m = metrics(f);
  console.log(`Execução ${id} (${f.status}): ${arq}`);
  linhas.push({ id, rotulo, m, f });
}

const min = (s) => (s == null ? '-' : s < 120 ? `${s} s` : `${(s / 60).toFixed(1).replace('.', ',')} min`);
const papel = (m, k) => (m.papeis[k] ? `\`${m.papeis[k].modelo}\` (${m.papeis[k].chamadas}×, ${min(Math.round(m.papeis[k].s))})` : '-');
const motor = (m, f) => (/Groq/.test(f.workflowId) ? 'API do Groq, modelo aberto' : !/Gem/.test(f.workflowId) ? 'PC da equipe (LM Studio)' : /^gemma/.test(m.papeis.specialists?.modelo || '') ? 'API do Google, modelo aberto' : 'API do Google (Gemini)');
const tabela = [
  `# ${TITULO}`, '',
  'Lido do banco do n8n por `scripts/exportar-evidencias.mjs`. Cada execução tem o seu arquivo de evidências, com a entrada e a saída reais de cada agente.', '',
  '| Execução | Onde rodou | ATLAS | Especialistas | MAX | Tempo | Chamadas | Tokens (entrada → saída) | Conversa | Barrados pelo código | Veredito |',
  '|---|---|---|---|---|---|---|---|---|---|---|',
  ...linhas.map(({ id, rotulo, m, f }) => `| #${id} ${rotulo} | ${motor(m, f)} | ${papel(m, 'ATLAS')} | ${papel(m, 'specialists')} | ${papel(m, 'MAX')} | ${min(m.segundos)} | ${m.chamadas} | ${m.tokens_entrada} → ${m.tokens_saida} | ${m.falas_no_canal} falas, ${m.replicas} réplicas, ${m.aceitas} aceitas, ${m.conflitos} conflitos${m.arbitragem ? ', o ATLAS arbitrou' : ''} | ${m.descartes_codigo} | ${m.veredito || f.status} (${m.correcoes ?? 0} correção) |`),
  ...linhas.flatMap(({ id, f }) => {
    const ag = f.passos.filter((p) => p.tipo === 'agente');
    const tentativas = ag.reduce((s, p) => s + (p.tentativas || 1), 0);
    if (tentativas === ag.length) return [];
    const modelo = Math.round(ag.reduce((s, p) => s + p.ms, 0) / 1000);
    return ['', `**#${id}:** ${tentativas} tentativas para ${ag.length} chamadas: a API recusou ${tentativas - ag.length} (ocupada ou no limite de pedidos por minuto) e o workflow esperou e tentou de novo. O modelo levou ${min(modelo)}; o resto dos ${min(metrics(f).segundos)} foi espera.`];
  }),
  '', '## Tempo de cada passo (segundos)', '',
  '| Passo | ' + linhas.map(({ id, rotulo }) => `#${id} ${rotulo}`).join(' | ') + ' |',
  '|---|' + linhas.map(() => '---|').join(''),
];
const FASE = { plan: 'plano', review: 'parecer', table: 'mesa redonda', reply: 'réplica', arb: 'arbitragem', report: 'relatório', check: 'revisão' };
const chave = (p) => `${p.agente} · ${FASE[p.fase] || p.fase}${p.rodada ? ' ' + p.rodada : ''}`;
const chaves = [];
for (const { f } of linhas) for (const p of f.passos.filter((x) => x.tipo === 'agente')) { const k = chave(p); if (!chaves.includes(k)) chaves.push(k); }
for (const k of chaves) {
  tabela.push(`| ${k} | ` + linhas.map(({ f }) => {
    const p = f.passos.find((x) => x.tipo === 'agente' && chave(x) === k);
    return p ? Math.round(p.ms / 1000) : '-';
  }).join(' | ') + ' |');
}
writeFileSync(join(OUT, `${TABELA}.md`), tabela.join('\n') + '\n');
console.log('Tabela:', join(OUT, `${TABELA}.md`));
