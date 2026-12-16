from datetime import datetime
from decimal import Decimal

from sqlalchemy import Boolean, CheckConstraint, DateTime, Integer, Numeric, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base


class Produto(Base):
    """Tabela 'produtos' (ver banco.sql)."""

    __tablename__ = "produtos"
    __table_args__ = (
        CheckConstraint("preco > 0", name="ck_produtos_preco_positivo"),
        CheckConstraint("quantidade >= 0", name="ck_produtos_quantidade_nao_negativa"),
        CheckConstraint("estoque_minimo >= 0", name="ck_produtos_estoque_minimo_nao_negativo"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    nome: Mapped[str] = mapped_column(String(100), nullable=False)
    preco: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    ativo: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, server_default="true")
    data_cadastro: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now()
    )
    quantidade: Mapped[int] = mapped_column(Integer, nullable=False, default=0, server_default="0")
    estoque_minimo: Mapped[int] = mapped_column(Integer, nullable=False, default=5, server_default="5")
