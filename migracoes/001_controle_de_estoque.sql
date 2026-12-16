-- Migração 001: controle de estoque.
-- Não destrutiva: só adiciona colunas, com padrão, e preserva todos os produtos existentes.
-- Pode ser executada mais de uma vez.
--
-- Execução (a partir da raiz do projeto):
--   psql -h localhost -p 5432 -U postgres -d produtos_db -v ON_ERROR_STOP=1 -f migracoes/001_controle_de_estoque.sql

BEGIN;

ALTER TABLE produtos
    ADD COLUMN IF NOT EXISTS quantidade     INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS estoque_minimo INTEGER NOT NULL DEFAULT 5;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_produtos_quantidade_nao_negativa') THEN
        ALTER TABLE produtos
            ADD CONSTRAINT ck_produtos_quantidade_nao_negativa CHECK (quantidade >= 0);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'ck_produtos_estoque_minimo_nao_negativo') THEN
        ALTER TABLE produtos
            ADD CONSTRAINT ck_produtos_estoque_minimo_nao_negativo CHECK (estoque_minimo >= 0);
    END IF;
END $$;

COMMIT;
