"""Regras e acesso a dados de categorias."""
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Categoria, Produto
from app.models.categoria import NOME_CATEGORIA_PADRAO
from app.schemas import CategoriaCreate, CategoriaOut, CategoriaUpdate
from app.services.excecoes import CategoriaInvalida, CategoriaNaoEncontrada, NomeCategoriaDuplicado


def _para_saida(categoria: Categoria, quantidade: int) -> CategoriaOut:
    saida = CategoriaOut.model_validate(categoria)
    saida.quantidade_produtos = quantidade
    return saida


def _consulta_com_contagem():
    # A contagem de produtos é feita no banco (LEFT JOIN + GROUP BY).
    return (
        select(Categoria, func.count(Produto.id))
        .outerjoin(Produto, Produto.categoria_id == Categoria.id)
        .group_by(Categoria.id)
    )


def _nome_ja_existe(db: Session, nome: str, ignorar_id: int | None = None) -> bool:
    consulta = select(Categoria.id).where(func.lower(Categoria.nome) == nome.lower())
    if ignorar_id is not None:
        consulta = consulta.where(Categoria.id != ignorar_id)
    return db.scalar(consulta) is not None


def listar(db: Session) -> list[CategoriaOut]:
    linhas = db.execute(_consulta_com_contagem().order_by(func.lower(Categoria.nome))).all()
    return [_para_saida(c, n) for c, n in linhas]


def obter(db: Session, categoria_id: int) -> CategoriaOut:
    linha = db.execute(_consulta_com_contagem().where(Categoria.id == categoria_id)).first()
    if linha is None:
        raise CategoriaNaoEncontrada(categoria_id)
    return _para_saida(*linha)


def criar(db: Session, dados: CategoriaCreate) -> CategoriaOut:
    if _nome_ja_existe(db, dados.nome):
        raise NomeCategoriaDuplicado(dados.nome)
    categoria = Categoria(nome=dados.nome, descricao=dados.descricao)
    db.add(categoria)
    try:
        db.commit()
    except IntegrityError:  # duas requisições simultâneas: o índice único do banco decide
        db.rollback()
        raise NomeCategoriaDuplicado(dados.nome)
    db.refresh(categoria)
    return _para_saida(categoria, 0)


def atualizar(db: Session, categoria_id: int, dados: CategoriaUpdate) -> CategoriaOut:
    categoria = db.get(Categoria, categoria_id)
    if categoria is None:
        raise CategoriaNaoEncontrada(categoria_id)
    if _nome_ja_existe(db, dados.nome, ignorar_id=categoria_id):
        raise NomeCategoriaDuplicado(dados.nome)
    categoria.nome = dados.nome
    categoria.descricao = dados.descricao
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise NomeCategoriaDuplicado(dados.nome)
    return obter(db, categoria_id)


def exigir_existente(db: Session, categoria_id: int) -> int:
    """Valida o id de categoria recebido num produto."""
    if db.get(Categoria, categoria_id) is None:
        raise CategoriaInvalida(categoria_id)
    return categoria_id


def id_da_categoria_padrao(db: Session) -> int:
    """Id de "Sem categoria"; cria a categoria se ainda não existir."""
    existente = db.scalar(select(Categoria.id).where(func.lower(Categoria.nome) == NOME_CATEGORIA_PADRAO.lower()))
    if existente is not None:
        return existente
    categoria = Categoria(nome=NOME_CATEGORIA_PADRAO, descricao="Produtos ainda não classificados")
    db.add(categoria)
    db.commit()
    return categoria.id
