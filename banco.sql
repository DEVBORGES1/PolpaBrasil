-- Script de criação do banco e das tabelas (PostgreSQL). Versão atual (v2.0).
-- Execute com o psql, a partir da pasta do projeto:
--   psql -h localhost -p 5432 -U postgres -f banco.sql
-- Pode ser executado mais de uma vez: não recria nem apaga dados existentes.
--
-- Atenção: este script serve para instalações novas. Um banco criado com a versão 1.0
-- (tabela produtos sem estoque e sem categoria) deve ser atualizado com os scripts da pasta
-- migracoes/, em ordem (001 e depois 002).

-- CREATE DATABASE não aceita IF NOT EXISTS; o \gexec só executa o comando se o banco não existir.
SELECT 'CREATE DATABASE produtos_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'produtos_db')\gexec

\connect produtos_db

CREATE TABLE IF NOT EXISTS categorias (
    id           SERIAL       PRIMARY KEY,
    nome         VARCHAR(60)  NOT NULL,
    descricao    VARCHAR(255),
    data_criacao TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Nomes de categoria únicos, sem diferenciar maiúsculas de minúsculas.
CREATE UNIQUE INDEX IF NOT EXISTS uq_categorias_nome ON categorias (LOWER(nome));

-- Categoria padrão: usada quando o produto é cadastrado sem categoria.
INSERT INTO categorias (nome, descricao)
SELECT 'Sem categoria', 'Produtos ainda não classificados'
WHERE NOT EXISTS (SELECT 1 FROM categorias WHERE LOWER(nome) = 'sem categoria');

CREATE TABLE IF NOT EXISTS produtos (
    id             SERIAL        PRIMARY KEY,
    nome           VARCHAR(100)  NOT NULL,
    preco          NUMERIC(10,2) NOT NULL CHECK (preco > 0),
    ativo          BOOLEAN       NOT NULL DEFAULT TRUE,
    data_cadastro  TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    quantidade     INTEGER       NOT NULL DEFAULT 0 CONSTRAINT ck_produtos_quantidade_nao_negativa CHECK (quantidade >= 0),
    estoque_minimo INTEGER       NOT NULL DEFAULT 5 CONSTRAINT ck_produtos_estoque_minimo_nao_negativo CHECK (estoque_minimo >= 0),
    -- RESTRICT: impede apagar uma categoria que ainda tenha produtos.
    categoria_id   INTEGER       NOT NULL CONSTRAINT fk_produtos_categoria REFERENCES categorias (id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_produtos_nome ON produtos (LOWER(nome));
CREATE INDEX IF NOT EXISTS idx_produtos_categoria ON produtos (categoria_id);
