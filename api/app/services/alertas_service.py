"""Consultas de alertas de estoque. A contagem é feita no PostgreSQL (GROUP BY)."""
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Produto
from app.schemas.estoque import AlertasEstoque, ResumoEstoque
from app.services import estoque


def resumo(db: Session) -> ResumoEstoque:
    situacao = estoque.situacao_sql(Produto)
    linhas = db.execute(select(situacao, func.count()).group_by(situacao)).all()
    contagem = {nome: total for nome, total in linhas}
    return ResumoEstoque(
        normal=contagem.get(estoque.NORMAL, 0),
        baixo=contagem.get(estoque.BAIXO, 0),
        esgotado=contagem.get(estoque.ESGOTADO, 0),
    )


def alertas(db: Session) -> AlertasEstoque:
    situacao = estoque.situacao_sql(Produto)
    consulta = (
        select(Produto)
        .where(situacao != estoque.NORMAL)
        # esgotados primeiro; depois os de menor quantidade
        .order_by(Produto.quantidade.asc(), Produto.nome.asc())
    )
    produtos = list(db.scalars(consulta))
    return AlertasEstoque(resumo=resumo(db), produtos=produtos)
