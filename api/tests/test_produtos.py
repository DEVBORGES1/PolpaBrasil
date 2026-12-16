def _criar(client, **extra):
    corpo = {"nome": "Teclado", "preco": 99.9, "ativo": True, **extra}
    return client.post("/produtos", json=corpo)


def test_cadastro_valido(client):
    resp = _criar(client)
    assert resp.status_code == 201
    dado = resp.json()
    assert dado["id"] >= 1
    assert dado["nome"] == "Teclado"
    assert dado["preco"] == 99.9
    assert dado["ativo"] is True
    assert dado["data_cadastro"]


def test_ativo_padrao_verdadeiro(client):
    resp = client.post("/produtos", json={"nome": "Mouse", "preco": 10})
    assert resp.status_code == 201
    assert resp.json()["ativo"] is True


def test_preco_zero_e_rejeitado(client):
    resp = _criar(client, preco=0)
    assert resp.status_code == 422
    assert "maior que zero" in resp.json()["detail"]


def test_preco_negativo_e_rejeitado(client):
    assert _criar(client, preco=-5).status_code == 422


def test_nome_vazio_e_rejeitado(client):
    resp = _criar(client, nome="   ")
    assert resp.status_code == 422
    assert "nome" in resp.json()["detail"].lower()


def test_nome_ausente_e_rejeitado(client):
    resp = client.post("/produtos", json={"preco": 10})
    assert resp.status_code == 422
    assert "nome" in resp.json()["detail"]


def test_editar_produto_inexistente_retorna_404(client):
    resp = client.put("/produtos/9999", json={"nome": "X", "preco": 1, "ativo": True})
    assert resp.status_code == 404
    assert "não encontrado" in resp.json()["detail"]


def test_editar_nao_altera_data_cadastro(client):
    original = _criar(client).json()
    resp = client.put(
        f"/produtos/{original['id']}", json={"nome": "Teclado Mecânico", "preco": 150, "ativo": False}
    )
    assert resp.status_code == 200
    editado = resp.json()
    assert editado["nome"] == "Teclado Mecânico"
    assert editado["preco"] == 150
    assert editado["ativo"] is False
    assert editado["data_cadastro"] == original["data_cadastro"]


def test_busca_parcial_por_nome(client):
    _criar(client, nome="Teclado Gamer")
    _criar(client, nome="Mouse")
    resp = client.get("/produtos", params={"q": "tecla"})
    assert [p["nome"] for p in resp.json()] == ["Teclado Gamer"]
    assert len(client.get("/produtos").json()) == 2


def test_busca_trata_percentual_como_texto(client):
    _criar(client, nome="Teclado")
    assert client.get("/produtos", params={"q": "%"}).json() == []
