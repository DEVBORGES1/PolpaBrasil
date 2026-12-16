import pytest

from app.services.estoque import classificar


def _criar(client, **extra):
    corpo = {"nome": "Produto", "preco": 10, **extra}
    return client.post("/produtos", json=corpo)


def test_cadastro_com_estoque(client):
    resp = _criar(client, quantidade=12, estoque_minimo=3)
    assert resp.status_code == 201
    dado = resp.json()
    assert dado["quantidade"] == 12
    assert dado["estoque_minimo"] == 3
    assert dado["situacao_estoque"] == "normal"


def test_padroes_de_estoque(client):
    dado = _criar(client).json()
    assert dado["quantidade"] == 0
    assert dado["estoque_minimo"] == 5
    assert dado["situacao_estoque"] == "esgotado"


def test_estoque_zerado_e_permitido(client):
    assert _criar(client, quantidade=0).status_code == 201


def test_quantidade_negativa_e_rejeitada(client):
    resp = _criar(client, quantidade=-1)
    assert resp.status_code == 422
    assert "quantidade" in resp.json()["detail"]


def test_estoque_minimo_negativo_e_rejeitado(client):
    resp = _criar(client, estoque_minimo=-1)
    assert resp.status_code == 422
    assert "estoque mínimo" in resp.json()["detail"]


def test_quantidade_decimal_e_rejeitada(client):
    assert _criar(client, quantidade=1.5).status_code == 422


@pytest.mark.parametrize(
    "quantidade, minimo, esperado",
    [(0, 5, "esgotado"), (0, 0, "esgotado"), (1, 5, "baixo"), (5, 5, "baixo"), (6, 5, "normal"), (1, 0, "normal")],
)
def test_classificacao(quantidade, minimo, esperado):
    assert classificar(quantidade, minimo) == esperado


def test_edicao_preserva_estoque_quando_omitido(client):
    original = _criar(client, quantidade=8, estoque_minimo=2).json()
    resp = client.put(f"/produtos/{original['id']}", json={"nome": "Renomeado", "preco": 20, "ativo": True})
    assert resp.status_code == 200
    editado = resp.json()
    assert editado["nome"] == "Renomeado"
    assert editado["quantidade"] == 8
    assert editado["estoque_minimo"] == 2
    assert editado["data_cadastro"] == original["data_cadastro"]


def test_edicao_altera_estoque_quando_informado(client):
    original = _criar(client, quantidade=8).json()
    resp = client.put(
        f"/produtos/{original['id']}",
        json={"nome": "Produto", "preco": 10, "ativo": True, "quantidade": 0, "estoque_minimo": 1},
    )
    assert resp.json()["quantidade"] == 0
    assert resp.json()["estoque_minimo"] == 1


def test_edicao_rejeita_quantidade_negativa(client):
    original = _criar(client, quantidade=8).json()
    resp = client.put(
        f"/produtos/{original['id']}", json={"nome": "Produto", "preco": 10, "ativo": True, "quantidade": -3}
    )
    assert resp.status_code == 422


def test_valor_total_em_estoque(client):
    dado = _criar(client, preco=19.9, quantidade=3).json()
    assert dado["valor_total_estoque"] == pytest.approx(59.7)


def test_estoque_zerado_nao_desativa_produto(client):
    original = _criar(client, quantidade=5, ativo=True).json()
    resp = client.patch(f"/produtos/{original['id']}/estoque", json={"quantidade": 0, "estoque_minimo": 5})
    assert resp.json()["situacao_estoque"] == "esgotado"
    assert resp.json()["ativo"] is True


def test_ajuste_de_estoque(client):
    original = _criar(client, quantidade=5).json()
    resp = client.patch(f"/produtos/{original['id']}/estoque", json={"quantidade": 2, "estoque_minimo": 4})
    assert resp.status_code == 200
    assert (resp.json()["quantidade"], resp.json()["estoque_minimo"]) == (2, 4)
    assert resp.json()["data_cadastro"] == original["data_cadastro"]


def test_ajuste_de_estoque_invalido_e_inexistente(client):
    original = _criar(client).json()
    assert client.patch(f"/produtos/{original['id']}/estoque", json={"quantidade": -1, "estoque_minimo": 5}).status_code == 422
    assert client.patch("/produtos/9999/estoque", json={"quantidade": 1, "estoque_minimo": 1}).status_code == 404


def test_filtro_por_situacao(client):
    _criar(client, nome="Normal", quantidade=20)
    _criar(client, nome="Baixo", quantidade=2)
    _criar(client, nome="Esgotado", quantidade=0)
    for situacao, nome in (("normal", "Normal"), ("baixo", "Baixo"), ("esgotado", "Esgotado")):
        resp = client.get("/produtos", params={"situacao": situacao})
        assert [p["nome"] for p in resp.json()] == [nome]
    assert client.get("/produtos", params={"situacao": "invalida"}).status_code == 422


def test_filtro_sql_concorda_com_regra_python(client):
    casos = [(0, 5), (1, 5), (5, 5), (6, 5), (0, 0), (1, 0)]
    for i, (qtd, minimo) in enumerate(casos):
        _criar(client, nome=f"P{i}", quantidade=qtd, estoque_minimo=minimo)
    for situacao in ("normal", "baixo", "esgotado"):
        do_banco = {p["id"] for p in client.get("/produtos", params={"situacao": situacao}).json()}
        da_regra = {
            p["id"] for p in client.get("/produtos").json()
            if classificar(p["quantidade"], p["estoque_minimo"]) == situacao
        }
        assert do_banco == da_regra


def test_detalhe_do_produto(client):
    criado = _criar(client, nome="Detalhe", quantidade=4).json()
    resp = client.get(f"/produtos/{criado['id']}")
    assert resp.status_code == 200
    assert resp.json()["nome"] == "Detalhe"
    assert resp.json()["situacao_estoque"] == "baixo"
    assert client.get("/produtos/9999").status_code == 404
