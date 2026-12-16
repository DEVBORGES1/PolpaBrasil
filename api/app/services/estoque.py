"""Regra de classificação do estoque (única fonte de verdade em Python).

- esgotado: quantidade = 0
- baixo:    quantidade > 0 e quantidade <= estoque_minimo
- normal:   quantidade > estoque_minimo

A mesma regra existe como expressão SQL em `situacao_sql`, usada nas consultas agregadas.
"""
from sqlalchemy import case

NORMAL = "normal"
BAIXO = "baixo"
ESGOTADO = "esgotado"
SITUACOES = (NORMAL, BAIXO, ESGOTADO)


def classificar(quantidade: int, estoque_minimo: int) -> str:
    if quantidade == 0:
        return ESGOTADO
    if quantidade <= estoque_minimo:
        return BAIXO
    return NORMAL


def situacao_sql(modelo):
    """Expressão SQL (CASE) equivalente a `classificar`, para filtrar e agregar no banco."""
    return case(
        (modelo.quantidade == 0, ESGOTADO),
        (modelo.quantidade <= modelo.estoque_minimo, BAIXO),
        else_=NORMAL,
    )
