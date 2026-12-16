import logging
import os

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

from app.routes import estoque, produtos
from app.services.produto_service import ProdutoNaoEncontrado

logger = logging.getLogger("api")

app = FastAPI(title="API de Produtos")

origens = [o.strip() for o in os.getenv(
    "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
).split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origens,
    allow_methods=["GET", "POST", "PUT", "PATCH"],
    allow_headers=["Content-Type"],
)

app.include_router(produtos.router)
app.include_router(estoque.router)


_ROTULOS = {"quantidade": "quantidade", "estoque_minimo": "estoque mínimo", "categoria_id": "categoria"}


def _mensagem(erro: dict) -> str:
    campo = ".".join(str(p) for p in erro["loc"] if p != "body")
    campo = _ROTULOS.get(campo, campo)
    tipo = erro["type"]
    if tipo == "greater_than_equal":
        return f"O campo '{campo}' não pode ser negativo."
    if tipo in ("int_parsing", "int_from_float", "int_type"):
        return f"O campo '{campo}' deve ser um número inteiro."
    if tipo == "missing":
        return f"O campo '{campo}' é obrigatório."
    if tipo == "json_invalid":
        return "O corpo da requisição não é um JSON válido."
    if tipo == "value_error":
        return erro["msg"].removeprefix("Value error, ")
    if tipo in ("string_too_long", "decimal_max_digits", "decimal_max_places", "decimal_whole_digits"):
        return f"Valor inválido para '{campo}': {erro['msg']}"
    return f"Valor inválido para '{campo}'."


@app.exception_handler(RequestValidationError)
async def erro_validacao(request: Request, exc: RequestValidationError):
    mensagens = [_mensagem(e) for e in exc.errors()]
    return JSONResponse(status_code=422, content={"detail": " ".join(mensagens), "erros": mensagens})


@app.exception_handler(ProdutoNaoEncontrado)
async def erro_nao_encontrado(request: Request, exc: ProdutoNaoEncontrado):
    return JSONResponse(status_code=404, content={"detail": str(exc)})


@app.exception_handler(SQLAlchemyError)
async def erro_banco(request: Request, exc: SQLAlchemyError):
    # O detalhe técnico vai para o log; o cliente recebe uma mensagem segura.
    logger.exception("Erro de banco de dados")
    return JSONResponse(
        status_code=500,
        content={"detail": "Erro ao acessar o banco de dados. Tente novamente em instantes."},
    )
