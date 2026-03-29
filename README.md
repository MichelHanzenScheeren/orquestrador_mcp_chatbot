# orquestrador_mcp_chatbot

Servidor MCP (Model Context Protocol) em TypeScript com ferramentas de consulta HTTP e persistência de conversas em SQLite.

## Funcionalidades

### Ferramentas HTTP

| Tool | Descrição |
|------|-----------|
| `get_currency` | Cotação em tempo real de pares de moedas via [AwesomeAPI](https://economia.awesomeapi.com.br) (ex: USD-BRL, EUR-BRL, BTC-BRL) |
| `get_cep` | Consulta endereço via CEP usando a API [ViaCEP](https://viacep.com.br) |

### Gerenciamento de Conversas (SQLite)

| Tool | Descrição |
|------|-----------|
| `create_conversation` | Salva um par mensagem/resposta associado a um `user_id` |
| `list_user_conversations` | Lista conversas de um usuário (padrão: últimas 50) |
| `get_conversation` | Busca uma conversa pelo ID |
| `update_conversation` | Atualiza mensagem e/ou resposta de uma conversa |
| `delete_conversation` | Remove uma conversa pelo ID |
| `search_conversations` | Busca texto livre em mensagens e respostas |

O banco de dados é criado automaticamente em `database/conversations.db` na primeira execução.

## Pré-requisitos

- Node.js 18+
- Yarn

## Instalação

```bash
yarn install
yarn build
```

## Uso

### Desenvolvimento

```bash
yarn dev
```

### Produção

```bash
yarn build
yarn start
```

O servidor roda via **stdio**, conforme o protocolo MCP. Ele não expõe porta HTTP.

## Testando com MCP Inspector

```bash
npx @modelcontextprotocol/inspector node dist/index.js
```

Abre uma interface web para explorar e testar as tools com parâmetros customizados.

## Integrando com Claude Desktop

Adicione ao arquivo de configuração do Claude Desktop (`claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "chatbot-v2": {
      "command": "node",
      "args": ["/caminho/absoluto/para/dist/index.js"]
    }
  }
}
```

## Exemplos de uso das tools

**get_currency**
```json
{ "pairs": ["USD-BRL", "EUR-BRL", "BTC-BRL"] }
```

**get_cep**
```json
{ "cep": "01310-100" }
```

**create_conversation**
```json
{ "user_id": "user123", "message": "Olá!", "response": "Olá! Como posso ajudar?" }
```

**search_conversations**
```json
{ "query": "Olá", "limit": 10 }
```

## Estrutura do projeto

```
src/
├── index.ts              # Servidor MCP (stdio transport)
├── tools/index.ts        # Definição e handlers de todas as tools
├── services/http.ts      # Integrações HTTP (weather simulado, ViaCEP)
└── db/conversations.ts   # CRUD SQLite com better-sqlite3
```

## Tecnologias

- `@modelcontextprotocol/sdk` — SDK oficial do MCP
- `better-sqlite3` — banco SQLite síncrono
- `axios` — cliente HTTP (AwesomeAPI, ViaCEP)
- `zod` — validação de inputs
- `typescript` + `tsx`
