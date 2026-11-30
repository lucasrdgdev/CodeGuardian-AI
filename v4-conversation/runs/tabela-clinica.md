# Briefing da clínica (AgendaViva): todas as execuções do v4

Lido do banco do n8n por `scripts/exportar-evidencias.mjs`. Cada execução tem o seu arquivo de evidências, com a entrada e a saída reais de cada agente.

| Execução | Onde rodou | ATLAS | Especialistas | MAX | Tempo | Chamadas | Tokens (entrada → saída) | Conversa | Barrados pelo código | Veredito |
|---|---|---|---|---|---|---|---|---|---|---|
| #61 clinica-local-2b-primeira | PC da equipe (LM Studio) | `qwen/qwen3-4b-2507` (2×, 3,6 min) | `qwen/qwen3.5-2b` (15×, 8,2 min) | `qwen/qwen3-4b-2507` (1×, 5,2 min) | 17,1 min | 18 | 36671 → 4344 | 4 falas, 3 réplicas, 3 aceitas, 0 conflitos | 12 | APPROVED (0 correção) |
| #66 clinica-gemini-3-flash | API do Google (Gemini) | `gemini-3-flash-preview` (2×, 15 s) | `gemini-3-flash-preview` (12×, 102 s) | `gemini-3-flash-preview` (1×, 8 s) | 2,1 min | 15 | 31252 → 5238 | 6 falas, 0 réplicas, 0 aceitas, 0 conflitos | 0 | APPROVED (0 correção) |
| #69 clinica-gemini-3.6-flash | API do Google (Gemini) | `gemini-3.6-flash` (2×, 12 s) | `gemini-3.6-flash` (13×, 2,6 min) | `gemini-3.6-flash` (1×, 16 s) | 3,1 min | 16 | 34163 → 5501 | 7 falas, 1 réplicas, 1 aceitas, 0 conflitos | 0 | APPROVED (0 correção) |
| #70 clinica-local-2b | PC da equipe (LM Studio) | `qwen/qwen3-4b-2507` (4×, 15,4 min) | `qwen/qwen3.5-2b` (13×, 7,2 min) | `qwen/qwen3-4b-2507` (2×, 13,0 min) | 36,3 min | 19 | 37219 → 4690 | 3 falas, 1 réplicas, 1 aceitas, 1 conflitos, o ATLAS arbitrou | 16 | REVISE (1 correção) |
| #71 clinica-local-4b | PC da equipe (LM Studio) | `qwen/qwen3-4b-2507` (3×, 9,5 min) | `qwen/qwen3-4b-2507` (14×, 41,2 min) | `qwen/qwen3-4b-2507` (1×, 4,9 min) | 56,9 min | 18 | 38186 → 5834 | 6 falas, 2 réplicas, 1 aceitas, 1 conflitos, o ATLAS arbitrou | 6 | APPROVED (0 correção) |
| #74 clinica-local-2b-com-correcoes | PC da equipe (LM Studio) | `qwen/qwen3-4b-2507` (2×, 5,7 min) | `qwen/qwen3.5-2b` (14×, 8,0 min) | `qwen/qwen3-4b-2507` (1×, 4,7 min) | 19,2 min | 17 | 33511 → 4041 | 3 falas, 2 réplicas, 3 aceitas, 0 conflitos | 15 | APPROVED (0 correção) |
| #75 clinica-gemini-3.6-flash-final | API do Google (Gemini) | `gemini-3.6-flash` (2×, 24 s) | `gemini-3.6-flash` (12×, 4,1 min) | `gemini-3.6-flash` (1×, 14 s) | 4,8 min | 15 | 31836 → 5299 | 6 falas, 0 réplicas, 0 aceitas, 0 conflitos | 0 | APPROVED (0 correção) |
| #97 clinica-gemma-4 | API do Google, modelo aberto | `gemma-4-26b-a4b-it` (2×, 13 s) | `gemma-4-26b-a4b-it` (12×, 88 s) | `gemma-4-26b-a4b-it` (1×, 12 s) | 21,4 min | 15 | 30883 → 4321 | 6 falas, 0 réplicas, 0 aceitas, 0 conflitos | 0 | APPROVED (0 correção) |
| #109 clinica-groq-gpt-oss | API do Groq, modelo aberto | `openai/gpt-oss-120b` (3×, 4 s) | `openai/gpt-oss-120b` (12×, 17 s) | `openai/gpt-oss-120b` (2×, 4 s) | 4,8 min | 17 | 38211 → 7892 | 2 falas, 0 réplicas, 0 aceitas, 0 conflitos | 0 | APPROVED (1 correção) |

**#97:** 60 tentativas para 15 chamadas: a API recusou 45 (ocupada ou no limite de pedidos por minuto) e o workflow esperou e tentou de novo. O modelo levou 113 s; o resto dos 21,4 min foi espera.

**#109:** 50 tentativas para 17 chamadas: a API recusou 33 (ocupada ou no limite de pedidos por minuto) e o workflow esperou e tentou de novo. O modelo levou 26 s; o resto dos 4,8 min foi espera.

## Tempo de cada passo (segundos)

| Passo | #61 clinica-local-2b-primeira | #66 clinica-gemini-3-flash | #69 clinica-gemini-3.6-flash | #70 clinica-local-2b | #71 clinica-local-4b | #74 clinica-local-2b-com-correcoes | #75 clinica-gemini-3.6-flash-final | #97 clinica-gemma-4 | #109 clinica-groq-gpt-oss |
|---|---|---|---|---|---|---|---|---|---|
| ATLAS · plano | 118 | 6 | 6 | 139 | 164 | 229 | 18 | 11 | 2 |
| CLARA · parecer | 51 | 9 | 15 | 50 | 165 | 47 | 21 | 10 | 2 |
| TITO · parecer | 44 | 8 | 18 | 44 | 130 | 47 | 29 | 11 | 2 |
| BETO · parecer | 33 | 8 | 11 | 36 | 128 | 25 | 37 | 9 | 2 |
| VERA · parecer | 33 | 8 | 12 | 31 | 169 | 33 | 22 | 10 | 2 |
| TESSA · parecer | 34 | 9 | 13 | 39 | 132 | 38 | 29 | 11 | 2 |
| DUDA · parecer | 43 | 10 | 13 | 43 | 139 | 38 | 21 | 10 | 1 |
| CLARA · mesa redonda | 33 | 7 | 11 | 29 | 129 | 48 | 18 | 6 | 1 |
| TITO · mesa redonda | 34 | 9 | 9 | 29 | 140 | 40 | 10 | 5 | 1 |
| BETO · mesa redonda | 26 | 8 | 10 | 29 | 115 | 25 | 13 | 4 | 1 |
| VERA · mesa redonda | 27 | 11 | 13 | 22 | 226 | 30 | 21 | 5 | 2 |
| TESSA · mesa redonda | 38 | 9 | 9 | 30 | 161 | 26 | 10 | 5 | 1 |
| DUDA · mesa redonda | 30 | 6 | 13 | 26 | 212 | 24 | 13 | 3 | 1 |
| BETO · réplica | 19 | - | - | - | - | - | - | - | - |
| TESSA · réplica | 26 | - | - | - | 396 | - | - | - | - |
| DUDA · réplica | 24 | - | - | - | - | 28 | - | - | - |
| MAX · relatório | 313 | 8 | 16 | 300 | 293 | 279 | 14 | 12 | 2 |
| ATLAS · revisão | 97 | 8 | 6 | 304 | 172 | 111 | 6 | 2 | 1 |
| TITO · réplica | - | - | 11 | 22 | 228 | 32 | - | - | - |
| ATLAS · arbitragem | - | - | - | 190 | 233 | - | - | - | - |
| MAX · relatório 1 | - | - | - | 480 | - | - | - | - | 2 |
| ATLAS · revisão 1 | - | - | - | 293 | - | - | - | - | 1 |
