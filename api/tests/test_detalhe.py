import pytest


def _criar_com_categoria(client, **extra):
    categoria = client.post("/categorias", json={"nome": "Periféricos"}).json()
    corpo = {"nome": "Mouse", "preco": 89.9, "categoria_id": categoria["id"], **extra}
    return categoria, client.post("/produtos", json=corpo).json()


def test_detalhe_traz_todos_os_campos(client):
    categoria, criado = _criar_com_categoria(client, quantidade=10, estoque_minimo=4, ativo=True)
    resp = client.get(f"/produtos/{criado['id']}")
    assert resp.status_code == 200
    dado = resp.json()
    assert dado["id"] == criado["id"]
    assert dado["nome"] == "Mouse"
    assert dado["preco"] == 89.9
    assert dado["categoria"] == {"id": categoria["id"], "nome": "Periféricos"}
    assert dado["ativo"] is True
    assert dado["quantidade"] == 10
    assert dado["estoque_minimo"] == 4
    assert dado["situacao_estoque"] == "normal"
    assert dado["data_cadastro"] == criado["data_cadastro"]
    assert dado["valor_total_estoque"] == pytest.approx(899.0)


def test_detalhe_de_produto_inativo(client):
    _, criado = _criar_com_categoria(client, ativo=False, quantidade=0)
    dado = client.get(f"/produtos/{criado['id']}").json()
    assert dado["ativo"] is False
    assert dado["situacao_estoque"] == "esgotado"
    assert dado["valor_total_estoque"] == 0


def test_detalhe_reflete_edicao(client):
    _, criado = _criar_com_categoria(client, quantidade=10)
    client.patch(f"/produtos/{criado['id']}/estoque", json={"quantidade": 2, "estoque_minimo": 4})
    dado = client.get(f"/produtos/{criado['id']}").json()
    assert dado["situacao_estoque"] == "baixo"
    assert dado["valor_total_estoque"] == pytest.approx(179.8)


def test_detalhe_inexistente_retorna_404(client):
    resp = client.get("/produtos/9999")
    assert resp.status_code == 404
    assert "não encontrado" in resp.json()["detail"]


def test_detalhe_com_id_invalido_retorna_422(client):
    assert client.get("/produtos/abc").status_code == 422
