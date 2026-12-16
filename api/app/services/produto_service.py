"""Regras de acesso a dados de produtos. As rotas chamam estas funções."""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Produto
from app.schemas import ProdutoCreate, ProdutoUpdate


class ProdutoNaoEncontrado(Exception):
    def __init__(self, produto_id: int):
        super().__init__(f"Produto com id {produto_id} não encontrado.")
        self.produto_id = produto_id


def _escapar_like(texto: str) -> str:
    # '%' e '_' são curingas do LIKE; escapados, a busca trata como texto comum.
    return texto.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def listar(db: Session, q: str | None = None) -> list[Produto]:
    consulta = select(Produto).order_by(Produto.id)
    if q and q.strip():
        # O valor vai como parâmetro (bind), nunca concatenado ao SQL.
        consulta = consulta.where(Produto.nome.ilike(f"%{_escapar_like(q.strip())}%", escape="\\"))
    return list(db.scalars(consulta))


def criar(db: Session, dados: ProdutoCreate) -> Produto:
    produto = Produto(**dados.model_dump())
    db.add(produto)
    db.commit()
    db.refresh(produto)
    return produto


def atualizar(db: Session, produto_id: int, dados: ProdutoUpdate) -> Produto:
    produto = db.get(Produto, produto_id)
    if produto is None:
        raise ProdutoNaoEncontrado(produto_id)
    # data_cadastro não faz parte do schema de entrada, então nunca é alterada.
    for campo, valor in dados.model_dump().items():
        setattr(produto, campo, valor)
    db.commit()
    db.refresh(produto)
    return produto
