# WhatsApp Automation 2025

Sistema completo de automação para WhatsApp usando Next.js 14 e whatsapp-web.js.

## Recursos

- ✅ Conexão via QR Code
- ✅ Interface profissional estilo WhatsApp
- ✅ Multi-sessões simultâneas
- ✅ Mensagens em tempo real com Socket.io
- ✅ Persistência com SQLite + Prisma
- ✅ Dashboard administrativo
- ✅ Chat em tempo real

## Instalação

1. Clone o repositório
2. Instale as dependências:
```bash
npm install
```

3. Configure o banco de dados:
```bash
npx prisma generate
npx prisma db push
```

4. Inicie o servidor de desenvolvimento:
```bash
npm run dev
```

5. Acesse http://localhost:3333

## Tecnologias

- **Frontend**: Next.js 14.2.0, React 18.3.0
- **WhatsApp**: whatsapp-web.js 1.23.0
- **Tempo Real**: Socket.io 4.8.0
- **Banco de Dados**: SQLite + Prisma ORM
- **Estilização**: Tailwind CSS 3.4.0

## Estrutura do Projeto

```
/app                  # App Router do Next.js
  /api/whatsapp      # APIs do WhatsApp
  /dashboard         # Dashboard administrativo
  /chat              # Interface de chat
/components          # Componentes React
/lib                 # Lógica de negócios
/prisma              # Schema do banco de dados
```

## Como Usar

1. Na página inicial, crie uma nova sessão com ID e nome únicos
2. Escaneie o QR Code com seu WhatsApp
3. Após conectar, acesse o Dashboard para ver suas sessões
4. Clique em "Chat" para enviar e receber mensagens

## Variáveis de Ambiente

Copie o arquivo `.env.example` para `.env` e configure:

```env
DATABASE_URL=file:./dev.db
WHATSAPP_SESSION_PATH=./sessions
NEXTAUTH_SECRET=your-secret-key
NEXTAUTH_URL=http://localhost:3333
PORT=3333
```

## Licença

MIT