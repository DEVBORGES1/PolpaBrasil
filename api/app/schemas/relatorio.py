from pydantic import BaseModel

from app.schemas.estoque import ResumoEstoque
from app.schemas.produto import PrecoSaida, ProdutoOut


class IndicadoresGerais(BaseModel):
    total_produtos: int
    total_unidades: int
    valor_total_estoque: PrecoSaida  # SUM(preco * quantidade)
    produtos_ativos: int
    produtos_inativos: int
    estoque_baixo: int
    esgotados: int


class ProdutosPorCategoria(BaseModel):
    categoria_id: int
    categoria: str
    quantidade_produtos: int
    total_unidades: int
    valor_estoque: PrecoSaida


class RelatorioResumo(BaseModel):
    indicadores: IndicadoresGerais
    por_categoria: list[ProdutosPorCategoria]
    por_situacao: ResumoEstoque
    # Até 5 produtos, do maior para o menor valor em estoque (preço x quantidade).
    maiores_valores_em_estoque: list[ProdutoOut]
    # Até 5 produtos, da menor para a maior quantidade disponível.
    menores_quantidades: list[ProdutoOut]
