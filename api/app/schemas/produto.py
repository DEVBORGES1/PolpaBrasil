from datetime import datetime
from decimal import Decimal
from typing import Annotated

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    PlainSerializer,
    computed_field,
    field_validator,
)

from app.schemas.categoria import CategoriaResumo
from app.services.estoque import classificar

# Na saída JSON o preço vai como número (ex.: 19.9) em vez de texto.
PrecoSaida = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]


class ProdutoBase(BaseModel):
    nome: str = Field(max_length=100)
    preco: Decimal = Field(max_digits=10, decimal_places=2)
    ativo: bool = True

    @field_validator("nome")
    @classmethod
    def nome_obrigatorio(cls, valor: str) -> str:
        valor = valor.strip()
        if not valor:
            raise ValueError("O nome é obrigatório.")
        return valor

    @field_validator("preco")
    @classmethod
    def preco_maior_que_zero(cls, valor: Decimal) -> Decimal:
        if valor <= 0:
            raise ValueError("O preço deve ser maior que zero.")
        return valor


class ProdutoCreate(ProdutoBase):
    """Corpo do POST /produtos. Estoque padrão: quantidade 0, mínimo 5."""

    quantidade: int = Field(default=0, ge=0)
    estoque_minimo: int = Field(default=5, ge=0)
    # Omitida: o produto vai para a categoria padrão ("Sem categoria").
    categoria_id: int | None = None


class ProdutoUpdate(ProdutoBase):
    """Corpo do PUT /produtos/{id}.

    Campos de estoque e categoria omitidos (None) são preservados: editar nome
    ou preço nunca zera a quantidade nem troca a categoria.
    """

    quantidade: int | None = Field(default=None, ge=0)
    estoque_minimo: int | None = Field(default=None, ge=0)
    categoria_id: int | None = None


class EstoqueUpdate(BaseModel):
    """Corpo do PATCH /produtos/{id}/estoque (ajuste direto de quantidade e mínimo)."""

    quantidade: int = Field(ge=0)
    estoque_minimo: int = Field(ge=0)


class ProdutoOut(BaseModel):
    """Formato devolvido ao cliente."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    nome: str
    preco: PrecoSaida
    ativo: bool
    data_cadastro: datetime
    quantidade: int
    estoque_minimo: int
    categoria: CategoriaResumo

    @computed_field
    @property
    def situacao_estoque(self) -> str:
        return classificar(self.quantidade, self.estoque_minimo)

    @computed_field
    @property
    def valor_total_estoque(self) -> PrecoSaida:
        return self.preco * self.quantidade
