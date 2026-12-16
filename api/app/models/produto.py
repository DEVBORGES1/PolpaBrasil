from datetime import datetime
from decimal import Decimal

from sqlalchemy import Boolean, CheckConstraint, DateTime, Integer, Numeric, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Produto(Base):
    """Tabela 'produtos' (ver banco.sql)."""

    __tablename__ = "produtos"
    __table_args__ = (CheckConstraint("preco > 0", name="ck_produtos_preco_positivo"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    nome: Mapped[str] = mapped_column(String(100), nullable=False)
    preco: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    ativo: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, server_default="true")
    data_cadastro: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now()
    )
