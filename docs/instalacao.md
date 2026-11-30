# Instalação e configuração

O passo a passo completo para rodar o CodeGuardian AI num computador novo, com o modelo que você escolher. O resumo está no [README](../README.md).

## Requisitos

- Node.js 22.13 ou mais novo ([nodejs.org](https://nodejs.org), versão LTS). A página lê o banco do n8n com o `node:sqlite`, que só existe a partir dessa versão.
- n8n 2.43.4, a versão em que o projeto foi testado:

  ```bash
  npm install -g n8n@2.43.4
  ```

- Um modelo de IA, à sua escolha:

| Opção | O que precisa | Custo | Uma auditoria leva |
|---|---|---|---|
| **Groq** | Uma chave grátis em [console.groq.com/keys](https://console.groq.com/keys) | Grátis, cerca de 4 auditorias por dia por conta | ~5 min |
| **Google AI Studio** (Gemma 4) | Uma chave grátis em [aistudio.google.com/apikey](https://aistudio.google.com/apikey) | Grátis | 2 a 6 min |
| **LM Studio** ou **Ollama**, no seu computador | 8 GB de RAM ou mais | Grátis, sem internet | 19 a 74 min com 8 GB |
| **Outra API compatível com a da OpenAI** (OpenAI, OpenRouter, vLLM…) | A chave do fornecedor | Conforme o fornecedor | Depende do modelo |

Os três workflows usam o mesmo nó de modelo, compatível com a API da OpenAI. Por isso qualquer servidor que fale essa API funciona: só muda o endereço e a chave da credencial.

## 1. Baixar o projeto

```bash
git clone https://github.com/lucasrdgdev/CodeGuardian-AI.git
cd CodeGuardian-AI
```

Todos os comandos a seguir partem desta pasta.

## 2. Importar as credenciais e os workflows (com o n8n parado)

Os workflows procuram as credenciais por um id fixo. O arquivo `credenciais-sem-chave.json` cria as três com esse id: a do LM Studio já completa, e as do Gemini e do Groq com o texto `COLE-A-CHAVE-NO-N8N` no lugar da chave.

```bash
n8n import:credentials --input=workflows/credenciais-sem-chave.json
n8n import:workflow --input=workflows/codeguardian-v4.json
n8n import:workflow --input=workflows/codeguardian-v4-gemini.json
n8n import:workflow --input=workflows/codeguardian-v4-groq.json
n8n publish:workflow --id=CodeGuardianAIv4
n8n publish:workflow --id=CodeGuardianAIv4Gem
n8n publish:workflow --id=CodeGuardianAIv4Groq
```

Cada comando leva uns 30 segundos. O aviso "Changes will not take effect if n8n is running" é normal, porque o n8n está parado.

| Workflow | Arquivo | Usa a credencial |
|---|---|---|
| `CodeGuardianAIv4` (motor **Local**) | `codeguardian-v4.json` | LM Studio (CodeGuardian) |
| `CodeGuardianAIv4Gem` (motor **Gemini**) | `codeguardian-v4-gemini.json` | Gemini (CodeGuardian) |
| `CodeGuardianAIv4Groq` (motor **Groq**) | `codeguardian-v4-groq.json` | Groq (CodeGuardian) |

> **Importe pela linha de comando, não pela tela do n8n.** A tela cria o workflow com outro id, e a página deixa de achar as execuções.

## 3. Iniciar o n8n

PowerShell (Windows):

```powershell
$env:EXECUTIONS_DATA_SAVE_ON_PROGRESS='true'; n8n start
```

Bash (Linux ou macOS):

```bash
EXECUTIONS_DATA_SAVE_ON_PROGRESS=true n8n start
```

Deixe essa janela aberta. A variável faz o n8n salvar cada agente assim que ele termina, e é isso que deixa a página mostrar os agentes ao vivo.

Na primeira vez, abra http://localhost:5678 e crie a conta de dono (e-mail e senha). Ela fica só no seu computador.

## 4. Configurar o modelo

No n8n, vá em **Overview**, aba **Credentials**, e abra a credencial da opção que você escolheu:

| Opção | Credencial | API Key | Base URL |
|---|---|---|---|
| Groq | Groq (CodeGuardian) | a sua chave | `https://api.groq.com/openai/v1` (já vem preenchida) |
| Google AI Studio | Gemini (CodeGuardian) | a sua chave | `https://generativelanguage.googleapis.com/v1beta/openai` (já vem preenchida) |
| LM Studio | LM Studio (CodeGuardian) | qualquer texto | `http://127.0.0.1:1234/v1` (já vem preenchida) |
| Ollama | LM Studio (CodeGuardian) | qualquer texto | `http://127.0.0.1:11434/v1` |
| OpenAI ou outra API compatível | LM Studio (CodeGuardian) | a sua chave | `https://api.openai.com/v1`, ou o endereço do fornecedor |

Clique em **Save**. O n8n testa a conexão e mostra se deu certo.

A credencial "LM Studio (CodeGuardian)" é a do motor **Local**, mas aceita qualquer servidor compatível com a API da OpenAI: apontá-la para o Ollama ou para a OpenAI é só trocar a Base URL e a chave.

**Nos modelos que rodam no computador**, deixe o contexto em **8192 tokens** ou mais:

- LM Studio: baixe os modelos, ponha o contexto em 8192, ligue **JIT loading** e **Only keep last JIT loaded model** e inicie o servidor na porta 1234.
- Ollama: inicie o servidor com o contexto maior.

  ```powershell
  $env:OLLAMA_CONTEXT_LENGTH='8192'; ollama serve
  ```

## 5. Rodar uma auditoria pela página

Numa segunda janela, na pasta do projeto:

```bash
npm start
```

(ou `node frontend/server.mjs`). Depois:

1. Abra http://localhost:8787.
2. Clique em **⚙ Configurações**.
3. Em **Motor da auditoria**, escolha **Local**, **Gemini** ou **Groq**.
4. Em **Modelos**, escreva o nome do modelo para o ATLAS, o MAX e os especialistas. Dá para usar um modelo diferente em cada agente.
5. Clique em **Salvar**.
6. Cole um briefing, ou clique em **Usar o briefing de exemplo**, e envie.

A página mostra cada agente trabalhando: o que ele recebeu, o que respondeu e o que o código barrou. No fim, mostra o relatório e o veredito do ATLAS.

**Modelos sugeridos:**

| Motor | Modelo | No teste dos 10 defeitos |
|---|---|---|
| Gemini | `gemma-4-26b-a4b-it` | 9, 7 e 9 de 10 (média 8,3) |
| Groq | `openai/gpt-oss-120b` | 8 de 10 |
| Local (LM Studio) | `qwen/qwen3-4b-2507` no ATLAS e no MAX, `qwen/qwen3.5-2b` nos especialistas | 5 de 10 |
| Local (Ollama ou outra API) | O nome do modelo como o servidor mostra (no Ollama, `ollama list`) | não testado |

Com o Ollama, a lista de sugestões da página e a luz de status vêm do endereço em `LMSTUDIO_URL`:

```powershell
$env:LMSTUDIO_URL='http://127.0.0.1:11434/v1'; npm start
```

## 6. Sem a página: pelo chat do n8n

1. Abra o workflow no n8n.
2. Clique no botão de chat do editor.
3. Cole o briefing.

O relatório aparece no chat. Por esse caminho, valem os modelos padrão de cada workflow: `qwen/qwen3-4b-2507` e `qwen/qwen3.5-2b` no Local, `gemma-4-26b-a4b-it` no Gemini e `openai/gpt-oss-120b` no Groq.

Para trocar o padrão, gere o workflow de novo com o modelo que quiser e importe outra vez:

```bash
CG_PROVEDOR=groq CG_MODEL=llama-3.3-70b-versatile node scripts/gerar-workflow-v4.mjs
```

`CG_PROVEDOR` aceita `lmstudio`, `gemini` ou `groq`. No PowerShell, defina as variáveis antes, assim: `$env:CG_PROVEDOR='groq'; $env:CG_MODEL='llama-3.3-70b-versatile'; node scripts/gerar-workflow-v4.mjs`.

## Cuidados

- A chave fica só na credencial do n8n. Não ponha a chave em nenhum arquivo do projeto, nem num `.env`.
- Não importe `credenciais-sem-chave.json` de novo depois de colar a chave. O import troca a chave verdadeira pelo texto de exemplo. Para trocar a chave, use a tela do n8n (passo 4).
- Cada chamada à URL do chat inicia uma auditoria inteira. Use a página ou o chat do editor.

## Se der problema

| O que aparece | O que é | O que fazer |
|---|---|---|
| `n8n answered HTTP 404` | O workflow não está publicado, ou o n8n está parado | Confira se o n8n está aberto. Se estiver, pare o n8n, rode o `publish:workflow` do motor que você usa e inicie de novo |
| Erro 429 nos agentes | A cota grátis acabou | No Groq, espere a cota voltar ou use a chave de outra conta. No Google, prefira o Gemma: o `gemini-3.6-flash` grátis para no meio da auditoria |
| Um agente com "4 tentativas", "7 tentativas"… | A API grátis estava ocupada (erro 503) | Nada: no workflow da nuvem, cada agente tenta de novo sozinho, até 30 vezes |
| A página não mostra os agentes durante a auditoria | O n8n foi iniciado sem `EXECUTIONS_DATA_SAVE_ON_PROGRESS` | Pare o n8n e inicie de novo com o comando do passo 3 |
| A página não acha o banco do n8n | O n8n usa outra pasta, como no Docker | Inicie a página com `N8N_DB` apontando para o `database.sqlite` do n8n |
| Credencial com erro ao salvar | A chave foi colada com espaço, ou a Base URL está errada | Cole a chave de novo e confira a Base URL |
| Auditoria local muito lenta | Pouca memória livre | Feche os outros programas. Com 8 GB, use o 2B nos especialistas |
