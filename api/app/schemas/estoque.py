from pydantic import BaseModel, computed_field

from app.schemas.produto import ProdutoOut


class ResumoEstoque(BaseModel):
    """Contagem de produtos por situação de estoque."""

    normal: int
    baixo: int
    esgotado: int

    @computed_field
    @property
    def atencao(self) -> int:
        """Produtos que precisam de atenção: estoque baixo + esgotados."""
        return self.baixo + self.esgotado

    @computed_field
    @property
    def total(self) -> int:
        return self.normal + self.baixo + self.esgotado


class AlertasEstoque(BaseModel):
    resumo: ResumoEstoque
    # Somente produtos com estoque baixo ou esgotado; esgotados primeiro.
    produtos: list[ProdutoOut]
