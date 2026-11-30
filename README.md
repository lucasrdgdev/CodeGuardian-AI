# CodeGuardian AI

Projeto da Equipe 2 da Residência Tecnológica do Porto Digital (Rise Up 2026.2, Accenture I, Squad Integral UNIT N1).

O CodeGuardian AI é um time de 8 agentes de IA que faz uma auditoria de qualidade no planejamento de um sistema, antes de começar o código. A entrada é o briefing do sistema e a saída é um relatório com nota de 0 a 10 por área, os principais riscos, um plano de ação e perguntas para o cliente. Os agentes não escrevem código, só avaliam o planejamento.

Tudo roda no n8n. Testamos com modelos rodando no nosso próprio PC (LM Studio) e na nuvem (Google AI Studio e Groq), e dá para usar qualquer API compatível com a da OpenAI.

## Como funciona

O fluxo tem 5 etapas:

1. O ATLAS (orquestrador) lê o briefing e monta um plano com perguntas para cada especialista.
2. Os 6 especialistas fazem o parecer da sua área, cada um separado.
3. Mesa redonda: cada especialista lê o que os outros acharam e concorda ou discorda. Para discordar, precisa citar o briefing.
4. Quem foi contestado responde. O que continuar em conflito vai para o ATLAS decidir.
5. O MAX escreve o relatório e o ATLAS revisa. Se o ATLAS reprovar, o MAX tem uma chance de corrigir.

```mermaid
flowchart TD
    B([Briefing do cliente]) --> P["ATLAS faz o plano, com perguntas<br/>para cada especialista"]
    P --> E["Os 6 especialistas dão o parecer, um de cada vez<br/>CLARA, TITO, BETO, VERA, TESSA e DUDA"]
    E --> M["Mesa redonda: cada um lê os colegas<br/>e concorda ou contesta, citando o briefing"]
    M --> K["O código confere as falas: tira objeção sem citação,<br/>cópia e lei inventada, e devolve achado grave esquecido"]
    K --> C1{Alguém foi contestado?}
    C1 -- sim --> R["Réplica: quem foi contestado<br/>aceita ou defende"]
    C1 -- não --> C2
    R --> C2{"Sobrou conflito? (inclui recomendação<br/>acima do orçamento)"}
    C2 -- sim --> A[ATLAS decide só o que sobrou]
    C2 -- não --> X
    A --> X[MAX escreve o relatório]
    X --> V{"ATLAS revisa, e o código<br/>confere 3 dos 6 itens"}
    V -- aprovado --> F([Relatório de qualidade])
    V -- "reprovado (no máximo 1 vez)" --> X
```

Além dos prompts, o workflow tem nós de código que conferem o que os agentes respondem. Eles descartam objeção sem citação do briefing, achado copiado de outro agente e artigo de lei que não está no briefing, e devolvem ao relatório os riscos graves que algum agente deixou cair. Fizemos isso porque os modelos pequenos que rodam no nosso PC inventavam e copiavam bastante.

Para não cair em loop (o problema do "Mussum" que vimos em aula), o número de rodadas é fixo no workflow: uma mesa redonda, uma réplica e no máximo uma correção do relatório. Quem controla isso é um contador no código, não os agentes.

Os detalhes estão em [`docs/arquitetura.md`](docs/arquitetura.md).

## Agentes

| Agente | Função | Responsável |
|---|---|---|
| ATLAS | Orquestrador: planeja, decide os conflitos e revisa o relatório | Lucas Velozo |
| CLARA | Requisitos | Renan Silvestre |
| TITO | Arquitetura | Arthur Wanderley |
| BETO | Boas práticas de código | João Vinícius Nascimento |
| VERA | Segurança | Eduardo Leite |
| TESSA | Testes | Matheus Passos |
| DUDA | DevOps | João Vinícios Miranda |
| MAX | Métricas e relatório final | Samara Alexandre |

Cada agente tem um prompt de sistema (persona, contexto, instruções e formato de saída) e memória própria. Os prompts estão na pasta [`agentes/`](agentes/). Deixamos os prompts em inglês porque, nos nossos testes, os modelos gastaram menos tokens e seguiram melhor o formato pedido.

## Resultados

Para testar, escrevemos o briefing de um sistema de matrícula de faculdade com 10 problemas escondidos de propósito ([`docs/briefing-defeitos-plantados.md`](docs/briefing-defeitos-plantados.md)) e contamos quantos apareceram no relatório final.

| Modelo | Defeitos no relatório | Tempo |
|---|---|---|
| Gemma 4 26B, no Google AI Studio (3 execuções) | 9, 7 e 9 de 10 | 2 a 6 min |
| GPT-OSS 120B, no Groq | 8 de 10 | 5 min |
| Qwen 3 4B, no nosso PC | 6 de 10 | 74 min |
| Qwen 3.5 2B nos especialistas, no nosso PC | 5 de 10 | 27 min |

Rodando as mesmas regras de contagem num briefing sem esses problemas, o resultado foi 0 ou 1, ou seja, a contagem não está premiando resposta genérica.

![Defeitos encontrados por configuração](v4-conversation/graficos/1-defeitos-encontrados.png)

A arquitetura foi a mesma em todos os testes. O que mais mudou o resultado foi o modelo. Também comparamos as versões v1 a v4 do projeto em [`docs/comparativo-versoes.md`](docs/comparativo-versoes.md).

## Como rodar

Você vai precisar de:

- [Node.js](https://nodejs.org) 22.13 ou mais novo
- [n8n](https://n8n.io) 2.43.4 (`npm install -g n8n@2.43.4`)
- Um modelo: uma chave grátis do [Groq](https://console.groq.com/keys) ou do [Google AI Studio](https://aistudio.google.com/apikey), o LM Studio ou o Ollama no seu computador, ou outra API compatível com a da OpenAI

Passo a passo:

1. Clone o repositório:

   ```bash
   git clone https://github.com/lucasrdgdev/CodeGuardian-AI.git
   cd CodeGuardian-AI
   ```

2. Com o n8n parado, importe as credenciais (sem chave) e os workflows, e publique:

   ```bash
   n8n import:credentials --input=workflows/credenciais-sem-chave.json
   n8n import:workflow --input=workflows/codeguardian-v4.json
   n8n import:workflow --input=workflows/codeguardian-v4-gemini.json
   n8n import:workflow --input=workflows/codeguardian-v4-groq.json
   n8n publish:workflow --id=CodeGuardianAIv4
   n8n publish:workflow --id=CodeGuardianAIv4Gem
   n8n publish:workflow --id=CodeGuardianAIv4Groq
   ```

   Use a linha de comando e não a tela do n8n, porque a importação pela tela muda o id dos workflows e a página não acha as execuções.

3. Inicie o n8n e crie a conta de dono em http://localhost:5678:

   ```bash
   # Linux ou macOS
   EXECUTIONS_DATA_SAVE_ON_PROGRESS=true n8n start
   ```

   ```powershell
   # Windows (PowerShell)
   $env:EXECUTIONS_DATA_SAVE_ON_PROGRESS='true'; n8n start
   ```

4. No n8n, vá em Overview > Credentials, abra a credencial do modelo que você vai usar (tabela abaixo), cole a chave e salve.

5. Em outro terminal, inicie a página e abra http://localhost:8787:

   ```bash
   npm start
   ```

Qual credencial usar para cada modelo:

| Modelo | Credencial no n8n | Base URL | Motor na página | Sugestão de modelo |
|---|---|---|---|---|
| Groq | Groq (CodeGuardian) | já vem preenchida | Groq | `openai/gpt-oss-120b` |
| Google AI Studio | Gemini (CodeGuardian) | já vem preenchida | Gemini | `gemma-4-26b-a4b-it` |
| LM Studio | LM Studio (CodeGuardian) | já vem preenchida | Local | `qwen/qwen3-4b-2507` e `qwen/qwen3.5-2b` |
| Ollama | LM Studio (CodeGuardian) | `http://127.0.0.1:11434/v1` | Local | o nome que aparece em `ollama list` |
| OpenAI ou outra API compatível | LM Studio (CodeGuardian) | `https://api.openai.com/v1` ou a do fornecedor | Local | o nome do modelo no fornecedor |

Mais detalhes sobre os modelos locais e os erros mais comuns estão em [`docs/instalacao.md`](docs/instalacao.md).

## Usando

Na página, abra as configurações (⚙), escolha o motor e o modelo do ATLAS, do MAX e dos especialistas (dá para usar um modelo diferente em cada agente). Depois cole o briefing, ou use o briefing de exemplo, e envie. A página mostra o que cada agente recebeu, o que respondeu e o que o código descartou, e no fim mostra o relatório e o veredito do ATLAS.

Também dá para rodar sem a página, pelo chat do editor do n8n. Nesse caso valem os modelos padrão de cada workflow.

Briefings de exemplo (fictícios):

- [`docs/briefing.md`](docs/briefing.md): uma rede de clínicas.
- [`docs/briefing-defeitos-plantados.md`](docs/briefing-defeitos-plantados.md): a faculdade com os 10 problemas e o gabarito.

## Pastas

```
agentes/          prompts dos agentes
workflows/        workflows do n8n e as credenciais (sem chave)
frontend/         página para enviar o briefing e acompanhar os agentes
scripts/          geração do workflow, teste dos defeitos e gráficos
docs/             documentação, briefings e resultados
v4-conversation/  tarefas da conversa entre os agentes, gráficos e evidências das execuções
v3-discussion/    tarefas da v3, usadas só para gerar a versão de comparação
```

O workflow tem mais de 100 nós, então em vez de montar tudo na tela do n8n nós geramos o JSON com o script [`scripts/gerar-workflow-v4.mjs`](scripts/gerar-workflow-v4.mjs), a partir dos prompts da pasta `agentes/`. Para mudar um prompt, edite o arquivo do agente e rode o script de novo.

## Documentação

- [`docs/arquitetura.md`](docs/arquitetura.md): como o sistema funciona e o que aprendemos
- [`docs/llm.md`](docs/llm.md): como escolhemos os modelos
- [`docs/roteiro-da-conversa.md`](docs/roteiro-da-conversa.md): uma auditoria real contada passo a passo
- [`docs/curiosidades.md`](docs/curiosidades.md): as respostas para as perguntas de curiosidades do enunciado
- [`docs/comparativo-versoes.md`](docs/comparativo-versoes.md): o mesmo teste da v1 à v4
- [`v4-conversation/runs/`](v4-conversation/runs/): entrada e saída de cada agente nas execuções que usamos nos resultados
- Prompts: os de sistema em [`agentes/`](agentes/), e os das fases da conversa nos arquivos `.txt` de [`v4-conversation/`](v4-conversation/)
