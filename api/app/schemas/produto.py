from datetime import datetime
from decimal import Decimal
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, PlainSerializer, field_validator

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
    """Corpo do POST /produtos."""


class ProdutoUpdate(ProdutoBase):
    """Corpo do PUT /produtos/{id} (substitui os campos editáveis)."""


class ProdutoOut(BaseModel):
    """Formato devolvido ao cliente."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    nome: str
    preco: PrecoSaida
    ativo: bool
    data_cadastro: datetime
