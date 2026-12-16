"""Relatórios: todos os números são calculados no banco (SUM, COUNT, GROUP BY)."""
from decimal import Decimal

from sqlalchemy import case, func, select
from sqlalchemy.orm import Session

from app.models import Categoria, Produto
from app.schemas.relatorio import IndicadoresGerais, ProdutosPorCategoria, RelatorioResumo
from app.services import alertas_service, estoque

LIMITE_RANKING = 5


def _decimal(valor) -> Decimal:
    return Decimal(str(valor or 0))


def _contar_se(condicao):
    return func.coalesce(func.sum(case((condicao, 1), else_=0)), 0)


def _indicadores(db: Session) -> IndicadoresGerais:
    situacao = estoque.situacao_sql(Produto)
    linha = db.execute(
        select(
            func.count(Produto.id),
            func.coalesce(func.sum(Produto.quantidade), 0),
            func.coalesce(func.sum(Produto.preco * Produto.quantidade), 0),
            _contar_se(Produto.ativo.is_(True)),
            _contar_se(Produto.ativo.is_(False)),
            _contar_se(situacao == estoque.BAIXO),
            _contar_se(situacao == estoque.ESGOTADO),
        )
    ).one()
    return IndicadoresGerais(
        total_produtos=int(linha[0]),
        total_unidades=int(linha[1]),
        valor_total_estoque=_decimal(linha[2]),
        produtos_ativos=int(linha[3]),
        produtos_inativos=int(linha[4]),
        estoque_baixo=int(linha[5]),
        esgotados=int(linha[6]),
    )


def _por_categoria(db: Session) -> list[ProdutosPorCategoria]:
    linhas = db.execute(
        select(
            Categoria.id,
            Categoria.nome,
            func.count(Produto.id),
            func.coalesce(func.sum(Produto.quantidade), 0),
            func.coalesce(func.sum(Produto.preco * Produto.quantidade), 0),
        )
        .outerjoin(Produto, Produto.categoria_id == Categoria.id)
        .group_by(Categoria.id, Categoria.nome)
        .order_by(func.count(Produto.id).desc(), func.lower(Categoria.nome))
    ).all()
    return [
        ProdutosPorCategoria(
            categoria_id=i,
            categoria=nome,
            quantidade_produtos=int(qtd_produtos),
            total_unidades=int(unidades),
            valor_estoque=_decimal(valor),
        )
        for i, nome, qtd_produtos, unidades, valor in linhas
    ]


def resumo(db: Session) -> RelatorioResumo:
    valor_estoque = Produto.preco * Produto.quantidade
    maiores = db.scalars(
        select(Produto)
        .where(Produto.quantidade > 0)
        .order_by(valor_estoque.desc(), Produto.nome.asc())
        .limit(LIMITE_RANKING)
    )
    menores = db.scalars(
        select(Produto).order_by(Produto.quantidade.asc(), Produto.nome.asc()).limit(LIMITE_RANKING)
    )
    return RelatorioResumo(
        indicadores=_indicadores(db),
        por_categoria=_por_categoria(db),
        por_situacao=alertas_service.resumo(db),
        maiores_valores_em_estoque=list(maiores),
        menores_quantidades=list(menores),
    )
