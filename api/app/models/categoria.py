from datetime import datetime

from sqlalchemy import DateTime, Index, Integer, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base

NOME_CATEGORIA_PADRAO = "Sem categoria"


class Categoria(Base):
    """Tabela 'categorias' (ver migracoes/002_categorias.sql)."""

    __tablename__ = "categorias"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    nome: Mapped[str] = mapped_column(String(60), nullable=False)
    descricao: Mapped[str | None] = mapped_column(String(255), nullable=True)
    data_criacao: Mapped[datetime] = mapped_column(DateTime, nullable=False, server_default=func.now())


# Nome único sem diferenciar maiúsculas de minúsculas.
Index("uq_categorias_nome", func.lower(Categoria.nome), unique=True)
