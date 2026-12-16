"""Configuração do banco: lê o .env, cria o engine e a sessão do SQLAlchemy."""
import os
from pathlib import Path

from dotenv import load_dotenv
from sqlalchemy import URL, create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

# Carrega api/.env (um nível acima desta pasta "app").
load_dotenv(Path(__file__).resolve().parent.parent / ".env")


def _variavel(nome: str) -> str:
    valor = os.getenv(nome)
    if not valor:
        raise RuntimeError(
            f"Variável de ambiente '{nome}' não definida. Copie api/.env.example para api/.env e preencha."
        )
    return valor


def montar_url() -> URL:
    # URL.create escapa caracteres especiais da senha; nada fica fixo no código.
    return URL.create(
        "postgresql+psycopg",
        username=_variavel("DB_USER"),
        password=_variavel("DB_PASSWORD"),
        host=_variavel("DB_HOST"),
        port=int(_variavel("DB_PORT")),
        database=_variavel("DB_NAME"),
    )


class Base(DeclarativeBase):
    pass


# O engine é criado sob demanda, para que os testes não exijam um .env.
_engine = None
_SessionLocal = None


def get_engine():
    global _engine, _SessionLocal
    if _engine is None:
        _engine = create_engine(montar_url(), pool_pre_ping=True)
        _SessionLocal = sessionmaker(bind=_engine, autoflush=False, expire_on_commit=False)
    return _engine


def get_db():
    """Dependência do FastAPI: uma sessão por requisição, sempre fechada no final."""
    get_engine()
    db = _SessionLocal()
    try:
        yield db
    finally:
        db.close()
