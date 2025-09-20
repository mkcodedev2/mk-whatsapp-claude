# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Projeto WhatsApp Automation 2025

Este é um projeto de automação do WhatsApp usando Next.js 14+ e whatsapp-web.js.

## Comandos de Desenvolvimento

### Instalação de Dependências
```bash
npm install
```

### Desenvolvimento
```bash
npm run dev
# Roda na porta 3333 por padrão
```

### Build para Produção
```bash
npm run build
npm start
# Roda na porta 3333 em produção
```

### Testes (quando implementados)
```bash
npm test
```

## Arquitetura e Estrutura

### Stack Tecnológica Principal
- **Frontend**: Next.js 14.2.0 com React 18.3.0
- **WhatsApp Client**: whatsapp-web.js 1.34.1 (versão mais estável)
- **Tempo Real**: Socket.io 4.8.0 para comunicação em tempo real
- **Banco de Dados**: SQLite com Prisma ORM (simples e sem configuração)
- **Estilização**: Tailwind CSS 3.4.0

### Estrutura de Diretórios Recomendada
```
/app                    # App Router do Next.js 14
  /api/whatsapp        # APIs do WhatsApp
  /dashboard           # Interface administrativa
  /chat               # Interface de chat
  /components         # Componentes React reutilizáveis
  /lib               # Lógica de negócios e utilitários
```

### Configuração do Cliente WhatsApp
O cliente WhatsApp deve usar estas configurações específicas para máxima estabilidade:
- **LocalAuth** para persistência de sessão
- **Puppeteer headless** para produção
- **WebVersionCache remoto** para evitar bloqueios
- **Porta dinâmica** para Socket.io evitar conflitos

### Funcionalidades Essenciais
1. **QR Code Generation**: Atualização automática a cada 30 segundos
2. **Multi-Session Support**: Múltiplas sessões WhatsApp simultâneas
3. **Persistência**: Todas as mensagens e contatos salvos no banco SQLite local
4. **Tempo Real**: Eventos via Socket.io para atualizações instantâneas

### Variáveis de Ambiente Necessárias
```env
DATABASE_URL=file:./dev.db
WHATSAPP_SESSION_PATH=./sessions
NEXTAUTH_SECRET=your-random-secret-key
NEXTAUTH_URL=http://localhost:3333
PORT=3333
```

## Notas Importantes

- **Sempre usar whatsapp-web.js versão 1.34.1** - é a versão mais estável e mantida ativamente
- **Implementar porta dinâmica para Socket.io** para evitar conflitos
- **QR Code deve ter timer visual de expiração** (90 segundos padrão)
- **Todas as mensagens devem ser persistidas** no banco de dados SQLite local
- **Interface deve seguir padrão visual do WhatsApp** para familiaridade do usuário
- **SQLite é perfeito para este projeto** - sem necessidade de servidor de banco externo