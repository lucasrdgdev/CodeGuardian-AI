# Briefing da faculdade (MatriculaJa, 10 defeitos plantados)

Lido do banco do n8n por `scripts/exportar-evidencias.mjs`. Cada execução tem o seu arquivo de evidências, com a entrada e a saída reais de cada agente.

| Execução | Onde rodou | ATLAS | Especialistas | MAX | Tempo | Chamadas | Tokens (entrada → saída) | Conversa | Barrados pelo código | Veredito |
|---|---|---|---|---|---|---|---|---|---|---|
| #99 faculdade-gemma-4 | API do Google, modelo aberto | `gemma-4-26b-a4b-it` (2×, 16 s) | `gemma-4-26b-a4b-it` (12×, 86 s) | `gemma-4-26b-a4b-it` (1×, 12 s) | 2,4 min | 15 | 33126 → 4474 | 6 falas, 0 réplicas, 0 aceitas, 0 conflitos | 0 | APPROVED (0 correção) |
| #103 faculdade-gemma-4-r2 | API do Google, modelo aberto | `gemma-4-26b-a4b-it` (2×, 13 s) | `gemma-4-26b-a4b-it` (12×, 113 s) | `gemma-4-26b-a4b-it` (1×, 16 s) | 5,9 min | 15 | 33446 → 4538 | 6 falas, 0 réplicas, 0 aceitas, 0 conflitos | 2 | APPROVED (0 correção) |
| #104 faculdade-gemma-4-r3 | API do Google, modelo aberto | `gemma-4-26b-a4b-it` (2×, 14 s) | `gemma-4-26b-a4b-it` (12×, 116 s) | `gemma-4-26b-a4b-it` (1×, 13 s) | 6,2 min | 15 | 33833 → 4698 | 6 falas, 0 réplicas, 0 aceitas, 0 conflitos | 0 | APPROVED (0 correção) |
| #108 faculdade-groq-gpt-oss | API do Groq, modelo aberto | `openai/gpt-oss-120b` (3×, 4 s) | `openai/gpt-oss-120b` (13×, 20 s) | `openai/gpt-oss-120b` (1×, 2 s) | 5,3 min | 17 | 40096 → 7882 | 3 falas, 1 réplicas, 0 aceitas, 2 conflitos, o ATLAS arbitrou | 3 | APPROVED (0 correção) |
| #102 faculdade-local-4b | PC da equipe (LM Studio) | `qwen/qwen3-4b-2507` (4×, 13,9 min) | `qwen/qwen3-4b-2507` (14×, 47,2 min) | `qwen/qwen3-4b-2507` (2×, 11,2 min) | 73,5 min | 20 | 45166 → 6540 | 3 falas, 2 réplicas, 1 aceitas, 2 conflitos, o ATLAS arbitrou | 9 | REVISE (1 correção) |
| #100 faculdade-local-2b | PC da equipe (LM Studio) | `qwen/qwen3-4b-2507` (3×, 8,4 min) | `qwen/qwen3.5-2b` (13×, 7,1 min) | `qwen/qwen3-4b-2507` (2×, 11,3 min) | 27,2 min | 18 | 36349 → 4210 | 2 falas, 1 réplicas, 1 aceitas, 0 conflitos | 17 | REVISE (1 correção) |

**#99:** 18 tentativas para 15 chamadas: a API recusou 3 (ocupada ou no limite de pedidos por minuto) e o workflow esperou e tentou de novo. O modelo levou 114 s; o resto dos 2,4 min foi espera.

**#103:** 27 tentativas para 15 chamadas: a API recusou 12 (ocupada ou no limite de pedidos por minuto) e o workflow esperou e tentou de novo. O modelo levou 2,4 min; o resto dos 5,9 min foi espera.

**#104:** 28 tentativas para 15 chamadas: a API recusou 13 (ocupada ou no limite de pedidos por minuto) e o workflow esperou e tentou de novo. O modelo levou 2,4 min; o resto dos 6,2 min foi espera.

**#108:** 52 tentativas para 17 chamadas: a API recusou 35 (ocupada ou no limite de pedidos por minuto) e o workflow esperou e tentou de novo. O modelo levou 27 s; o resto dos 5,3 min foi espera.

## Tempo de cada passo (segundos)

| Passo | #99 faculdade-gemma-4 | #103 faculdade-gemma-4-r2 | #104 faculdade-gemma-4-r3 | #108 faculdade-groq-gpt-oss | #102 faculdade-local-4b | #100 faculdade-local-2b |
|---|---|---|---|---|---|---|
| ATLAS · plano | 15 | 11 | 12 | 2 | 206 | 132 |
| CLARA · parecer | 10 | 13 | 11 | 2 | 187 | 45 |
| TITO · parecer | 10 | 10 | 12 | 2 | 144 | 34 |
| BETO · parecer | 8 | 8 | 9 | 2 | 130 | 33 |
| VERA · parecer | 9 | 15 | 10 | 2 | 161 | 60 |
| TESSA · parecer | 10 | 11 | 25 | 2 | 184 | 37 |
| DUDA · parecer | 10 | 24 | 18 | 2 | 175 | 40 |
| CLARA · mesa redonda | 6 | 9 | 6 | 1 | 222 | 31 |
| TITO · mesa redonda | 4 | 4 | 6 | 1 | 300 | 26 |
| BETO · mesa redonda | 4 | 4 | 5 | 2 | 279 | 27 |
| VERA · mesa redonda | 4 | 4 | 5 | 1 | 226 | 28 |
| TESSA · mesa redonda | 5 | 5 | 5 | 1 | 202 | 25 |
| DUDA · mesa redonda | 5 | 5 | 5 | 1 | 190 | 24 |
| MAX · relatório | 12 | 16 | 13 | 2 | 262 | 319 |
| ATLAS · revisão | 2 | 2 | 2 | 1 | 204 | 201 |
| DUDA · réplica | - | - | - | 1 | - | - |
| ATLAS · arbitragem | - | - | - | 1 | 134 | - |
| TITO · réplica | - | - | - | - | 204 | - |
| BETO · réplica | - | - | - | - | 231 | - |
| MAX · relatório 1 | - | - | - | - | 408 | 361 |
| ATLAS · revisão 1 | - | - | - | - | 289 | 174 |
| CLARA · réplica | - | - | - | - | - | 18 |
