# Orçaki (Central de Orçamentos)

Aplicação web multi-tenant para prestadores de serviço gerenciarem catálogo, estoque, orçamentos em PDF e controle financeiro básico.

## Tecnologias

- React 19, TypeScript e Vite
- CSS Modules
- Zustand (estado global) e TanStack Query (estado de servidor)
- React Router v7
- `@react-pdf/renderer` para geração de PDF no navegador
- Firebase (Auth e Firestore)
- `i18next` (português, inglês, espanhol e crioulo haitiano)

## Arquitetura e isolamento de dados

- Separação dos dados por tenant no Firestore, restringindo o acesso de cada usuário à sua empresa.
- Autenticação via Firebase Auth (Google Identity Platform).
- Geração de orçamentos em PDF feita integralmente no cliente, sem envio para servidor intermediário.

## Funcionalidades

- Onboarding de empresa e múltiplos usuários por conta.
- Catálogo separado entre serviços (mão de obra) e produtos (com controle de estoque).
- Cadastro de clientes e histórico de orçamentos com cálculo de margem e status.
- Registro de entradas e saídas financeiras vinculado aos orçamentos pagos e compras de estoque.

## Como rodar localmente

Pré-requisitos: Node.js 20+ e um projeto configurado no Firebase Console (Auth e Firestore).

1. Clone o repositório e instale as dependências:
   ```bash
   git clone https://github.com/thepreiss/orcaki-public.git
   cd orcaki-public
   npm install
   ```
2. Crie um arquivo `.env` na raiz com as credenciais do seu projeto Firebase:
   ```env
   VITE_FIREBASE_API_KEY="SUA_API_KEY"
   VITE_FIREBASE_AUTH_DOMAIN="seu-projeto.firebaseapp.com"
   VITE_FIREBASE_PROJECT_ID="seu-projeto"
   VITE_FIREBASE_STORAGE_BUCKET="seu-projeto.firebasestorage.app"
   VITE_FIREBASE_MESSAGING_SENDER_ID="SENDER_ID"
   VITE_FIREBASE_APP_ID="APP_ID"
   VITE_FIREBASE_MEASUREMENT_ID="G-MEASUREMENT_ID"
   ```
   Consulte também [docs/SECRETS_GUIDE.md](./docs/SECRETS_GUIDE.md) para detalhes de configuração de CI/CD.
3. Inicie o servidor de desenvolvimento:
   ```bash
   npm run dev
   ```
