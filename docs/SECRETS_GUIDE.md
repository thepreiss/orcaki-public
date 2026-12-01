# Guia de Gestão de Segredos (Variáveis de Ambiente)

O Orçaki utiliza integrações com Firebase e outros serviços que dependem de chaves e identificadores. Por questões de segurança, esses valores não devem ser versionados diretamente no código-fonte.

## Arquivos Locais

No ambiente de desenvolvimento local, criamos o arquivo `.env.local` na raiz do projeto. Ele já foi automaticamente incluído no `.gitignore`. 
O arquivo `.env.example` serve como um modelo para que novos desenvolvedores saibam quais chaves precisam obter.

## GitHub Actions / Repositório Remoto

Quando você for subir este código para o GitHub, será necessário configurar o repositório para que a integração contínua (CI) e a implantação contínua (CD) ou Firebase Hosting funcionem adequadamente sem vazar chaves.

### Passo a Passo no GitHub:

1. Acesse o seu repositório no GitHub.
2. Vá em **Settings** > **Secrets and variables** > **Actions**.
3. Clique em **New repository secret**.
4. Você deve cadastrar as variáveis de ambiente baseadas no `.env.local`. Exemplo:
   - **Name:** `VITE_FIREBASE_API_KEY`
   - **Secret:** `AIzaSyB...`

### Firebase Hosting com GitHub Actions

Se você rodar `firebase init hosting:github` no terminal para configurar a implantação automatizada, o Firebase criará automaticamente *Secrets* no seu repositório do GitHub (geralmente nomeadas `FIREBASE_SERVICE_ACCOUNT_ORCAKI_B1E48`). Isso permite que a Action do GitHub tenha permissão de gravar no Firebase Hosting.

Caso o processo de Build do Vite requeira as chaves do Firebase (como é o nosso caso, pois o Firebase Client SDK é validado no build/runtime), lembre-se de expor as variáveis configuradas nos Actions no arquivo de pipeline do GitHub (`.github/workflows/firebase-hosting-merge.yml`):

```yaml
jobs:
  build_and_deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm ci
      - run: npm run build
        env:
          VITE_FIREBASE_API_KEY: ${{ secrets.VITE_FIREBASE_API_KEY }}
          VITE_FIREBASE_AUTH_DOMAIN: ${{ secrets.VITE_FIREBASE_AUTH_DOMAIN }}
          # ... e assim por diante para todas as variáveis
```

Dessa maneira, as chaves serão embarcadas no build de produção de forma segura, sem nunca transitar no código-fonte do git.
