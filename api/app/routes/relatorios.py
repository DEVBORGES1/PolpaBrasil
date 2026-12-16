from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.relatorio import RelatorioResumo
from app.services import relatorio_service

router = APIRouter(prefix="/relatorios", tags=["relatórios"])


@router.get("/resumo", response_model=RelatorioResumo)
def resumo_relatorios(db: Session = Depends(get_db)):
    """Indicadores gerais e análises, calculados no banco de dados."""
    return relatorio_service.resumo(db)
