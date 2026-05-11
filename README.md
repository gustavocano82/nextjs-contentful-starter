# Tarefas — PWA Next.js

App pessoal de tarefas, otimizado para iPhone (PWA "Add to Home Screen") e alimentável via REST a partir de qualquer cliente — incluindo o Claude chat.

## Stack

- Next.js 16 (App Router) + React 19
- Tailwind v4
- Armazenamento: `data/tasks.json` (filesystem) — fácil de trocar por DB depois

## Rodando localmente

```bash
cp .env.example .env
# defina API_TOKEN com algo aleatório e longo
npm install
npm run dev
```

Abra `http://localhost:3000`. A rota raiz redireciona para `/tasks`. Cole o token na primeira tela.

## Instalando no iPhone

1. Suba o app em HTTPS (Vercel/Netlify/etc.). PWAs no iOS exigem HTTPS.
2. No iPhone, abra a URL no Safari.
3. Toque em compartilhar → **Adicionar à Tela de Início**.
4. Abra o ícone que aparece. Vai abrir em tela cheia, sem barra de URL.
5. Cole o `API_TOKEN` na primeira tela.

## API

Todas as rotas exigem `Authorization: Bearer <API_TOKEN>` (se `API_TOKEN` estiver definido).

| Método | Caminho            | Corpo                                  | Resposta                  |
| ------ | ------------------ | -------------------------------------- | ------------------------- |
| GET    | `/api/tasks`       | —                                      | `{ tasks: [...] }`        |
| POST   | `/api/tasks`       | `{ title, notes?, due? }`              | `{ task }` (201)          |
| PATCH  | `/api/tasks/{id}`  | `{ title?, notes?, due?, done? }`      | `{ task }`                |
| DELETE | `/api/tasks/{id}`  | —                                      | 204                       |

`GET /api/tasks?done=false` para esconder concluídas.

### Exemplos curl

```bash
# Listar
curl -H "Authorization: Bearer $API_TOKEN" https://seu-app/api/tasks

# Criar
curl -X POST https://seu-app/api/tasks \
  -H "Authorization: Bearer $API_TOKEN" \
  -H "content-type: application/json" \
  -d '{"title":"Comprar pão","due":"2026-05-12"}'

# Concluir
curl -X PATCH https://seu-app/api/tasks/<id> \
  -H "Authorization: Bearer $API_TOKEN" \
  -H "content-type: application/json" \
  -d '{"done":true}'

# Apagar
curl -X DELETE https://seu-app/api/tasks/<id> \
  -H "Authorization: Bearer $API_TOKEN"
```

## Alimentando pelo Claude chat

Como o app é REST, qualquer um destes funciona:

- Cole comandos curl aqui no chat e peça para o Claude executar/ajustar.
- Crie uma ferramenta MCP que faça HTTP nessas rotas (recomendado para uso recorrente).
- Use o Claude.ai com uma integração genérica de fetch.

## Notas

- `data/tasks.json` é filesystem; em hosts serverless (Vercel/Netlify Functions) o disco é efêmero. Para produção real troque por Vercel KV, Upstash Redis, Postgres, ou Contentful (o starter original já tem credenciais para isso).
- O `API_TOKEN` é comparado em tempo constante (`crypto.timingSafeEqual`-like).
- O token do cliente fica em `localStorage`; serve para um usuário pessoal, não compartilhe a URL com pessoas em quem não confie.
