def _categoria(client, nome="Eletrônicos", descricao=None):
    corpo = {"nome": nome}
    if descricao is not None:
        corpo["descricao"] = descricao
    return client.post("/categorias", json=corpo)


def _produto(client, nome="Produto", **extra):
    return client.post("/produtos", json={"nome": nome, "preco": 10, **extra})


def test_cadastro_de_categoria(client):
    resp = _categoria(client, "Eletrônicos", "Aparelhos e acessórios")
    assert resp.status_code == 201
    dado = resp.json()
    assert dado["nome"] == "Eletrônicos"
    assert dado["descricao"] == "Aparelhos e acessórios"
    assert dado["data_criacao"]
    assert dado["quantidade_produtos"] == 0


def test_descricao_e_opcional(client):
    assert _categoria(client).json()["descricao"] is None
    assert _categoria(client, "Outra", "   ").json()["descricao"] is None


def test_nome_vazio_e_rejeitado(client):
    resp = _categoria(client, "   ")
    assert resp.status_code == 422
    assert "nome" in resp.json()["detail"].lower()


def test_nome_ausente_e_rejeitado(client):
    assert client.post("/categorias", json={"descricao": "x"}).status_code == 422


def test_nome_duplicado_e_rejeitado_sem_diferenciar_maiusculas(client):
    _categoria(client, "Livros")
    resp = _categoria(client, "  livros ")
    assert resp.status_code == 409
    assert "Já existe" in resp.json()["detail"]
    assert len(client.get("/categorias").json()) == 1


def test_edicao_de_categoria(client):
    criada = _categoria(client, "Casa").json()
    resp = client.put(f"/categorias/{criada['id']}", json={"nome": "Casa e jardim", "descricao": "Itens domésticos"})
    assert resp.status_code == 200
    assert resp.json()["nome"] == "Casa e jardim"
    assert resp.json()["descricao"] == "Itens domésticos"
    assert resp.json()["data_criacao"] == criada["data_criacao"]


def test_edicao_mantendo_o_proprio_nome_e_permitida(client):
    criada = _categoria(client, "Casa").json()
    resp = client.put(f"/categorias/{criada['id']}", json={"nome": "casa", "descricao": "novo"})
    assert resp.status_code == 200


def test_edicao_para_nome_de_outra_categoria_e_rejeitada(client):
    _categoria(client, "A")
    b = _categoria(client, "B").json()
    assert client.put(f"/categorias/{b['id']}", json={"nome": "a"}).status_code == 409


def test_edicao_de_categoria_inexistente(client):
    resp = client.put("/categorias/9999", json={"nome": "X"})
    assert resp.status_code == 404
    assert "não encontrada" in resp.json()["detail"]


def test_detalhe_de_categoria(client):
    criada = _categoria(client).json()
    assert client.get(f"/categorias/{criada['id']}").json()["nome"] == "Eletrônicos"
    assert client.get("/categorias/9999").status_code == 404


def test_nao_ha_exclusao_de_categoria(client):
    criada = _categoria(client).json()
    assert client.delete(f"/categorias/{criada['id']}").status_code == 405


def test_produto_sem_categoria_vai_para_a_padrao(client):
    produto = _produto(client).json()
    assert produto["categoria"]["nome"] == "Sem categoria"
    categorias = client.get("/categorias").json()
    assert [c["nome"] for c in categorias] == ["Sem categoria"]
    assert categorias[0]["quantidade_produtos"] == 1


def test_associacao_produto_categoria(client):
    cat = _categoria(client).json()
    produto = _produto(client, categoria_id=cat["id"]).json()
    assert produto["categoria"] == {"id": cat["id"], "nome": "Eletrônicos"}
    assert client.get(f"/produtos/{produto['id']}").json()["categoria"]["id"] == cat["id"]


def test_produto_com_categoria_inexistente_e_rejeitado(client):
    resp = _produto(client, categoria_id=9999)
    assert resp.status_code == 422
    assert "não existe" in resp.json()["detail"]
    assert client.get("/produtos").json() == []


def test_quantidade_de_produtos_por_categoria(client):
    a = _categoria(client, "A").json()
    b = _categoria(client, "B").json()
    _categoria(client, "C")
    _produto(client, "p1", categoria_id=a["id"])
    _produto(client, "p2", categoria_id=a["id"])
    _produto(client, "p3", categoria_id=b["id"])
    contagem = {c["nome"]: c["quantidade_produtos"] for c in client.get("/categorias").json()}
    assert contagem == {"A": 2, "B": 1, "C": 0}


def test_listagem_de_categorias_em_ordem_alfabetica(client):
    for nome in ("banana", "Abacaxi", "Cereja"):
        _categoria(client, nome)
    assert [c["nome"] for c in client.get("/categorias").json()] == ["Abacaxi", "banana", "Cereja"]


def test_filtro_de_produtos_por_categoria(client):
    a = _categoria(client, "A").json()
    b = _categoria(client, "B").json()
    _produto(client, "p1", categoria_id=a["id"])
    _produto(client, "p2", categoria_id=b["id"])
    resp = client.get("/produtos", params={"categoria_id": a["id"]})
    assert [p["nome"] for p in resp.json()] == ["p1"]
    assert client.get("/produtos", params={"categoria_id": 9999}).json() == []


def test_filtro_combina_categoria_busca_e_situacao(client):
    a = _categoria(client, "A").json()
    _produto(client, "Teclado", categoria_id=a["id"], quantidade=1)
    _produto(client, "Teclado extra", categoria_id=a["id"], quantidade=50)
    _produto(client, "Teclado fora", quantidade=1)
    resp = client.get("/produtos", params={"categoria_id": a["id"], "q": "tecl", "situacao": "baixo"})
    assert [p["nome"] for p in resp.json()] == ["Teclado"]


def test_edicao_do_produto_troca_a_categoria(client):
    a = _categoria(client, "A").json()
    b = _categoria(client, "B").json()
    produto = _produto(client, categoria_id=a["id"]).json()
    resp = client.put(
        f"/produtos/{produto['id']}",
        json={"nome": "Produto", "preco": 10, "ativo": True, "categoria_id": b["id"]},
    )
    assert resp.json()["categoria"]["id"] == b["id"]
    assert resp.json()["data_cadastro"] == produto["data_cadastro"]


def test_edicao_sem_categoria_preserva_a_atual(client):
    a = _categoria(client, "A").json()
    produto = _produto(client, categoria_id=a["id"]).json()
    resp = client.put(f"/produtos/{produto['id']}", json={"nome": "Novo nome", "preco": 10, "ativo": True})
    assert resp.json()["categoria"]["id"] == a["id"]


def test_edicao_com_categoria_inexistente_e_rejeitada(client):
    produto = _produto(client).json()
    resp = client.put(
        f"/produtos/{produto['id']}", json={"nome": "X", "preco": 10, "ativo": True, "categoria_id": 9999}
    )
    assert resp.status_code == 422
