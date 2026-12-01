
<div align="center">

  <img src="./public/finity-logo.png" alt="Finity Logo" width="120" />

  # Finity — Gestão Financeira

  **Organize suas finanças. Simplifique sua gestão. Transforme decisões.**

  Plataforma de gestão financeira empresarial desenvolvida para centralizar,
  organizar e acompanhar as operações financeiras de uma organização.

  ![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
  ![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)
  ![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)
  ![.NET](https://img.shields.io/badge/.NET-512BD4?style=for-the-badge&logo=dotnet&logoColor=white)
  ![SQL Server](https://img.shields.io/badge/SQL_Server-CC2927?style=for-the-badge&logoColor=white)

</div>

---

## Sobre o projeto

O **Finity** é uma plataforma de gestão financeira empresarial que tem como
objetivo simplificar o controle das receitas, despesas e compromissos
financeiros de uma organização.

A aplicação reúne informações financeiras em uma interface moderna,
intuitiva e centralizada, proporcionando maior organização, visibilidade
e apoio à tomada de decisões.

O ecossistema Finity é composto por uma aplicação web, uma aplicação mobile
e uma API responsável pela comunicação com o banco de dados e pelo
processamento das operações financeiras.

Este repositório contém o **front-end web** da plataforma.

---

## Funcionalidades

### Dashboard financeiro

- Visão geral da situação financeira da empresa.
- Indicadores de receitas, despesas e saldo.
- Gráfico de fluxo de caixa.
- Distribuição de despesas por categoria.
- Acompanhamento das movimentações recentes.

### Movimentações financeiras

- Consulta de entradas e saídas.
- Filtros por tipo, categoria, centro de custo e período.
- Visualização detalhada das movimentações.
- Identificação de movimentações canceladas e estornos.
- Interface de preparação e validação de novas movimentações.

### Contas a pagar

- Cadastro e edição de compromissos financeiros.
- Acompanhamento de vencimentos.
- Registro de pagamentos parciais e totais.
- Consulta do saldo pendente.
- Histórico de pagamentos.
- Acompanhamento da situação financeira de cada conta.

### Contas a receber

- Cadastro e edição de receitas previstas.
- Acompanhamento dos valores a receber.
- Registro de recebimentos parciais e totais.
- Consulta do saldo pendente.
- Histórico de recebimentos.
- Acompanhamento dos vencimentos.

### Administração

- Gerenciamento de usuários.
- Cadastro e edição de categorias financeiras.
- Cadastro e edição de centros de custo.
- Ativação e inativação de registros.
- Controle de navegação por perfil de acesso.
- Validação de senhas no cadastro de usuários.

### Configurações e perfil

- Consulta das informações da organização.
- Visualização do perfil do usuário.
- Tema claro, escuro e automático.
- Persistência das preferências de aparência.
- Orientações para recuperação e alteração de senha.

---

## Perfis de acesso

O Finity possui dois perfis de acesso predefinidos.

| Funcionalidade | Administrador | Operacional |
| :--- | :---: | :---: |
| Dashboard | Sim | Sim |
| Movimentações | Sim | Sim |
| Contas a pagar | Sim | Sim |
| Contas a receber | Sim | Sim |
| Gerenciamento de usuários | Sim | Não |
| Gerenciamento de categorias | Sim | Não |
| Gerenciamento de centros de custo | Sim | Não |
| Configurações | Sim | Sim |
| Meu perfil | Sim | Sim |

A interface utiliza controle de permissões para definir os módulos
disponíveis na navegação e restringir o acesso às rotas.

A autorização das operações e a proteção dos dados devem ser garantidas
também pela API.

---

## Identidade visual e experiência do usuário

O Finity possui uma identidade visual própria, desenvolvida com foco
em clareza, consistência e facilidade de utilização.

### Paleta de cores

| Cor | Hexadecimal | Aplicação |
| :--- | :--- | :--- |
| Roxo principal | `#4930C8` | Identidade visual e ações principais |
| Fundo | `#F7F6FC` | Background da aplicação |
| Superfície | `#FFFFFF` | Cards e componentes |
| Texto principal | `#252238` | Títulos e informações |
| Texto secundário | `#777487` | Informações complementares |
| Sucesso | `#219653` | Receitas e operações concluídas |
| Erro | `#EB5757` | Despesas e mensagens de erro |
| Atenção | `#E6A23C` | Alertas e vencimentos |
| Informação | `#2D9CDB` | Mensagens informativas |

### Design System

- Tokens centralizados de cores, tipografia e espaçamento.
- Componentes reutilizáveis.
- Layout responsivo.
- Suporte aos temas claro e escuro.
- Animações e transições suaves.
- Skeleton loading.
- Modais personalizados.
- Notificações por toast.
- Componentes de seleção personalizados.
- Suporte à preferência de movimento reduzido.

### Experiências Finity

A aplicação conta com interfaces próprias para diferentes
contextos financeiros.

| Experiência | Objetivo |
| :--- | :--- |
| Finity Flow | Preparação de movimentações financeiras |
| Finity Insight | Visualização detalhada de movimentações |
| Finity Planner | Planejamento de contas a pagar |
| Finity Track | Acompanhamento de pagamentos |
| Finity Collect | Planejamento de contas a receber |
| Finity Receive | Acompanhamento de recebimentos |
| Finity Structure | Organização dos centros de custo |
| Finity Control | Configurações da aplicação |
| Finity Identity | Identidade e perfil do usuário |

---

## Tecnologias utilizadas

### Front-end Web

- React
- JavaScript
- HTML5
- CSS3
- React Router DOM
- Lucide React
- Typed.js
- Create React App

### Back-end

- C#
- ASP.NET Core Web API
- Entity Framework Core
- Autenticação JWT
- SQL Server
- Microsoft Azure

### Aplicação Mobile

- Flutter
- Dart
- Integração com a API REST

### Ferramentas de desenvolvimento

- Visual Studio Code
- Visual Studio
- Git e GitHub
- Postman
- Figma

---

## Arquitetura da solução

O Finity utiliza uma arquitetura com separação entre a camada
de apresentação, a API e o banco de dados.

```mermaid
flowchart TD
    WEB["Finity Web — React"]
    MOBILE["Finity Mobile — Flutter"]
    API["Finity API — ASP.NET Core"]
    DB[("SQL Server")]

    WEB <-->|HTTPS / REST / JSON| API
    MOBILE <-->|HTTPS / REST / JSON| API
    API <-->|Entity Framework Core| DB
```

As aplicações web e mobile utilizam a mesma API, permitindo
a centralização das informações e das operações financeiras.

---

## Estrutura do projeto

```text
meu-projeto/
├── public/
│   ├── finity-logo.png
│   ├── index.html
│   ├── manifest.json
│   └── robots.txt
│
├── src/
│   ├── assets/
│   │   └── brand/
│   ├── components/
│   │   ├── admin/
│   │   ├── finance/
│   │   ├── layout/
│   │   └── ui/
│   ├── config/
│   ├── contexts/
│   ├── hooks/
│   ├── pages/
│   ├── services/
│   ├── styles/
│   ├── utils/
│   ├── App.js
│   └── index.js
│
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

### Organização das responsabilidades

| Diretório | Responsabilidade |
| :--- | :--- |
| `assets` | Imagens e recursos visuais |
| `components` | Componentes reutilizáveis |
| `config` | Configurações e permissões |
| `contexts` | Gerenciamento de estados globais |
| `hooks` | Hooks personalizados |
| `pages` | Telas da aplicação |
| `services` | Comunicação com a API e autenticação |
| `styles` | Design system e estilos da interface |
| `utils` | Funções auxiliares |

---

## Como executar o projeto

### Pré-requisitos

Antes de iniciar, certifique-se de possuir:

- Node.js
- npm
- Git
- Acesso à API do Finity

### 1. Clonar o repositório

```bash
git clone https://github.com/MarckBr14/meu-projeto.git
```

### 2. Acessar o diretório

```bash
cd meu-projeto
```

### 3. Instalar as dependências

```bash
npm install
```

### 4. Iniciar a aplicação

```bash
npm start
```

A aplicação estará disponível em:

[http://localhost:3000](http://localhost:3000)

---

## Integração com a API

O front-end realiza a comunicação com a API por meio de
requisições HTTP, utilizando JSON para a troca de informações.

A aplicação utiliza autenticação baseada em JWT para as
requisições autenticadas.

### Principais recursos da API

| Recurso | Endpoint |
| :--- | :--- |
| Autenticação | `/api/autenticacao/login` |
| Dashboard | `/api/dashboard` |
| Despesas por categoria | `/api/dashboard/despesas-por-categoria` |
| Fluxo de caixa | `/api/dashboard/fluxo-de-caixa` |
| Movimentações recentes | `/api/dashboard/movimentacoes-recentes` |
| Movimentações | `/api/movimentacoes` |
| Contas a pagar | `/api/contas-pagar` |
| Contas a receber | `/api/contas-receber` |
| Pagamentos | `/api/pagamentos` |
| Recebimentos | `/api/recebimentos` |
| Usuários | `/api/usuarios` |
| Categorias | `/api/categorias` |
| Centros de custo | `/api/centros-custo` |
| Empresas | `/api/empresas` |
| Perfis | `/api/perfis` |

### Variáveis de ambiente

Para configurar a URL da API em um ambiente de produção,
utilize a variável:

```env
REACT_APP_API_URL=https://url-da-api
```

Não inclua senhas, tokens ou informações confidenciais
nos arquivos versionados do projeto.

### Repositório do back-end

[Finity Web API](https://github.com/ReinaldoBarbosa/Finity-Web-Api-)

---

## Scripts disponíveis

| Comando | Descrição |
| :--- | :--- |
| `npm install` | Instala as dependências |
| `npm start` | Inicia o ambiente de desenvolvimento |
| `npm test` | Executa os testes automatizados disponíveis |
| `npm run build` | Gera a versão de produção |

Para gerar a versão otimizada da aplicação:

```bash
npm run build
```

Os arquivos compilados serão disponibilizados no diretório `build/`.

---

## Versionamento

O projeto utiliza Git e GitHub para controle de versão
e colaboração entre os integrantes da equipe.

Os commits seguem a convenção Conventional Commits.

| Prefixo | Finalidade |
| :--- | :--- |
| `feat` | Nova funcionalidade |
| `fix` | Correção de problema |
| `refactor` | Refatoração de código |
| `style` | Alterações de estilo e interface |
| `docs` | Alterações na documentação |
| `chore` | Manutenção e configurações |

---

## Status do projeto

O Finity encontra-se em fase de validação final para
apresentação acadêmica.

- [x] Autenticação de usuários
- [x] Dashboard financeiro
- [x] Consulta de movimentações
- [x] Contas a pagar
- [x] Registro de pagamentos
- [x] Contas a receber
- [x] Registro de recebimentos
- [x] Gerenciamento de usuários
- [x] Gerenciamento de categorias
- [x] Gerenciamento de centros de custo
- [x] Design system
- [x] Temas claro e escuro
- [x] Controle de navegação por perfil
- [x] Identidade visual da aplicação
- [ ] Validação final das funcionalidades
- [ ] Revisão de segurança e autorização da API
- [ ] Validação do build de produção

---

## Projeto acadêmico

O Finity foi desenvolvido como parte de um projeto acadêmico,
aplicando conhecimentos de engenharia de software,
desenvolvimento web e mobile, banco de dados, integração
de sistemas e experiência do usuário.

O projeto busca aproximar os conceitos acadêmicos das
necessidades reais de gestão financeira empresarial.

---

<div align="center">

  <img src="./public/finity-logo.png" alt="Finity" width="60" />

  **Finity**

  Mais controle. Mais clareza. Melhores decisões.

  Desenvolvido com dedicação pela equipe Finity.

</div>
