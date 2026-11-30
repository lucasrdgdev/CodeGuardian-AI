# Da v1 à v4: as mesmas auditorias, versão por versão

Lido do banco do n8n por `scripts/exportar-evidencias.mjs`. Cada execução tem o seu arquivo de evidências, com a entrada e a saída reais de cada agente.

| Execução | Onde rodou | ATLAS | Especialistas | MAX | Tempo | Chamadas | Tokens (entrada → saída) | Conversa | Barrados pelo código | Veredito |
|---|---|---|---|---|---|---|---|---|---|---|
| #110 faculdade-v1-local-2b | PC da equipe (LM Studio) | `qwen/qwen3-4b-2507` (2×, 4,0 min) | `qwen/qwen3.5-2b` (6×, 4,3 min) | `qwen/qwen3-4b-2507` (1×, 5,2 min) | 13,6 min | 9 | 14445 → 2709 | 0 falas, 0 réplicas, 0 aceitas, 0 conflitos | 0 | APPROVED (0 correção) |
| #111 faculdade-v2-local-2b | PC da equipe (LM Studio) | `qwen/qwen3-4b-2507` (3×, 7,0 min) | `qwen/qwen3.5-2b` (6×, 3,9 min) | `qwen/qwen3-4b-2507` (1×, 3,8 min) | 14,9 min | 10 | 17119 → 2432 | 0 falas, 0 réplicas, 0 aceitas, 0 conflitos, o ATLAS arbitrou | 0 | APPROVED (0 correção) |
| #112 faculdade-v3-local-2b | PC da equipe (LM Studio) | `qwen/qwen3-4b-2507` (4×, 15,0 min) | `qwen/qwen3.5-2b` (12×, 6,5 min) | `qwen/qwen3-4b-2507` (2×, 11,2 min) | 32,8 min | 18 | 32630 → 4261 | 0 falas, 0 réplicas, 0 aceitas, 0 conflitos, o ATLAS arbitrou | 0 | REVISE (1 correção) |
| #100 faculdade-local-2b | PC da equipe (LM Studio) | `qwen/qwen3-4b-2507` (3×, 8,4 min) | `qwen/qwen3.5-2b` (13×, 7,1 min) | `qwen/qwen3-4b-2507` (2×, 11,3 min) | 27,2 min | 18 | 36349 → 4210 | 2 falas, 1 réplicas, 1 aceitas, 0 conflitos | 17 | REVISE (1 correção) |
| #117 faculdade-v1-groq | API do Groq, modelo aberto | `openai/gpt-oss-120b` (2×, 4 s) | `openai/gpt-oss-120b` (6×, 11 s) | `openai/gpt-oss-120b` (1×, 3 s) | 4,1 min | 9 | 16971 → 5100 | 0 falas, 0 réplicas, 0 aceitas, 0 conflitos | 0 | APPROVED (0 correção) |
| #118 faculdade-v2-groq | API do Groq, modelo aberto | `openai/gpt-oss-120b` (4×, 6 s) | `openai/gpt-oss-120b` (6×, 10 s) | `openai/gpt-oss-120b` (2×, 5 s) | 5,4 min | 12 | 26754 → 6716 | 0 falas, 0 réplicas, 0 aceitas, 0 conflitos, o ATLAS arbitrou | 0 | APPROVED (1 correção) |
| #119 faculdade-v3-groq | API do Groq, modelo aberto | `openai/gpt-oss-120b` (3×, 24 s) | `openai/gpt-oss-120b` (12×, 20 s) | `openai/gpt-oss-120b` (1×, 3 s) | 7,5 min | 16 | 29251 → 7830 | 0 falas, 0 réplicas, 0 aceitas, 0 conflitos, o ATLAS arbitrou | 0 | error (0 correção) |
| #108 faculdade-groq-gpt-oss | API do Groq, modelo aberto | `openai/gpt-oss-120b` (3×, 4 s) | `openai/gpt-oss-120b` (13×, 20 s) | `openai/gpt-oss-120b` (1×, 2 s) | 5,3 min | 17 | 40096 → 7882 | 3 falas, 1 réplicas, 0 aceitas, 2 conflitos, o ATLAS arbitrou | 3 | APPROVED (0 correção) |

**#108:** 52 tentativas para 17 chamadas: a API recusou 35 (ocupada ou no limite de pedidos por minuto) e o workflow esperou e tentou de novo. O modelo levou 27 s; o resto dos 5,3 min foi espera.

## Tempo de cada passo (segundos)

| Passo | #110 faculdade-v1-local-2b | #111 faculdade-v2-local-2b | #112 faculdade-v3-local-2b | #100 faculdade-local-2b | #117 faculdade-v1-groq | #118 faculdade-v2-groq | #119 faculdade-v3-groq | #108 faculdade-groq-gpt-oss |
|---|---|---|---|---|---|---|---|---|
| ATLAS · plano | 141 | 154 | 177 | 132 | 3 | 3 | 2 | 2 |
| CLARA · parecer | 45 | 52 | 49 | 45 | 2 | 2 | 2 | 2 |
| TITO · parecer | 54 | 32 | 31 | 34 | 2 | 2 | 2 | 2 |
| BETO · parecer | 43 | 25 | 35 | 33 | 2 | 2 | 2 | 2 |
| VERA · parecer | 45 | 43 | 30 | 60 | 2 | 2 | 2 | 2 |
| TESSA · parecer | 40 | 39 | 40 | 37 | 2 | 2 | 2 | 2 |
| DUDA · parecer | 30 | 43 | 29 | 40 | 2 | 1 | 2 | 2 |
| MAX · relatório | 313 | 228 | 247 | 319 | 3 | 3 | 3 | 2 |
| ATLAS · revisão | 102 | 103 | 284 | 201 | 1 | 1 | 21 | 1 |
| ATLAS · arbitragem | - | 166 | 214 | - | - | 1 | 1 | 1 |
| CLARA · mesa redonda | - | - | 29 | 31 | - | - | 2 | 1 |
| TITO · mesa redonda | - | - | 26 | 26 | - | - | 1 | 1 |
| BETO · mesa redonda | - | - | 37 | 27 | - | - | 1 | 2 |
| VERA · mesa redonda | - | - | 27 | 28 | - | - | 2 | 1 |
| TESSA · mesa redonda | - | - | 30 | 25 | - | - | 1 | 1 |
| DUDA · mesa redonda | - | - | 24 | 24 | - | - | 2 | 1 |
| MAX · relatório 1 | - | - | 427 | 361 | - | 2 | - | - |
| ATLAS · revisão 1 | - | - | 223 | 174 | - | 1 | - | - |
| CLARA · réplica | - | - | - | 18 | - | - | - | - |
| DUDA · réplica | - | - | - | - | - | - | - | 1 |
