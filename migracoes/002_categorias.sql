-- Migração 002: categorias de produtos.
-- Não destrutiva: cria a tabela de categorias, uma categoria padrão ("Sem categoria")
-- e associa a ela todos os produtos já cadastrados, antes de tornar a coluna obrigatória.
-- Pode ser executada mais de uma vez.
--
-- Execução (a partir da raiz do projeto):
--   psql -h localhost -p 5432 -U postgres -d produtos_db -v ON_ERROR_STOP=1 -f migracoes/002_categorias.sql

BEGIN;

CREATE TABLE IF NOT EXISTS categorias (
    id           SERIAL       PRIMARY KEY,
    nome         VARCHAR(60)  NOT NULL,
    descricao    VARCHAR(255),
    data_criacao TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Nomes de categoria únicos, sem diferenciar maiúsculas de minúsculas.
CREATE UNIQUE INDEX IF NOT EXISTS uq_categorias_nome ON categorias (LOWER(nome));

INSERT INTO categorias (nome, descricao)
SELECT 'Sem categoria', 'Produtos ainda não classificados'
WHERE NOT EXISTS (SELECT 1 FROM categorias WHERE LOWER(nome) = 'sem categoria');

ALTER TABLE produtos ADD COLUMN IF NOT EXISTS categoria_id INTEGER;

UPDATE produtos
SET categoria_id = (SELECT id FROM categorias WHERE LOWER(nome) = 'sem categoria')
WHERE categoria_id IS NULL;

ALTER TABLE produtos ALTER COLUMN categoria_id SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_produtos_categoria') THEN
        -- RESTRICT: impede apagar uma categoria que ainda tenha produtos.
        ALTER TABLE produtos
            ADD CONSTRAINT fk_produtos_categoria
            FOREIGN KEY (categoria_id) REFERENCES categorias (id) ON DELETE RESTRICT;
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_produtos_categoria ON produtos (categoria_id);

COMMIT;
