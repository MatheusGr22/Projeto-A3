# Lastro

Frontend React, TypeScript e Vite; backend ASP.NET Core 10 com SQLite e Entity
Framework Core.

## Acesso de demonstração

As credenciais abaixo são exclusivas para trabalhos acadêmicos e desenvolvimento
local:

- **E-mail:** `demo@lastro.local`
- **Senha:** `LastroA3!2026`

O Seed cria a conta, uma `Pessoa` independente, três investimentos e transações
de demonstração de setembro de 2026 somente no ambiente `Development`. A senha
é armazenada com hash; as credenciais não devem
ser usadas ou configuradas em produção. O login de demonstração é bloqueado em
produção, e o backend não cria a conta nem os dados fictícios nesse ambiente.
O perfil, os ativos e os valores semeados são exclusivamente ilustrativos.

## Como executar localmente

Na raiz do repositório, inicie a API:

```powershell
dotnet run --project Lastro.Api\Lastro.Api.csproj --launch-profile http
```

Em outro terminal, inicie o frontend:

```powershell
Set-Location lastro-ui
npm install
npm run dev
```

A API usa `http://localhost:5246`; o Vite usa normalmente `http://localhost:5173`.
O CORS de desenvolvimento permite as origens locais `localhost` e `127.0.0.1`
nas portas 5173 e 5174. O banco SQLite local fica em `Lastro.Api\lastro.db`;
as migrações são aplicadas ao iniciar a API.

Em outros ambientes, configure `ConnectionStrings:DefaultConnection` e a lista
explícita de origens em `Cors:AllowedOrigins`; a autenticação em produção exige
HTTPS para enviar o cookie seguro.

## Autenticação e dados

O login valida e-mail/senha no backend e cria uma sessão em cookie `HttpOnly`.
O frontend não armazena a senha nem credenciais em `localStorage`. O modelo
`Usuario` é separado de `Pessoa`, com vínculo individual, para permitir cadastro
futuro sem alterar o modelo de autenticação. Os registros antigos de `Pessoa`
permanecem sem vínculo à conta de demonstração.

Os endpoints de investimentos e transações exigem sessão e usam a `Pessoa`
associada ao usuário autenticado; não aceitam um `PessoaId` enviado pelo
cliente. Dashboard, Histórico, Investimentos e Transações consomem esses dados
pela API. O Histórico mostra aplicações e estimativas disponíveis no modelo
atual; Transações é a tela de movimentações financeiras.

A API oferece listagem paginada e filtrável, resumo mensal, criação, edição,
exclusão e atualização de categoria em lote para transações. As movimentações
de demonstração são dados persistidos no SQLite e ficam vinculadas somente à
conta demo. Transferências e transações pendentes não alteram o resultado
realizado do mês. Cadastro de usuários, recuperação de senha, login Google,
exportação e inclusão de investimentos ainda não estão disponíveis nesta versão.

`GET /api/dashboard?periodo=AAAA-MM&intervalo=6m|1y|all` fornece o resumo
autenticado da Visão Geral, com saldos de contas calculados a partir do saldo-base
e das transações efetivadas, despesas por categoria, últimas movimentações,
orçamento, metas e pontos de patrimônio. O Seed de desenvolvimento inclui
registros fictícios de contas, orçamento, metas e evolução patrimonial para a
conta demo. Os pontos históricos representam dados demonstrativos; a aplicação
ainda não integra cotações nem possui cadastro/manutenção de metas e orçamento.

## React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and
some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react/README.md)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react-swc)

## React Compiler

The React Compiler is not enabled on this template because of its impact on build
performance. To add it, see the React Compiler installation documentation.
