def _criar(client, nome, quantidade, minimo=5, **extra):
    resp = client.post(
        "/produtos", json={"nome": nome, "preco": 10, "quantidade": quantidade, "estoque_minimo": minimo, **extra}
    )
    assert resp.status_code == 201
    return resp.json()


def test_resumo_vazio(client):
    resp = client.get("/estoque/resumo")
    assert resp.status_code == 200
    assert resp.json() == {"normal": 0, "baixo": 0, "esgotado": 0, "atencao": 0, "total": 0}


def test_resumo_conta_cada_situacao(client):
    _criar(client, "N1", 20)
    _criar(client, "N2", 6)  # 6 > 5: normal
    _criar(client, "B1", 5)  # igual ao mínimo: baixo
    _criar(client, "B2", 1)
    _criar(client, "E1", 0)
    resumo = client.get("/estoque/resumo").json()
    assert resumo == {"normal": 2, "baixo": 2, "esgotado": 1, "atencao": 3, "total": 5}


def test_minimo_individual_muda_a_situacao(client):
    _criar(client, "Mínimo alto", 10, minimo=10)  # baixo
    _criar(client, "Mínimo baixo", 10, minimo=2)  # normal
    resumo = client.get("/estoque/resumo").json()
    assert (resumo["baixo"], resumo["normal"]) == (1, 1)


def test_alertas_listam_so_baixo_e_esgotado_esgotados_primeiro(client):
    _criar(client, "Normal", 50)
    _criar(client, "Baixo B", 4)
    _criar(client, "Baixo A", 2)
    _criar(client, "Esgotado", 0)
    dados = client.get("/estoque/alertas").json()
    assert [p["nome"] for p in dados["produtos"]] == ["Esgotado", "Baixo A", "Baixo B"]
    assert [p["situacao_estoque"] for p in dados["produtos"]] == ["esgotado", "baixo", "baixo"]
    assert dados["resumo"]["atencao"] == 3
    assert dados["resumo"]["normal"] == 1


def test_alerta_traz_quantidade_e_minimo(client):
    _criar(client, "Item", 2, minimo=7)
    item = client.get("/estoque/alertas").json()["produtos"][0]
    assert (item["quantidade"], item["estoque_minimo"]) == (2, 7)


def test_produto_inativo_sem_estoque_continua_inativo_e_alerta(client):
    criado = _criar(client, "Inativo", 0, ativo=False)
    dados = client.get("/estoque/alertas").json()
    assert dados["resumo"]["esgotado"] == 1
    assert client.get(f"/produtos/{criado['id']}").json()["ativo"] is False


def test_alertas_acompanham_edicao_de_estoque(client):
    criado = _criar(client, "Item", 0)
    assert client.get("/estoque/resumo").json()["atencao"] == 1
    client.patch(f"/produtos/{criado['id']}/estoque", json={"quantidade": 100, "estoque_minimo": 5})
    resumo = client.get("/estoque/resumo").json()
    assert resumo["atencao"] == 0
    assert resumo["normal"] == 1
