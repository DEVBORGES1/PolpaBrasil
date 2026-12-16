"""Fixtures dos testes.

Por padrão usa SQLite em memória, isolado do PostgreSQL de desenvolvimento.
Para rodar a mesma suíte num PostgreSQL de teste (integração com o banco real),
defina TEST_DATABASE_URL apontando para um banco SEPARADO do de desenvolvimento, por exemplo:
    postgresql+psycopg://postgres:senha@localhost:5433/produtos_test
As tabelas desse banco são recriadas a cada teste.
"""
import os

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app import models  # noqa: F401  (registra as tabelas no metadata)


def _criar_engine():
    url = os.getenv("TEST_DATABASE_URL")
    if url:
        if url.rstrip("/").endswith("/produtos_db"):
            raise RuntimeError("TEST_DATABASE_URL não pode apontar para o banco de desenvolvimento.")
        return create_engine(url)
    return create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)


@pytest.fixture()
def client():
    engine = _criar_engine()
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    Sessao = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)

    def _get_db_teste():
        db = Sessao()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _get_db_teste
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
    Base.metadata.drop_all(engine)
    engine.dispose()
