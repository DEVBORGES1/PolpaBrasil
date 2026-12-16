def _criar(client, nome="Mouse", **extra):
    return client.post("/produtos", json={"nome": nome, "preco": 10, **extra}).json()


def test_excluir_remove_o_produto(client):
    produto = _criar(client)
    resp = client.delete(f"/produtos/{produto['id']}")
    assert resp.status_code == 204
    assert resp.content == b""
    assert client.get(f"/produtos/{produto['id']}").status_code == 404
    assert client.get("/produtos").json() == []


def test_excluir_inexistente_retorna_404(client):
    resp = client.delete("/produtos/9999")
    assert resp.status_code == 404
    assert "não encontrado" in resp.json()["detail"]


def test_excluir_duas_vezes_retorna_404_na_segunda(client):
    produto = _criar(client)
    assert client.delete(f"/produtos/{produto['id']}").status_code == 204
    assert client.delete(f"/produtos/{produto['id']}").status_code == 404


def test_excluir_com_id_invalido_retorna_422(client):
    assert client.delete("/produtos/abc").status_code == 422


def test_excluir_nao_afeta_outros_produtos(client):
    a = _criar(client, "A")
    b = _criar(client, "B")
    client.delete(f"/produtos/{a['id']}")
    restantes = client.get("/produtos").json()
    assert [p["id"] for p in restantes] == [b["id"]]


def test_excluir_nao_afeta_a_categoria(client):
    categoria = client.post("/categorias", json={"nome": "Periféricos"}).json()
    produto = _criar(client, categoria_id=categoria["id"])
    client.delete(f"/produtos/{produto['id']}")
    atual = client.get(f"/categorias/{categoria['id']}").json()
    assert atual["quantidade_produtos"] == 0


def test_excluir_atualiza_alertas_e_relatorios(client):
    produto = _criar(client, quantidade=0)
    assert client.get("/estoque/resumo").json()["esgotado"] == 1
    client.delete(f"/produtos/{produto['id']}")
    assert client.get("/estoque/resumo").json()["esgotado"] == 0
    indicadores = client.get("/relatorios/resumo").json()["indicadores"]
    assert indicadores["total_produtos"] == 0
    assert indicadores["valor_total_estoque"] == 0


def test_excluir_nao_altera_o_estoque_de_outros(client):
    a = _criar(client, "A", quantidade=7, estoque_minimo=3)
    b = _criar(client, "B")
    client.delete(f"/produtos/{b['id']}")
    mantido = client.get(f"/produtos/{a['id']}").json()
    assert (mantido["quantidade"], mantido["estoque_minimo"]) == (7, 3)
