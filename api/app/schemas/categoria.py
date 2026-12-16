from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator


class CategoriaBase(BaseModel):
    nome: str = Field(max_length=60)
    descricao: str | None = Field(default=None, max_length=255)

    @field_validator("nome")
    @classmethod
    def nome_obrigatorio(cls, valor: str) -> str:
        valor = valor.strip()
        if not valor:
            raise ValueError("O nome da categoria é obrigatório.")
        return valor

    @field_validator("descricao")
    @classmethod
    def descricao_vazia_vira_nula(cls, valor: str | None) -> str | None:
        if valor is None:
            return None
        valor = valor.strip()
        return valor or None


class CategoriaCreate(CategoriaBase):
    """Corpo do POST /categorias."""


class CategoriaUpdate(CategoriaBase):
    """Corpo do PUT /categorias/{id}."""


class CategoriaResumo(BaseModel):
    """Categoria resumida, embutida em cada produto."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    nome: str


class CategoriaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    nome: str
    descricao: str | None
    data_criacao: datetime
    quantidade_produtos: int = 0
