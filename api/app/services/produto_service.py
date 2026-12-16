"""Regras de acesso a dados de produtos. As rotas chamam estas funções."""
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Produto
from app.schemas import EstoqueUpdate, ProdutoCreate, ProdutoUpdate
from app.services import categoria_service, estoque


class ProdutoNaoEncontrado(Exception):
    def __init__(self, produto_id: int):
        super().__init__(f"Produto com id {produto_id} não encontrado.")
        self.produto_id = produto_id


def _escapar_like(texto: str) -> str:
    # '%' e '_' são curingas do LIKE; escapados, a busca trata como texto comum.
    return texto.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def listar(
    db: Session, q: str | None = None, situacao: str | None = None, categoria_id: int | None = None
) -> list[Produto]:
    consulta = select(Produto).order_by(Produto.id)
    if categoria_id is not None:
        consulta = consulta.where(Produto.categoria_id == categoria_id)
    if q and q.strip():
        # O valor vai como parâmetro (bind), nunca concatenado ao SQL.
        consulta = consulta.where(Produto.nome.ilike(f"%{_escapar_like(q.strip())}%", escape="\\"))
    if situacao:
        consulta = consulta.where(estoque.situacao_sql(Produto) == situacao)
    return list(db.scalars(consulta))


def obter(db: Session, produto_id: int) -> Produto:
    produto = db.get(Produto, produto_id)
    if produto is None:
        raise ProdutoNaoEncontrado(produto_id)
    return produto


def criar(db: Session, dados: ProdutoCreate) -> Produto:
    valores = dados.model_dump()
    if valores["categoria_id"] is None:
        valores["categoria_id"] = categoria_service.id_da_categoria_padrao(db)
    else:
        categoria_service.exigir_existente(db, valores["categoria_id"])
    produto = Produto(**valores)
    db.add(produto)
    db.commit()
    db.refresh(produto)
    return produto


def atualizar(db: Session, produto_id: int, dados: ProdutoUpdate) -> Produto:
    produto = obter(db, produto_id)
    if dados.categoria_id is not None:
        categoria_service.exigir_existente(db, dados.categoria_id)
    # data_cadastro não faz parte do schema de entrada, então nunca é alterada.
    # Campos de estoque e categoria omitidos (None) mantêm o valor atual.
    for campo, valor in dados.model_dump().items():
        if valor is None:
            continue
        setattr(produto, campo, valor)
    db.commit()
    db.refresh(produto)
    return produto


def excluir(db: Session, produto_id: int) -> None:
    """Exclusão definitiva (hard delete): o registro some do banco e não há como desfazer."""
    produto = obter(db, produto_id)
    db.delete(produto)
    db.commit()


def ajustar_estoque(db: Session, produto_id: int, dados: EstoqueUpdate) -> Produto:
    produto = obter(db, produto_id)
    produto.quantidade = dados.quantidade
    produto.estoque_minimo = dados.estoque_minimo
    db.commit()
    db.refresh(produto)
    return produto
