-- Script de criação do banco e da tabela (PostgreSQL).
-- Execute com o psql, a partir da pasta do projeto:
--   psql -h localhost -p 5432 -U postgres -f banco.sql
-- Pode ser executado mais de uma vez: não recria nem apaga dados existentes.

-- CREATE DATABASE não aceita IF NOT EXISTS; o \gexec só executa o comando se o banco não existir.
SELECT 'CREATE DATABASE produtos_db'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'produtos_db')\gexec

\connect produtos_db

CREATE TABLE IF NOT EXISTS produtos (
    id            SERIAL        PRIMARY KEY,
    nome          VARCHAR(100)  NOT NULL,
    preco         NUMERIC(10,2) NOT NULL CHECK (preco > 0),
    ativo         BOOLEAN       NOT NULL DEFAULT TRUE,
    data_cadastro TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    quantidade     INTEGER      NOT NULL DEFAULT 0 CONSTRAINT ck_produtos_quantidade_nao_negativa CHECK (quantidade >= 0),
    estoque_minimo INTEGER      NOT NULL DEFAULT 5 CONSTRAINT ck_produtos_estoque_minimo_nao_negativo CHECK (estoque_minimo >= 0)
);

CREATE INDEX IF NOT EXISTS idx_produtos_nome ON produtos (LOWER(nome));
