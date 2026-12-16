from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.estoque import AlertasEstoque, ResumoEstoque
from app.services import alertas_service

router = APIRouter(prefix="/estoque", tags=["estoque"])


@router.get("/resumo", response_model=ResumoEstoque)
def resumo_estoque(db: Session = Depends(get_db)):
    """Contagem por situação. `atencao` = baixo + esgotado (contador da sidebar)."""
    return alertas_service.resumo(db)


@router.get("/alertas", response_model=AlertasEstoque)
def alertas_estoque(db: Session = Depends(get_db)):
    """Resumo e lista dos produtos com estoque baixo ou esgotado."""
    return alertas_service.alertas(db)
