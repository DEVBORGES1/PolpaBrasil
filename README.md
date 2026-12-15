# Teste CRUD de Produtos

Aplicação web para cadastro de produtos: listar, buscar por nome, incluir e editar. Não há exclusão nem autenticação (fora do escopo do teste).

## Tecnologias

| Camada | Tecnologias |
|---|---|
| Back-end | Python, FastAPI, SQLAlchemy 2, Pydantic 2, psycopg 3 |
| Banco | PostgreSQL |
| Front-end | React, TypeScript, Vite, CSS puro, Fetch API nativa (sem bibliotecas extras) |
| Testes | pytest + TestClient do FastAPI |

## Estrutura

```text
teste-crud-produtos/
├── api/            # API FastAPI
│   ├── app/
│   │   ├── models/     # tabelas (SQLAlchemy)
│   │   ├── schemas/    # validação de entrada/saída (Pydantic)
│   │   ├── routes/     # endpoints HTTP
│   │   ├── services/   # acesso a dados / regras
│   │   ├── database.py # conexão (lê o .env)
│   │   └── main.py     # app, CORS e tratamento de erros
│   ├── tests/
│   ├── requirements.txt
│   └── .env.example
├── web/            # React + Vite + TypeScript
├── banco.sql       # criação do banco e da tabela
└── README.md
```

## Pré-requisitos

- Python 3.11 ou superior
- Node.js 20 ou superior (com npm)
- PostgreSQL 14 ou superior (ou Docker, ver abaixo)
- Git

## 1. Instalar o PostgreSQL

**Windows / macOS / Linux:** baixe o instalador em <https://www.postgresql.org/download/>, anote a senha do usuário `postgres` definida na instalação e mantenha a porta padrão `5432`. Confirme que o `psql` está no PATH (`psql --version`).

**Alternativa com Docker** (não precisa instalar nada além do Docker):

```bash
docker run -d --name pg-produtos -e POSTGRES_PASSWORD=minha_senha -p 5432:5432 postgres:17
```

Se a porta 5432 já estiver em uso, troque por `-p 5433:5432` e use `5433` em `DB_PORT` no passo 3.

## 2. Criar o banco e a tabela (`banco.sql`)

Na raiz do projeto:

```bash
psql -h localhost -p 5432 -U postgres -f banco.sql
```

Com Docker:

```bash
# Linux/macOS/Git Bash
docker exec -i pg-produtos psql -U postgres < banco.sql
# PowerShell
Get-Content banco.sql -Raw | docker exec -i pg-produtos psql -U postgres
```

O script cria o banco `produtos_db` e a tabela `produtos`. Pode ser executado várias vezes sem perder dados.

## 3. Configurar a conexão (`.env`)

```bash
cd api
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
```

Edite `api/.env` com seus dados (host, porta, usuário, senha e nome do banco). Esse arquivo **não vai para o Git**. A conexão nunca fica fixa no código.

## 4. Instalar as dependências e executar a API

```bash
cd api
python -m venv .venv
.venv\Scripts\activate          # Windows (PowerShell/cmd)
# source .venv/bin/activate     # Linux/macOS
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- API: <http://localhost:8000>
- Documentação interativa (Swagger): <http://localhost:8000/docs>

## 5. Executar o front-end (React)

Em outro terminal:

```bash
cd web
npm install
npm run dev
```

Abra <http://localhost:5173>. A URL da API fica em `web/src/config.ts` (padrão `http://localhost:8000`) e pode ser trocada com `VITE_API_URL` (ver `web/.env.example`).

> Se a porta 5173 estiver ocupada, o Vite usa outra (ex.: 5174). Nesse caso inclua a nova origem em `CORS_ORIGINS` no `api/.env` e reinicie a API.

## Endpoints

| Método | Rota | Descrição | Respostas |
|---|---|---|---|
| GET | `/produtos` | Lista produtos. Parâmetro opcional `q` filtra por parte do nome (sem diferenciar maiúsculas) | 200 |
| POST | `/produtos` | Cria produto. Corpo: `{"nome": "...", "preco": 19.9, "ativo": true}` | 201, 422 |
| PUT | `/produtos/{id}` | Edita produto. Não altera a data de cadastro | 200, 404, 422 |

Regras: `nome` obrigatório (até 100 caracteres), `preco` maior que zero (até 2 casas decimais), `ativo` padrão `true`.

Erro de validação (422):

```json
{"detail": "O preço deve ser maior que zero.", "erros": ["O preço deve ser maior que zero."]}
```

Produto inexistente (404):

```json
{"detail": "Produto com id 9999 não encontrado."}
```

## Testes automatizados

```bash
cd api
python -m pytest
```

Os testes usam um banco SQLite em memória, isolado: não tocam no PostgreSQL de desenvolvimento nem exigem o `.env`. Cobrem cadastro válido, preço inválido, nome vazio/ausente, edição de produto inexistente (404), preservação da data de cadastro e busca parcial.

## Fluxo de Git

`feature/joao/cadastro-produtos` → Pull Request → `develop` → Pull Request → `main`. A branch `teste` também existe, conforme exigido.
