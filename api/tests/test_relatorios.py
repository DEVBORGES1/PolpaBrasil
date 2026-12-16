from decimal import Decimal

import pytest


def _produto(client, nome, preco, quantidade, minimo=5, ativo=True, categoria_id=None):
    corpo = {"nome": nome, "preco": preco, "quantidade": quantidade, "estoque_minimo": minimo, "ativo": ativo}
    if categoria_id:
        corpo["categoria_id"] = categoria_id
    resp = client.post("/produtos", json=corpo)
    assert resp.status_code == 201
    return resp.json()


def _categoria(client, nome):
    return client.post("/categorias", json={"nome": nome}).json()


def _relatorio(client):
    resp = client.get("/relatorios/resumo")
    assert resp.status_code == 200
    return resp.json()


def test_relatorio_vazio(client):
    dado = _relatorio(client)
    assert dado["indicadores"] == {
        "total_produtos": 0,
        "total_unidades": 0,
        "valor_total_estoque": 0,
        "produtos_ativos": 0,
        "produtos_inativos": 0,
        "estoque_baixo": 0,
        "esgotados": 0,
    }
    assert dado["maiores_valores_em_estoque"] == []
    assert dado["menores_quantidades"] == []
    assert dado["por_situacao"]["total"] == 0


def test_indicadores_gerais(client):
    _produto(client, "A", 10.00, 20)  # normal, 200,00
    _produto(client, "B", 19.99, 3)  # baixo, 59,97
    _produto(client, "C", 5.50, 0, ativo=False)  # esgotado, inativo
    ind = _relatorio(client)["indicadores"]
    assert ind["total_produtos"] == 3
    assert ind["total_unidades"] == 23
    assert ind["produtos_ativos"] == 2
    assert ind["produtos_inativos"] == 1
    assert ind["estoque_baixo"] == 1
    assert ind["esgotados"] == 1


def test_valor_total_do_estoque_e_soma_de_preco_vezes_quantidade(client):
    _produto(client, "A", 10.00, 20)
    _produto(client, "B", 19.99, 3)
    _produto(client, "C", 0.01, 7)
    esperado = Decimal("10.00") * 20 + Decimal("19.99") * 3 + Decimal("0.01") * 7
    assert _relatorio(client)["indicadores"]["valor_total_estoque"] == pytest.approx(float(esperado))
    assert float(esperado) == pytest.approx(260.04)


def test_valor_total_confere_com_a_soma_dos_produtos_da_listagem(client):
    for i in range(1, 8):
        _produto(client, f"P{i}", round(i * 3.33, 2), i * 2)
    produtos = client.get("/produtos").json()
    esperado = sum(Decimal(str(p["preco"])) * p["quantidade"] for p in produtos)
    assert _relatorio(client)["indicadores"]["valor_total_estoque"] == pytest.approx(float(esperado))


def test_distribuicao_por_categoria_inclui_categorias_vazias(client):
    a = _categoria(client, "A")
    b = _categoria(client, "B")
    _categoria(client, "Vazia")
    _produto(client, "p1", 10, 2, categoria_id=a["id"])
    _produto(client, "p2", 20, 3, categoria_id=a["id"])
    _produto(client, "p3", 5, 4, categoria_id=b["id"])
    por_categoria = {c["categoria"]: c for c in _relatorio(client)["por_categoria"]}
    assert por_categoria["A"]["quantidade_produtos"] == 2
    assert por_categoria["A"]["total_unidades"] == 5
    assert por_categoria["A"]["valor_estoque"] == pytest.approx(80.0)
    assert por_categoria["B"]["quantidade_produtos"] == 1
    assert por_categoria["Vazia"]["quantidade_produtos"] == 0
    assert por_categoria["Vazia"]["valor_estoque"] == 0


def test_distribuicao_por_categoria_ordenada_pela_quantidade(client):
    a = _categoria(client, "A")
    b = _categoria(client, "B")
    _produto(client, "p1", 1, 1, categoria_id=a["id"])
    _produto(client, "p2", 1, 1, categoria_id=b["id"])
    _produto(client, "p3", 1, 1, categoria_id=b["id"])
    nomes = [c["categoria"] for c in _relatorio(client)["por_categoria"]]
    assert nomes[:2] == ["B", "A"]


def test_soma_por_categoria_bate_com_o_total(client):
    a = _categoria(client, "A")
    _produto(client, "p1", 7.77, 3, categoria_id=a["id"])
    _produto(client, "p2", 2.50, 4)
    dado = _relatorio(client)
    assert sum(c["quantidade_produtos"] for c in dado["por_categoria"]) == dado["indicadores"]["total_produtos"]
    assert sum(c["valor_estoque"] for c in dado["por_categoria"]) == pytest.approx(
        dado["indicadores"]["valor_total_estoque"]
    )


def test_situacao_do_estoque(client):
    _produto(client, "N", 1, 50)
    _produto(client, "B1", 1, 5)
    _produto(client, "B2", 1, 1)
    _produto(client, "E", 1, 0)
    sit = _relatorio(client)["por_situacao"]
    assert (sit["normal"], sit["baixo"], sit["esgotado"], sit["total"]) == (1, 2, 1, 4)


def test_ranking_de_maior_valor_em_estoque(client):
    _produto(client, "Barato", 1, 10)  # 10
    _produto(client, "Caro", 100, 5)  # 500
    _produto(client, "Medio", 20, 10)  # 200
    _produto(client, "SemEstoque", 9999, 0)  # 0: fora do ranking
    ranking = _relatorio(client)["maiores_valores_em_estoque"]
    assert [p["nome"] for p in ranking] == ["Caro", "Medio", "Barato"]
    assert [p["valor_total_estoque"] for p in ranking] == [500, 200, 10]


def test_ranking_de_menor_quantidade(client):
    _produto(client, "Muitos", 1, 50)
    _produto(client, "Poucos", 1, 2)
    _produto(client, "Zero", 1, 0)
    ranking = _relatorio(client)["menores_quantidades"]
    assert [p["nome"] for p in ranking] == ["Zero", "Poucos", "Muitos"]


def test_rankings_limitados_a_cinco(client):
    for i in range(8):
        _produto(client, f"P{i}", 10 + i, 10 + i)
    dado = _relatorio(client)
    assert len(dado["maiores_valores_em_estoque"]) == 5
    assert len(dado["menores_quantidades"]) == 5
    assert dado["maiores_valores_em_estoque"][0]["nome"] == "P7"
    assert dado["menores_quantidades"][0]["nome"] == "P0"


def test_ranking_traz_categoria_e_situacao(client):
    a = _categoria(client, "A")
    _produto(client, "P", 10, 2, categoria_id=a["id"])
    item = _relatorio(client)["maiores_valores_em_estoque"][0]
    assert item["categoria"]["nome"] == "A"
    assert item["situacao_estoque"] == "baixo"


def test_relatorio_acompanha_alteracoes(client):
    produto = _produto(client, "P", 10, 5)
    antes = _relatorio(client)["indicadores"]["valor_total_estoque"]
    client.patch(f"/produtos/{produto['id']}/estoque", json={"quantidade": 8, "estoque_minimo": 5})
    depois = _relatorio(client)["indicadores"]["valor_total_estoque"]
    assert (antes, depois) == (50, 80)
