# 🚀 WhatsApp Automation 2025

Sistema moderno de automação para WhatsApp Web desenvolvido com as tecnologias mais recentes de 2025.

![Next.js](https://img.shields.io/badge/Next.js-14.2.0-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue?style=for-the-badge&logo=typescript)
![WhatsApp](https://img.shields.io/badge/WhatsApp-Web.js-green?style=for-the-badge&logo=whatsapp)
![Socket.io](https://img.shields.io/badge/Socket.io-4.8.0-black?style=for-the-badge&logo=socket.io)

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

### Frontend
- **Next.js 14.2.0** - Framework React com App Router
- **React 18.3.0** - Biblioteca de componentes
- **TypeScript** - Tipagem estática
- **Tailwind CSS 3.4.0** - Estilização moderna

### Backend
- **whatsapp-web.js 1.34.1** - Cliente WhatsApp Web (versão estável 2025)
- **Socket.io 4.8.0** - WebSocket para real-time
- **Prisma ORM** - Gerenciamento de banco de dados
- **SQLite** - Banco de dados local
- **Puppeteer** - Automação do navegador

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

## 🤝 Contribuindo

Contribuições são bem-vindas! Sinta-se à vontade para:

1. Fork o projeto
2. Criar uma branch (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abrir um Pull Request

## 📄 Licença

Este projeto está sob licença MIT.

## 👨‍💻 Autor

**MK Code Dev** - [@mkcodedev2](https://github.com/mkcodedev2)

---

Feito com ❤️ usando Next.js e WhatsApp Web JS