import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'v4-conversation', 'runs', 'versoes');
const ESPERA = Number(process.env.CG_ESPERA ?? 25);
mkdirSync(OUT, { recursive: true });
const md = readFileSync(join(ROOT, 'docs', 'briefing-defeitos-plantados.md'), 'utf8');
const faculdade = md.match(/```[a-z]*\n([\s\S]*?)```/)[1].trim();

for (const provedor of ['lmstudio', 'groq']) {
  for (const n of [1, 2, 3]) {
    execFileSync(process.execPath, [join(ROOT, 'scripts', 'gerar-workflow.mjs')], { cwd: ROOT, stdio: 'ignore',
      env: { ...process.env, CG_PROVEDOR: provedor, CG_VERSAO: String(n), CG_SAIDA: OUT } });
    const arq = join(OUT, `v${n}${provedor === 'groq' ? '-groq' : ''}.json`);
    const w = JSON.parse(readFileSync(arq, 'utf8'));
    const nuvem = provedor === 'groq';
    w.id = `CodeGuardianAIv${n}${nuvem ? 'Groq' : 'Faculdade'}`;
    w.name += ' · teste da faculdade';
    for (const no of w.nodes) {
      if (no.name === 'Initial state') {
        const m = no.parameters.jsCode.match(/const (BRIEFING\w*) = ("(?:[^"\\]|\\.)*");/);
        no.parameters.jsCode = no.parameters.jsCode.replace(m[0], () => `const ${m[1]} = ${JSON.stringify(faculdade)};`);
      }
      if (no.webhookId) no.webhookId = `cg-versoes-v${n}-${provedor}`;
      if (nuvem && no.type.includes('lmChatOpenAi')) Object.assign(no.parameters.options, { timeout: 180000, maxRetries: 6, extraBody: "={{ JSON.stringify({ reasoning_effort: 'low' }) }}" });
    }
    let esperas = 0;
    if (nuvem) {
      for (const ag of w.nodes.filter((x) => x.type.includes('langchain.agent'))) {
        Object.assign(ag, { retryOnFail: true, maxTries: 5, waitBetweenTries: 5000 });
        const nome = `Wait · ${ag.name}`;
        for (const saidas of Object.values(w.connections)) for (const lista of saidas.main || []) for (const c of lista || []) if (c.node === ag.name) c.node = nome;
        w.connections[nome] = { main: [[{ node: ag.name, type: 'main', index: 0 }]] };
        w.nodes.push({ id: `espera${++esperas}`, name: nome, type: 'n8n-nodes-base.wait', typeVersion: 1.1, position: [ag.position[0] - 120, ag.position[1] - 160],
          parameters: { amount: ESPERA, unit: 'seconds' }, webhookId: `cg-versoes-espera-v${n}-${esperas}` });
      }
    }
    writeFileSync(arq, JSON.stringify(w, null, 2));
    console.log(`${arq} · id ${w.id}${esperas ? ` · ${esperas} esperas de ${ESPERA} s` : ''}`);
  }
}
