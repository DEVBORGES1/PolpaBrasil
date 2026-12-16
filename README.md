# Gestão de Produtos e Estoque (v2.0)

Aplicação web para cadastro de produtos com controle de estoque. A v1 era um CRUD de produtos; a v2 acrescenta:

- **Estoque:** quantidade e estoque mínimo por produto, com situação calculada (Normal, Baixo, Esgotado).
- **Alertas de estoque:** página com os produtos que precisam de atenção e contador na sidebar.
- **Categorias:** criar e editar (sem exclusão), filtro de produtos por categoria.
- **Detalhes do produto:** página individual com situação do estoque e valor total em estoque.
- **Controle de estoque:** tabela com ajuste direto de quantidade e mínimo (não registra movimentações).
- **Relatórios e Dashboard:** indicadores e gráficos (SVG/CSS) calculados no PostgreSQL.

A exclusão existe só para produtos (definitiva, com confirmação na tela); categorias não podem ser excluídas. Não há autenticação, histórico de movimentações, fornecedores, vendas ou exportação (fora do escopo).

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
├── api/
│   ├── app/
│   │   ├── models/     # tabelas (SQLAlchemy): Produto, Categoria
│   │   ├── schemas/    # validação de entrada/saída (Pydantic)
│   │   ├── routes/     # endpoints HTTP (produtos, categorias, estoque, relatorios)
│   │   ├── services/   # regras e consultas (inclui a regra de situação do estoque)
│   │   ├── database.py # conexão (lê o .env)
│   │   └── main.py     # app, CORS e tratamento de erros
│   ├── tests/
│   ├── requirements.txt
│   └── .env.example
├── web/                # React + Vite + TypeScript
│   └── src/{pages,components,services,hooks,utils}
├── migracoes/          # migrações SQL para quem já tem o banco da v1
├── banco.sql           # esquema completo da v2 (instalação nova)
└── README.md
```

## Pré-requisitos

- Python 3.11 ou superior
- Node.js 20.19+ ou 22.12+ (com npm; exigência do Vite 8)
- PostgreSQL 14 ou superior (ou Docker, ver abaixo)
- Git

## 0. Clonar o repositório

```bash
git clone https://github.com/DEVBORGES1/PolpaBrasil.git teste-crud-produtos
cd teste-crud-produtos
```

## 1. Instalar o PostgreSQL

**Windows / macOS / Linux:** baixe o instalador em <https://www.postgresql.org/download/>, anote a senha do usuário `postgres` e mantenha a porta padrão `5432`. Confirme que o `psql` está no PATH (`psql --version`).

**Alternativa com Docker:**

```bash
docker run -d --name pg-produtos -e POSTGRES_PASSWORD=minha_senha -p 5432:5432 postgres:17
```

Se a porta 5432 já estiver em uso, troque por `-p 5433:5432` e use `5433` em `DB_PORT` no passo 3.

## 2. Criar o banco

### Instalação nova

Na raiz do projeto:

```bash
psql -h localhost -p 5432 -U postgres -f banco.sql
```

Com Docker, copie o arquivo para o container e execute (evita problemas de codificação com pipes no PowerShell):

```bash
docker cp banco.sql pg-produtos:/tmp/banco.sql
docker exec pg-produtos psql -U postgres -f /tmp/banco.sql
```

O script cria o banco `produtos_db`, as tabelas `categorias` e `produtos` e a categoria padrão "Sem categoria". Pode ser executado várias vezes sem perder dados.

### Já tenho o banco da v1 (atualização sem perda de dados)

Aplique as migrações, em ordem, no banco `produtos_db`:

```bash
psql -h localhost -p 5432 -U postgres -d produtos_db -f migracoes/001_controle_de_estoque.sql
psql -h localhost -p 5432 -U postgres -d produtos_db -f migracoes/002_categorias.sql
```

- Cada migração é transacional e idempotente (rodar de novo não causa erro nem altera dados).
- Produtos existentes recebem `quantidade = 0`, `estoque_minimo = 5` e a categoria "Sem categoria". Nada é apagado e `data_cadastro` não muda.
- Faça um backup antes (`pg_dump -U postgres -f backup.sql produtos_db`).

## 3. Configurar a conexão (`.env`)

```bash
cd api
cp .env.example .env        # Windows PowerShell: Copy-Item .env.example .env
```

Edite `api/.env` (host, porta, usuário, senha, nome do banco e `CORS_ORIGINS`). Esse arquivo **não vai para o Git**.

## 4. Instalar as dependências e executar a API

```bash
cd api
python -m venv .venv
.venv\Scripts\activate          # Windows
# source .venv/bin/activate     # Linux/macOS
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- API: <http://localhost:8000>
- Swagger: <http://localhost:8000/docs>

## 5. Executar o front-end

Deixe a API rodando e abra **outro terminal**, na raiz do projeto:

```bash
cd web
npm install
npm run dev
```

Abra <http://localhost:5173>. A URL da API fica em `web/src/config.ts` (padrão `http://localhost:8000`) e pode ser trocada com `VITE_API_URL`.

> Se a porta 5173 estiver ocupada, o Vite usa outra. Inclua a nova origem em `CORS_ORIGINS` no `api/.env` e reinicie a API.

Outros comandos, dentro de `web/`:

```bash
npm run build     # checagem de tipos + build de produção em dist/
npm run preview   # serve o build localmente
npm run lint      # oxlint
```

## Páginas

| Menu | Rota | Função |
|---|---|---|
| Dashboard | `#/dashboard` | Indicadores gerais, situação do estoque e produtos que precisam de atenção |
| Produtos | `#/produtos` | CRUD, busca por nome e filtro por categoria |
| (detalhe) | `#/produtos/{id}` | Dados completos, situação e valor total em estoque |
| Categorias | `#/categorias` | Criar, editar e ver a quantidade de produtos |
| Controle de estoque | `#/estoque` | Ajuste direto de quantidade e mínimo, filtro por situação |
| Alertas de estoque | `#/alertas` | Baixo e esgotado, com contador na sidebar |
| Relatórios | `#/relatorios` | Totais, valor em estoque, distribuição por categoria, rankings |

## Regra de situação do estoque

| Situação | Condição |
|---|---|
| Esgotado | `quantidade = 0` |
| Baixo | `quantidade > 0` e `quantidade <= estoque_minimo` |
| Normal | `quantidade > estoque_minimo` |

A situação é derivada, nunca gravada, e o sistema nunca altera `ativo` sozinho. A regra existe em um único lugar (`api/app/services/estoque.py`), tanto em Python quanto em SQL, e há teste garantindo que as duas versões concordam.

## Endpoints

| Método | Rota | Descrição | Respostas |
|---|---|---|---|
| GET | `/produtos` | Lista. Filtros opcionais: `q` (parte do nome), `situacao` (`normal`/`baixo`/`esgotado`), `categoria_id` | 200 |
| GET | `/produtos/{id}` | Detalhe do produto | 200, 404 |
| POST | `/produtos` | Cria. `quantidade` (padrão 0), `estoque_minimo` (padrão 5) e `categoria_id` (padrão "Sem categoria") são opcionais | 201, 422 |
| PUT | `/produtos/{id}` | Edita. Campos de estoque e categoria omitidos são preservados; não altera a data de cadastro | 200, 404, 422 |
| DELETE | `/produtos/{id}` | Exclui o produto **definitivamente** (não há como desfazer) | 204, 404 |
| PATCH | `/produtos/{id}/estoque` | Ajusta `quantidade` e `estoque_minimo` | 200, 404, 422 |
| GET | `/categorias` | Lista com `quantidade_produtos` | 200 |
| GET | `/categorias/{id}` | Detalhe | 200, 404 |
| POST | `/categorias` | Cria. Nome único, sem diferenciar maiúsculas | 201, 409, 422 |
| PUT | `/categorias/{id}` | Edita nome e descrição | 200, 404, 409, 422 |
| GET | `/estoque/resumo` | Contagem por situação e total de atenção | 200 |
| GET | `/estoque/alertas` | Resumo e produtos em baixo/esgotado | 200 |
| GET | `/relatorios/resumo` | Indicadores, distribuição por categoria, rankings | 200 |

Produtos podem ser excluídos (definitivo, após confirmação na tela). Não existe exclusão de categorias.

Regras principais: `nome` obrigatório (até 100 caracteres); `preco` maior que zero com até 2 casas; `quantidade` e `estoque_minimo` inteiros maiores ou iguais a zero (zero é permitido).

Erro de validação (422):

```json
{"detail": "O campo 'quantidade' não pode ser negativo.", "erros": ["O campo 'quantidade' não pode ser negativo."]}
```

Nome de categoria repetido (409):

```json
{"detail": "Já existe uma categoria chamada \"Periféricos\"."}
```

## Testes automatizados

```bash
cd api
python -m pytest
```

Por padrão usam SQLite em memória (não tocam no PostgreSQL de desenvolvimento nem exigem o `.env`). São 86 testes: produtos, exclusão, estoque (validações e preservação), alertas (classificação), categorias (criação, edição, duplicidade, associação, filtro), detalhe do produto e relatórios (incluindo `SUM(preço × quantidade)`).

### Rodar a mesma suíte no PostgreSQL

Crie um banco **separado** (por segurança a suíte recusa o banco `produtos_db`) e aponte `TEST_DATABASE_URL`:

```bash
# PowerShell, dentro de api/
psql -h localhost -p 5432 -U postgres -c "CREATE DATABASE produtos_test;"   # só na primeira vez
$env:TEST_DATABASE_URL="postgresql+psycopg://postgres:SENHA@localhost:5432/produtos_test"
python -m pytest
```

As tabelas desse banco são recriadas a cada teste. Leva alguns minutos.

### Teste de integração React ↔ API ↔ PostgreSQL

Com banco, API e front rodando (passos 2 a 5), confira manualmente o fluxo completo:

1. Em **Categorias**, crie uma categoria; repita o nome com outras maiúsculas e veja o erro de duplicidade.
2. Em **Produtos**, cadastre um produto escolhendo a categoria, com quantidade e mínimo.
3. Em **Controle de estoque**, altere a quantidade para abaixo do mínimo e salve: a situação muda e o contador da sidebar sobe.
4. Em **Alertas de estoque**, o produto aparece; abra os detalhes e confira o valor total (preço × quantidade).
5. Em **Relatórios** e **Dashboard**, confira que os totais refletem o que foi feito.

## Fluxo de Git

`feature/joao/...` → Pull Request → `develop` → Pull Request → `main`. A branch `teste` também existe, conforme exigido. A v2 foi desenvolvida em `feature/joao/estoque-categorias-v2` e a exclusão de produtos em `feature/joao/excluir-produto`.
