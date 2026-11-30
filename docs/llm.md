# Escolha da LLM

A escolha e o teste da LLM **contam nota**. O **Gemma 3 1B** é proibido.

## 1. Restrição de hardware (máquina do Lucas)

| Item | Valor |
|---|---|
| CPU | AMD Ryzen 5 3400G (4 núcleos / 8 threads) |
| GPU | Radeon Vega 11 integrada (usa parte da RAM) |
| RAM | 8 GB no total, ~6 GB disponíveis para o sistema |
| Já instalado | Node.js, n8n, LM Studio (`lms`) |
| Modelos baixados | `qwen2.5-3b-instruct` (1,9 GB), `qwen2.5-vl-3b-instruct`, `nomic-embed-text` |

**Consequência:** nesta máquina cabem modelos de **até ~4B em Q4**. Um 7B–8B Q4 (~4,5–5 GB) tende a não caber junto com o Windows, o n8n e o navegador. Com 8 agentes em sequência, cada execução completa deve levar **vários minutos**. Por isso o professor sugeriu **gravar um vídeo** para a apresentação final.

**Saídas:**
1. Rodar o LM Studio em uma máquina mais forte da equipe e ligar "Serve on Local Network" nele. No n8n de cada um, a base URL passa a ser `http://<IP-da-máquina>:1234/v1`. O resto não muda.
2. Usar um modelo de 3–4B nesta máquina para desenvolver, e o modelo maior só na demo.
3. Aumentar o **context length** do modelo no LM Studio para **8192** (o padrão costuma ser 4096 e é pouco para o Relatório).

## 2. Candidatos (pesquisa de 12/11/2026)

### Por que está lento e o que procurar
- Na execução 4, este PC **leu ~7,5 tokens/s e escreveu ~8 tokens/s** com o Qwen3 4B. Foram 52 mil tokens, ou 97 min.
- No processador, a velocidade depende dos **parâmetros ativos**: quanto menos o modelo "liga" por token, mais rápido ele vai.
- Por isso valem duas famílias:
  1. Modelos densos pequenos e recentes (2–4B), que ficaram muito melhores em 2026.
  2. Modelos MoE (*mixture of experts*), que têm muitos parâmetros no total, mas ativam só 1–4B por token. Eles têm qualidade de modelo grande com velocidade de modelo pequeno, mas **ocupam a RAM do modelo inteiro**.
- O Windows mostra só **5,9 GB** de RAM, porque a GPU integrada reserva o resto, e sobram ~2,5 GB livres. Neste PC, então, o arquivo do modelo precisa ter **até ~3 GB**.

### Para ESTE PC (8 GB, só processador)

| Modelo (nome para buscar no LM Studio) | Tipo | Arquivo Q4 | Expectativa | Observação |
|---|---|---|---|---|
| `qwen/qwen3-4b-2507` | denso 4B | 2,5 GB | é a **linha de base** (~97 min no v2 completo) | o atual |
| **Qwen3.5 2B** (`qwen/qwen3.5-2b`) | denso 2B, mar/2026 | ~1,5 GB | **~2x mais rápido** | multilíngue forte. O raciocínio vem desligado nos pequenos; conferir se não "pensa" |
| **Qwen3.5 4B** (`qwen/qwen3.5-4b`) | denso 4B, mar/2026 | ~3 GB | parecido com o atual, **mais inteligente** | há relatos de que "pensa demais" em prompts simples |
| **Gemma 4 E2B** (`google/gemma-4-e2b`) | 2,3B efetivos, mar/2026 | ~3 GB | ~2x mais rápido | o proibido é o Gemma **3 1B**; Gemma 4 é outra geração |
| **Granite 4 Micro 3B** (IBM) | denso 3B | ~2 GB | ~1,3x mais rápido | foco em seguir instruções e ferramentas; português não confirmado |
| **LFM2.5 1.2B** (Liquid AI) | híbrido 1,2B | <1 GB | **~3x mais rápido** | feito para CPU; arriscado na qualidade do Relatório |
| Phi-4-mini 3.8B | denso 3,8B | 2,5 GB | parecido com o atual | bom em lógica; português mais fraco |

### Para o PC da faculdade (16 GB)

| Modelo | Tipo | Arquivo Q4 | Expectativa | Observação |
|---|---|---|---|---|
| **LFM2.5-8B-A1B** (Liquid AI) | MoE, ~1,5B ativos | ~5 GB | **muito rápido no processador** | **a melhor aposta de velocidade** com qualidade de ~8B |
| **Granite 4.0 H Tiny** (IBM) | MoE, 7B total e 1B ativo | ~4 GB | muito rápido | alternativa ao LFM |
| **Qwen3.5 9B** | denso 9B | ~6 GB | ~2x mais lento que o 4B, **muito mais inteligente** | o melhor para qualidade; serve para a gravação final |
| **Gemma 4 E4B** | 4,5B efetivos | ~5 GB | parecido com o Qwen3 4B | segunda opção de qualidade |
| gpt-oss-20b (OpenAI) | MoE, 3,6B ativos | ~12–14 GB | médio | **no limite** dos 16 GB, sobra pouco para contexto. Só se a máquina tiver GPU |
| Qwen3.5-35B-A3B | MoE, 3B ativos | ~22 GB | — | **não cabe** em 16 GB |

### Gemini (API na nuvem), só para desenvolver
- Para que serve: testar a **arquitetura e os prompts** em segundos, com um modelo forte. Se o fluxo funciona bem no Gemini e mal no modelo local, o problema é o modelo, e não a arquitetura.
- Não substitui o local: o enunciado exige **LM Studio**, e a entrega precisa rodar com LLM local.
- Configuração:
  - endpoint compatível com OpenAI: `https://generativelanguage.googleapis.com/v1beta/openai/`;
  - modelo padrão no gerador: `gemini-3-flash-preview`.
- Plano gratuito: ~10–15 requisições por minuto e algumas centenas por dia, conforme o modelo. Uma execução do v2 usa ~11, então cabe folgado. Os limites reais aparecem em aistudio.google.com/rate-limit.
- Os modelos Gemini 3 sempre "pensam" um pouco antes de responder. Por isso o gerador dá mais limite de tokens no modo Gemini.
- Privacidade: o briefing é fictício, então pode ir para a nuvem. **Não use dados reais de clientes** nesse modo.

### Como decidir: 3 a 5 minutos por modelo, sem rodar o workflow
Use `scripts/benchmark-llm.mjs`. Ele roda **uma tarefa real** (o parecer da CLARA), mede a velocidade de leitura e de escrita, confere o formato e estima o tempo do v2 inteiro. O resultado vai para `execucoes/benchmark-llm.md`.

```bash
node scripts/benchmark-llm.mjs qwen/qwen3-4b-2507 qwen/qwen3.5-2b google/gemma-4-e2b
```

**Meta:** estimativa do v2 em **até 40 min** neste PC, no modo rápido, e formato 4/4.

## 3. Protocolo de teste (gera evidência para a apresentação)

Rodar **o mesmo briefing** com cada modelo candidato e preencher a tabela:

| Modelo | Tempo total | Tokens totais | Seguiu o formato de saída? (0–8 agentes) | Inventou fatos fora do briefing? | Apontou as lacunas? | Qualidade do relatório (1–5) |
|---|---|---|---|---|---|---|
| qwen2.5-3b-instruct | 14–17 min | ~20 mil | 4/4 pareceres; revisor fugiu do formato na 1ª rodada | sim (banco distribuído, "ligações") | sim (Requisitos) | 2 |
| **qwen3-4b-2507 (escolhido)** | 20 min | ~11,4 mil | 2/2 pareceres + revisor no formato; parecer da CLARA cortado pelo limite de tokens | pouco (exagero de infraestrutura no TITO) | sim, 5 lacunas concretas | 4 |
| qwen3.5-2b (em todos) | v2: **16 min** (benchmark: 75 s por parecer, 4x mais rápido que o Qwen3 4B) | ~33 mil | 6/6 pareceres; Relatório cortado na rodada 0 | sim ("biométrica (CPF/DNA)", severidade "CRÍTICA"); Relatório **contrariou as decisões** e o revisor não viu | sim | 2 |
| híbrido: 2B nos especialistas + 4B no Orquestrador e no Relatório (exec. 6) | v2: **37 min** (o MAX no 4B levou 22 min das 2 rodadas) | ~32 mil | 6/6 pareceres + revisor no formato | pouco (o revisor achou que o WhatsApp não estava no briefing) | sim | 4 |
| **híbrido + entrada do Relatório compactada (escolhido, exec. 7)** | v2: **22 min**, aprovado na rodada 0 | ~23 mil | 6/6 pareceres + revisor no formato | pouco (o revisor aceitou "FTP mantido" como decisão) | sim | 3–4 (relatório mais enxuto) |
| híbrido + especialistas independentes + checklist do revisor obrigatório (exec. 11) | v2: **22 min**, aprovado na rodada 0 | ~24 mil | 6/6 pareceres + revisor com checklist a–d | pouco ("FTP não atende à LGPD"; o revisor marcou tudo ok) | sim | 3–4 |
| **em inglês**, mesma config. da exec. 11 (exec. 14) | v2: **18 min** com 2 rodadas do relatório | ~22 mil | 6/6 pareceres + revisor com checklist; MAX inverteu a escala das notas | sim (artigos da LGPD inventados; TESSA copiou o exemplo) | sim | 3 |
| em inglês + 4 ajustes: revisor vê os pareceres, escala da nota explícita (exec. 16) | v2: **20 min** com 2 rodadas | ~23 mil | 6/6 + notas coerentes (3–5); revisor 4B com alarmes falsos | pouco ("no health plan data stored"; DUDA copiou o exemplo) | sim | 3–4 |
| **em inglês + item a) conferido no código (exec. 17)** | v2: **26 min** com 2 rodadas (PC possivelmente ocupado) | ~24 mil | 6/6 + notas coerentes; aprovado na rodada 1 | a arbitragem inventou "LGPD Art. 18"; o revisor pegou na rodada 0 | sim | 3–4 |
| **v1 com os 8 agentes, sem arbitragem (exec. 21)** | v1: **23 min** com 2 rodadas | ~20 mil | 6/6 pareceres + notas coerentes; revisor 4B com 2 alarmes falsos no item c) | pouco (VERA citou artigos da LGPD; DUDA copiou o exemplo) | sim | 3–4 |
| **v1 + item c) conferido no código (exec. 22, evidência de 17/11)** | v1: **11 min**, aprovado na rodada 0 | ~15 mil | 6/6 pareceres + notas coerentes; revisão curta (53 tokens) | pouco (CLARA leu errado o prazo do lembrete; nuvem com auto-scaling contra o orçamento) | sim | 3–4 |
| gemma-4-e2b | **descartado neste PC:** o GGUF tem 4,4 GB e não cabe em ~2,5 GB livres. Testar na máquina de 16 GB | | | | | |
| (16 GB) lfm2.5-8b-a1b | | | | | | |
| (16 GB) qwen3.5-9b | | | | | | |
| (nuvem, em inglês, exec. 12) gemini-3-flash-preview | v2: **95 s**, 2 rodadas | ~25 mil | 6/6 + revisor com checklist, pegou 2 invenções | não encontrado | sim | 5 |
| (nuvem, referência, exec. 8) gemini-3-flash-preview | v2: **85 s** | ~25 mil (sem contar o "pensamento") | 6/6 pareceres; o revisor só deu o veredito, sem o checklist | não encontrado | sim, achou 4 das 5 lacunas propositais (backup, acessibilidade, volume no pico, falha do WhatsApp) | 5 |

**Critérios da aula de 10/11:** qualidade, velocidade, raciocínio, alucinação, consumo de recursos e janela de contexto.

## 4. Configuração recomendada no LM Studio

- Context length: 8192
- Temperatura (definida no n8n, por agente): de 0,2 a 0,4
- Se o modelo tiver modo "thinking", desligar nos auditores, porque gasta tokens e tempo. Testar se ajuda no orquestrador.
