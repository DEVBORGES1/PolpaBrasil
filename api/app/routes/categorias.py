from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import CategoriaCreate, CategoriaOut, CategoriaUpdate
from app.services import categoria_service

# Sem DELETE de propósito: só cadastro, listagem e edição.
router = APIRouter(prefix="/categorias", tags=["categorias"])


@router.get("", response_model=list[CategoriaOut])
def listar_categorias(db: Session = Depends(get_db)):
    """Lista categorias com a quantidade de produtos associados."""
    return categoria_service.listar(db)


@router.get("/{categoria_id}", response_model=CategoriaOut)
def obter_categoria(categoria_id: int, db: Session = Depends(get_db)):
    return categoria_service.obter(db, categoria_id)


@router.post("", response_model=CategoriaOut, status_code=status.HTTP_201_CREATED)
def criar_categoria(dados: CategoriaCreate, db: Session = Depends(get_db)):
    return categoria_service.criar(db, dados)


@router.put("/{categoria_id}", response_model=CategoriaOut)
def atualizar_categoria(categoria_id: int, dados: CategoriaUpdate, db: Session = Depends(get_db)):
    return categoria_service.atualizar(db, categoria_id, dados)
