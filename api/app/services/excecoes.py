"""Exceções de regra de negócio. O main.py converte cada uma em resposta HTTP."""


class CategoriaNaoEncontrada(Exception):
    """404: a categoria pedida na URL não existe."""

    def __init__(self, categoria_id: int):
        super().__init__(f"Categoria com id {categoria_id} não encontrada.")


class CategoriaInvalida(Exception):
    """422: um produto referencia uma categoria que não existe."""

    def __init__(self, categoria_id: int):
        super().__init__(f"A categoria com id {categoria_id} não existe.")


class NomeCategoriaDuplicado(Exception):
    """409: já existe outra categoria com o mesmo nome."""

    def __init__(self, nome: str):
        super().__init__(f"Já existe uma categoria chamada “{nome}”.")
