from typing import Literal

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import EstoqueUpdate, ProdutoCreate, ProdutoOut, ProdutoUpdate
from app.services import produto_service

router = APIRouter(prefix="/produtos", tags=["produtos"])


@router.get("", response_model=list[ProdutoOut])
def listar_produtos(
    q: str | None = None,
    situacao: Literal["normal", "baixo", "esgotado"] | None = None,
    db: Session = Depends(get_db),
):
    """Lista produtos. `q` filtra por parte do nome; `situacao` filtra pela situação do estoque."""
    return produto_service.listar(db, q, situacao)


@router.get("/{produto_id}", response_model=ProdutoOut)
def obter_produto(produto_id: int, db: Session = Depends(get_db)):
    return produto_service.obter(db, produto_id)


@router.post("", response_model=ProdutoOut, status_code=status.HTTP_201_CREATED)
def criar_produto(dados: ProdutoCreate, db: Session = Depends(get_db)):
    return produto_service.criar(db, dados)


@router.put("/{produto_id}", response_model=ProdutoOut)
def atualizar_produto(produto_id: int, dados: ProdutoUpdate, db: Session = Depends(get_db)):
    return produto_service.atualizar(db, produto_id, dados)


@router.patch("/{produto_id}/estoque", response_model=ProdutoOut)
def ajustar_estoque(produto_id: int, dados: EstoqueUpdate, db: Session = Depends(get_db)):
    """Ajuste direto de quantidade e estoque mínimo (não registra movimentações)."""
    return produto_service.ajustar_estoque(db, produto_id, dados)
