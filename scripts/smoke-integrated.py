#!/usr/bin/env python3
"""Fluxo HTTP integrado com dados fictícios. Não imprime tokens ou senhas."""
import datetime as dt
import http.cookiejar
import json
import os
import secrets
import urllib.error
import urllib.request
import uuid

BASE = os.environ.get("SMOKE_URL", "http://localhost:8081").rstrip("/")

class Client:
    def __init__(self):
        self.http = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def call(self, path, method="GET", body=None, expected=200):
        headers = {}
        if method != "GET":
            csrf = self.call("/auth/csrf")
            headers[csrf["headerName"]] = csrf["token"]
        if body is not None:
            headers["Content-Type"] = "application/json"
        request = urllib.request.Request(BASE+"/api"+path, method=method, headers=headers,
                                         data=None if body is None else json.dumps(body).encode())
        try:
            response = self.http.open(request)
        except urllib.error.HTTPError as error:
            response = error
        raw = response.read()
        assert response.status == expected, (method,path,response.status,raw.decode()[:200])
        return json.loads(raw) if raw else None

def run():
    admin = Client()
    admin.call("/auth/admin/login","POST",{"email":os.environ.get("SMOKE_ADMIN_EMAIL","admin@imperiofitness.local"),
                                          "senha":os.environ["SMOKE_ADMIN_PASSWORD"]})
    plans=admin.call("/admin/planos")["items"]
    plan=next(p for p in plans if p["ativo"] and p["publico"] and p["precoAtual"]>0)
    student,other=Client(),Client()
    stamp=uuid.uuid4().hex[:10]
    password=secrets.token_urlsafe(24)
    config=student.call("/public/config")
    for client,suffix in [(student,"a"),(other,"b")]:
        email=f"teste-{stamp}-{suffix}@example.test"
        client.call("/auth/register","POST",{"nome":"Aluno Teste Integrado","email":email,"celular":"+5591999990000",
                    "dataNascimento":"2000-01-01","planoId":plan["id"],"senha":password,"confirmacaoSenha":password,
                    "aceite":True,"versaoTermos":config["versaoTermos"]},202)
        client.call("/auth/login","POST",{"email":email,"senha":password})
    profile=student.call("/me")
    student.call("/admin/alunos",expected=403)
    admin.call("/me",expected=403)
    student.call("/me","PATCH",{"nome":"Aluno Integração Persistido","celular":profile["celular"],"objetivo":"Condicionamento",
                              "metaMensal":12,"revisao":profile["revisao"]})
    assert student.call("/me")["nome"]=="Aluno Integração Persistido"
    enrollment=student.call("/me/matriculas")["items"][0]
    today=dt.date.today().isoformat()
    result=admin.call("/admin/matriculas/"+enrollment["id"]+"/decisao","POST",
                      {"aprovar":True,"motivo":"Teste fictício","inicioEm":today,"diaVencimento":28})
    charge=admin.call("/admin/cobrancas?alunoId="+profile["id"])["items"][0]
    payment={"cobrancaId":charge["id"],"valor":charge["valor"],"forma":"PIX","referenciaExterna":"smoke-"+stamp}
    first=admin.call("/admin/pagamentos","POST",payment)
    assert first["id"]==admin.call("/admin/pagamentos","POST",payment)["id"]
    assert student.call("/me/contratos")["items"][0]["status"]=="ATIVO"
    exercise=admin.call("/admin/exercicios","POST",{"nome":"Exercício teste "+stamp,"grupoMuscular":"Pernas","instrucoes":"Movimento demonstrativo","ativo":True,"midiaId":None},201)
    item={"exercicioId":exercise["id"],"diaTreino":"A","ordem":0,"series":3,"repeticoes":"12"}
    model=admin.call("/admin/modelos","POST",{"nome":"Modelo "+stamp,"divisao":"ABC","descricao":"","status":"APROVADO","exercicios":[item],"revisao":0},201)
    sheet=admin.call("/admin/treinos/atribuicoes","POST",{"alunoId":profile["id"],"modeloId":model["id"],"nome":"Ficha teste"},201)
    sheet=student.call("/me/treinos/"+sheet["id"])
    other.call("/me/treinos/"+sheet["id"],expected=404)
    student.call("/me/cargas","POST",{"fichaExercicioId":sheet["exercicios"][0]["id"],"cargaKg":15,"observacao":"Teste"},201)
    assert student.call("/me/cargas")["total"]>0
    custom=student.call("/me/treinos","POST",{"nome":"Ficha pessoal","modeloId":None,"exercicios":[item]},201)
    student.call("/me/treinos/"+custom["id"]+"/aprovacao","POST",expected=204)
    admin.call("/admin/treinos/"+custom["id"]+"/decisao","POST",{"aprovar":True,"observacao":"Avaliação fictícia"},204)
    count=plan["limiteAcessosSemana"] or 3
    student.call("/me/rotina","PUT",{"dias":list(range(count))},204)
    assert len(student.call("/me/rotina")["diasEfetivos"])==count
    student.call("/me/preferencias","PUT",{"preferencias":[{"categoria":"GERAL","canal":"PORTAL","habilitada":True}]},204)
    admin.call("/admin/notificacoes","POST",{"titulo":"Teste "+stamp,"mensagem":"Mensagem fictícia de integração","categoria":"GERAL",
                 "canal":"PORTAL","destinatarios":"ALUNO","alunoId":profile["id"],"chaveDeduplicacao":"smoke-"+stamp})
    admin.call("/admin/notificacoes/processamento","POST")
    notice=student.call("/me/notificacoes")["items"][0]
    student.call("/me/notificacoes/"+notice["id"]+"/leitura","POST",expected=204)
    admin.call("/admin/frequencia/ajustes","POST",{"alunoId":profile["id"],"ocorridoEm":dt.datetime.now(dt.timezone.utc).isoformat(),
               "permitido":True,"eventoExternoId":"smoke-"+stamp,"motivo":"Simulação acadêmica"})
    assert student.call("/me/frequencia")["estatisticas"]["diasPresentes"]>=1
    invited=admin.call("/admin/alunos","POST",{"nome":"Aluno Convidado","email":f"convite-{stamp}@example.test","celular":"+5591999990001","dataNascimento":"2000-01-01","planoId":plan["id"]},201)
    token=admin.call("/admin/alunos/"+invited["id"]+"/ativacao","POST")["token"]
    invite=Client()
    invite.call("/auth/activate","POST",{"token":token,"senha":password,"confirmacaoSenha":password},204)
    invite.call("/auth/activate","POST",{"token":token,"senha":password,"confirmacaoSenha":password},400)
    invite.call("/auth/login","POST",{"email":f"convite-{stamp}@example.test","senha":password})
    student.call("/admin/alunos/"+invited["id"]+"/recuperacao","POST",expected=403)
    token=admin.call("/admin/alunos/"+invited["id"]+"/recuperacao","POST")["token"]
    new_password=secrets.token_urlsafe(24)
    reset=Client()
    reset.call("/auth/reset-password","POST",{"token":token,"senha":new_password,"confirmacaoSenha":new_password},204)
    invite.call("/me",expected=401)
    reset.call("/auth/reset-password","POST",{"token":token,"senha":new_password,"confirmacaoSenha":new_password},400)
    reset.call("/auth/login","POST",{"email":f"convite-{stamp}@example.test","senha":new_password})
    student.call("/auth/logout","POST",expected=204)
    student.call("/me",expected=401)
    print("PASS: cadastro, login, perfil persistido, roles, matrícula, cobrança, pagamento idempotente, modelos, atribuição, ficha pessoal/aprovação, isolamento entre alunos, cargas, rotina, notificações/leitura, frequência, convite e recuperação de uso único, revogação de sessão e logout.")

if __name__=="__main__":
    run()
