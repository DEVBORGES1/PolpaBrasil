from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import ProdutoCreate, ProdutoOut, ProdutoUpdate
from app.services import produto_service

router = APIRouter(prefix="/produtos", tags=["produtos"])


@router.get("", response_model=list[ProdutoOut])
def listar_produtos(q: str | None = None, db: Session = Depends(get_db)):
    """Lista produtos. `q` filtra por parte do nome (sem diferenciar maiúsculas)."""
    return produto_service.listar(db, q)


@router.post("", response_model=ProdutoOut, status_code=status.HTTP_201_CREATED)
def criar_produto(dados: ProdutoCreate, db: Session = Depends(get_db)):
    return produto_service.criar(db, dados)


@router.put("/{produto_id}", response_model=ProdutoOut)
def atualizar_produto(produto_id: int, dados: ProdutoUpdate, db: Session = Depends(get_db)):
    return produto_service.atualizar(db, produto_id, dados)
