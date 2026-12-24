"""Amigo Secreto: servidor local do jogo.

O computador abre a tela principal; os celulares no mesmo Wi-Fi abrem a tela
de resposta pelo QR code. As respostas ficam só aqui e nunca são enviadas para
a tela do computador antes do fim do jogo.
"""
import io
import json
import os
import random
import re
import socket
import sys
import threading
import time
import webbrowser
from collections import Counter
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, "lib"))
import segno  # noqa: E402

PORTA = int(os.environ.get("PORTA", "8123"))
ARQUIVO = os.environ.get("PARTIDA", os.path.join(AQUI, "partida.json"))
WEB = os.path.join(AQUI, "web")
MIN_PESSOAS, MAX_PESSOAS, JOGADAS = 3, 20, 3
QTD_ICONES = 16


class Erro(Exception):
    """Ação recusada; a mensagem é mostrada para quem está jogando."""


class Jogo:
    def __init__(self, arquivo=None):
        self.arquivo = arquivo
        self.trava = threading.RLock()
        self.s = self.novo()
        if arquivo and os.path.exists(arquivo):
            try:
                with open(arquivo, encoding="utf-8") as f:
                    self.s = {**self.novo(), **json.load(f)}
            except (OSError, ValueError):
                print("Não consegui ler a partida salva; começando uma nova.")

    @staticmethod
    def novo(pessoas=None, prox=1):
        return {
            "fase": "cadastro",  # cadastro > coleta > dado > mesa > fim
            "pessoas": pessoas or [], "prox": prox,
            "donos": {},      # pessoa -> celular que se identificou
            "respostas": {},  # pessoa -> quem ela tirou (segredo)
            "revisar": [],    # respostas repetidas que voltaram para conferir
            "ordem": [], "vez": 0, "rodada": 1,
            "ligacoes": {}, "inicio": {}, "historico": [],
            "acertos": None, "pontos": {}, "vencedor": None,
        }

    def salvar(self):
        if not self.arquivo:
            return
        tmp = self.arquivo + ".tmp"
        with open(tmp, "w", encoding="utf-8") as f:
            json.dump(self.s, f, ensure_ascii=False)
        os.replace(tmp, self.arquivo)

    # ---------- apoio ----------
    def exige(self, *fases):
        if self.s["fase"] not in fases:
            raise Erro("Essa ação não vale nesta etapa do jogo.")

    def pessoa(self, pid):
        for p in self.s["pessoas"]:
            if p["id"] == pid:
                return p
        raise Erro("Participante não encontrado.")

    def certos(self):
        r = self.s["respostas"]
        return sum(r[a] == b for a, b in self.s["ligacoes"].items())

    # ---------- etapa 1 ----------
    def adicionar(self, nome, icone):
        self.exige("cadastro")
        nome = re.sub(r"\s+", " ", str(nome or "")).strip()
        if not nome:
            raise Erro("Digite o nome do participante.")
        if len(nome) > 18:
            raise Erro("Use um nome com até 18 letras.")
        if any(p["nome"].casefold() == nome.casefold() for p in self.s["pessoas"]):
            raise Erro(f"{nome} já está na lista. Use um apelido ou sobrenome.")
        if len(self.s["pessoas"]) >= MAX_PESSOAS:
            raise Erro(f"O jogo aceita até {MAX_PESSOAS} participantes.")
        if type(icone) is not int or not 0 <= icone < QTD_ICONES:
            raise Erro("Escolha um ícone.")
        usadas = {p["cor"] for p in self.s["pessoas"]}
        cor = next(c for c in range(MAX_PESSOAS) if c not in usadas)
        self.s["pessoas"].append(
            {"id": f"p{self.s['prox']}", "nome": nome, "icone": icone, "cor": cor})
        self.s["prox"] += 1

    def remover(self, pid):
        self.exige("cadastro")
        self.s["pessoas"].remove(self.pessoa(pid))
        self.s["donos"].pop(pid, None)
        self.s["respostas"] = {a: b for a, b in self.s["respostas"].items()
                               if pid not in (a, b)}
        self.s["revisar"] = [p for p in self.s["revisar"] if p != pid]

    def abrir_coleta(self):
        self.exige("cadastro")
        if len(self.s["pessoas"]) < MIN_PESSOAS:
            raise Erro(f"Adicione pelo menos {MIN_PESSOAS} participantes.")
        self.s["fase"] = "coleta"
        self.conferir()

    def voltar_cadastro(self):
        self.exige("coleta")
        self.s["fase"] = "cadastro"

    # ---------- etapa 2 ----------
    def identificar(self, token, pid):
        self.exige("coleta")
        self.pessoa(pid)
        if self.s["donos"].get(pid, token) != token:
            raise Erro("Essa pessoa já se identificou em outro celular.")
        self.s["donos"][pid] = token

    def desistir(self, token, pid):
        self.exige("coleta")
        if self.s["donos"].get(pid) == token and pid not in self.s["respostas"]:
            del self.s["donos"][pid]

    def responder(self, token, pid, alvo):
        self.identificar(token, pid)
        self.pessoa(alvo)
        if pid == alvo:
            raise Erro("Você não pode ter tirado você mesmo.")
        self.s["respostas"][pid] = alvo
        self.s["revisar"] = [p for p in self.s["revisar"] if p != pid]
        self.conferir()

    def conferir(self):
        """Com todas as respostas, devolve as repetidas para correção.

        Só confere no final: avisar na hora deixaria alguém descobrir, por
        tentativa, quem já foi tirado.
        """
        r = self.s["respostas"]
        if len(r) < len(self.s["pessoas"]):
            return
        vezes = Counter(r.values())
        repetidos = [a for a, b in r.items() if vezes[b] > 1]
        for a in repetidos:
            del r[a]
        self.s["revisar"] = repetidos

    def liberar(self, pid):
        self.exige("coleta")
        self.pessoa(pid)
        self.s["donos"].pop(pid, None)
        self.s["respostas"].pop(pid, None)

    def ir_para_dado(self):
        self.exige("coleta")
        if len(self.s["respostas"]) < len(self.s["pessoas"]):
            raise Erro("Ainda faltam respostas.")
        self.s["fase"] = "dado"

    # ---------- etapa 3 A ----------
    def rolar(self):
        self.exige("dado")
        if self.s["ordem"]:
            raise Erro("O dado já foi rolado.")
        ordem = [p["id"] for p in self.s["pessoas"]]
        random.SystemRandom().shuffle(ordem)
        self.s["ordem"] = ordem

    def comecar(self):
        self.exige("dado")
        if not self.s["ordem"]:
            raise Erro("Role o dado primeiro.")
        self.s["pontos"] = {p: [] for p in self.s["ordem"]}
        self.s["fase"] = "mesa"

    # ---------- etapa 3 B ----------
    def ligar(self, de, para):
        self.exige("mesa")
        self.pessoa(de)
        self.pessoa(para)
        lig = self.s["ligacoes"]
        if de == para:
            raise Erro("Ninguém tira a si mesmo.")
        if lig.get(de) == para:
            raise Erro("Essa ligação já está na mesa.")
        if len(self.s["historico"]) >= JOGADAS:
            raise Erro("As 3 jogadas acabaram. Encerre a vez.")
        self.s["historico"].append(dict(lig))
        # Quem estava ligado a esse amigo fica sem ligação.
        self.s["ligacoes"] = {a: b for a, b in lig.items() if b != para and a != de}
        self.s["ligacoes"][de] = para

    def desfazer(self):
        self.exige("mesa")
        if not self.s["historico"]:
            raise Erro("Não há jogada para desfazer.")
        self.s["ligacoes"] = self.s["historico"].pop()

    def encerrar_vez(self):
        self.exige("mesa")
        s = self.s
        atual = s["ordem"][s["vez"]]
        for a, b in s["ligacoes"].items():
            nova = s["inicio"].get(a) != b
            # Cada combinação conta uma vez por jogador.
            if nova and s["respostas"][a] == b and a not in s["pontos"][atual]:
                s["pontos"][atual].append(a)
        s["historico"] = []
        s["inicio"] = dict(s["ligacoes"])
        if self.certos() == len(s["pessoas"]):
            s["acertos"] = len(s["pessoas"])
            s["vencedor"] = atual
            s["fase"] = "fim"
            return
        s["vez"] += 1
        if s["vez"] == len(s["ordem"]):
            s["vez"] = 0
            s["rodada"] += 1
        if s["rodada"] > 1:
            s["acertos"] = self.certos()

    def ranking(self):
        s = self.s
        resto = sorted((p for p in s["ordem"] if p != s["vencedor"]),
                       key=lambda p: -len(s["pontos"][p]))
        saida = [{"id": s["vencedor"], "lugar": 1,
                  "certas": len(s["pontos"][s["vencedor"]])}]
        for i, p in enumerate(resto):
            certas = len(s["pontos"][p])
            empate = i > 0 and saida[-1]["certas"] == certas
            saida.append({"id": p, "certas": certas,
                          "lugar": saida[-1]["lugar"] if empate else i + 2})
        return saida

    def reiniciar(self, manter=True):
        self.s = self.novo(self.s["pessoas"] if manter else None, self.s["prox"])

    # ---------- o que cada tela pode ver ----------
    def visao_computador(self):
        s = self.s
        fim = s["fase"] == "fim"
        return {
            "fase": s["fase"],
            "pessoas": [{**p, "respondeu": p["id"] in s["respostas"],
                         "entrou": p["id"] in s["donos"],
                         "revisar": p["id"] in s["revisar"]} for p in s["pessoas"]],
            "minimo": MIN_PESSOAS, "ordem": s["ordem"], "vez": s["vez"],
            "rodada": s["rodada"], "jogadas": len(s["historico"]),
            "maxJogadas": JOGADAS, "ligacoes": s["ligacoes"], "inicio": s["inicio"],
            "acertos": s["acertos"], "ranking": self.ranking() if fim else None,
        }

    def visao_celular(self, token):
        s = self.s
        return {
            "fase": s["fase"],
            "pessoas": [{**p, "ocupado": s["donos"].get(p["id"], token) != token,
                         "minha": s["donos"].get(p["id"]) == token,
                         "respondeu": s["donos"].get(p["id"]) == token
                         and p["id"] in s["respostas"],
                         "revisar": s["donos"].get(p["id"]) == token
                         and p["id"] in s["revisar"]} for p in s["pessoas"]],
            "vez": s["ordem"][s["vez"]] if s["fase"] == "mesa" else None,
            "ranking": self.ranking() if s["fase"] == "fim" else None,
        }


_ips = (0.0, [])


def enderecos():
    """IPs deste computador, com o da rede principal primeiro."""
    global _ips
    if time.monotonic() - _ips[0] > 10 or not _ips[1]:
        _ips = (time.monotonic(), procurar_ips())
    return _ips[1]


def procurar_ips():
    ips = []
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sk:
            sk.connect(("192.0.2.1", 9))  # UDP: nada é enviado
            ips.append(sk.getsockname()[0])
    except OSError:
        pass
    try:
        ips += socket.gethostbyname_ex(socket.gethostname())[2]
    except OSError:
        pass
    ips = [i for i in dict.fromkeys(ips) if not i.startswith(("127.", "169.254."))]
    return ips or ["127.0.0.1"]


jogo = Jogo(ARQUIVO)

ACOES_COMPUTADOR = {
    "adicionar": lambda d: jogo.adicionar(d.get("nome"), d.get("icone")),
    "remover": lambda d: jogo.remover(d.get("id")),
    "coleta": lambda d: jogo.abrir_coleta(),
    "voltar": lambda d: jogo.voltar_cadastro(),
    "liberar": lambda d: jogo.liberar(d.get("id")),
    "dado": lambda d: jogo.ir_para_dado(),
    "rolar": lambda d: jogo.rolar(),
    "comecar": lambda d: jogo.comecar(),
    "ligar": lambda d: jogo.ligar(d.get("de"), d.get("para")),
    "desfazer": lambda d: jogo.desfazer(),
    "encerrar": lambda d: jogo.encerrar_vez(),
    "reiniciar": lambda d: jogo.reiniciar(bool(d.get("manter", True))),
}
ACOES_CELULAR = {
    "identificar": lambda t, d: jogo.identificar(t, d.get("id")),
    "desistir": lambda t, d: jogo.desistir(t, d.get("id")),
    "responder": lambda t, d: jogo.responder(t, d.get("id"), d.get("alvo")),
}
TIPOS = {".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8",
         ".js": "text/javascript; charset=utf-8", ".woff2": "font/woff2"}


class Pedido(BaseHTTPRequestHandler):
    timeout = 15

    def log_message(self, *args):
        pass

    def local(self):
        ip = self.client_address[0]
        return ip.startswith("127.") or ip in enderecos()

    def envia(self, codigo, corpo, tipo):
        self.send_response(codigo)
        self.send_header("Content-Type", tipo)
        self.send_header("Content-Length", str(len(corpo)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(corpo)

    def envia_json(self, dados, codigo=200):
        self.envia(codigo, json.dumps(dados, ensure_ascii=False).encode(),
                   "application/json; charset=utf-8")

    def arquivo(self, nome):
        caminho = os.path.join(WEB, nome)
        with open(caminho, "rb") as f:
            self.envia(200, f.read(), TIPOS[os.path.splitext(nome)[1]])

    def do_GET(self):
        url = urlparse(self.path)
        q = {k: v[0] for k, v in parse_qs(url.query).items()}
        if url.path == "/":
            self.arquivo("computador.html" if self.local() else "celular.html")
        elif url.path == "/celular":
            self.arquivo("celular.html")
        elif url.path == "/api/computador":
            if not self.local():
                return self.envia_json({"erro": "Só no computador do jogo."}, 403)
            with jogo.trava:
                dados = jogo.visao_computador()
            if dados["fase"] == "coleta":
                dados["enderecos"] = [f"http://{ip}:{PORTA}" for ip in enderecos()]
            self.envia_json(dados)
        elif url.path == "/api/celular":
            with jogo.trava:
                dados = jogo.visao_celular(q.get("token", ""))
            self.envia_json(dados)
        elif url.path == "/qr.svg":
            saida = io.BytesIO()
            segno.make(q.get("url", "")[:200] or "-", error="m").save(
                saida, kind="svg", scale=10, border=2, dark="#0a3328", light="#fff8ea")
            self.envia(200, saida.getvalue(), "image/svg+xml")
        elif re.fullmatch(r"/[a-z]+\.(css|js|woff2)", url.path) and \
                os.path.exists(os.path.join(WEB, url.path[1:])):
            self.arquivo(url.path[1:])
        else:
            self.envia_json({"erro": "Página não encontrada."}, 404)

    def do_POST(self):
        tamanho = int(self.headers.get("Content-Length") or 0)
        if tamanho > 10_000 or "application/json" not in self.headers.get("Content-Type", ""):
            return self.envia_json({"erro": "Pedido inválido."}, 400)
        try:
            d = json.loads(self.rfile.read(tamanho) or b"{}")
            assert isinstance(d, dict)
        except (ValueError, AssertionError):
            return self.envia_json({"erro": "Pedido inválido."}, 400)
        partes = self.path.strip("/").split("/")
        try:
            with jogo.trava:
                if partes[:2] == ["api", "computador"] and partes[2] in ACOES_COMPUTADOR:
                    if not self.local():
                        return self.envia_json({"erro": "Só no computador do jogo."}, 403)
                    ACOES_COMPUTADOR[partes[2]](d)
                    dados = jogo.visao_computador()
                elif partes[:2] == ["api", "celular"] and partes[2] in ACOES_CELULAR:
                    token = str(d.get("token") or "")
                    if len(token) < 16:
                        raise Erro("Recarregue a página e tente de novo.")
                    ACOES_CELULAR[partes[2]](token[:64], d)
                    dados = jogo.visao_celular(token[:64])
                else:
                    return self.envia_json({"erro": "Ação desconhecida."}, 404)
                jogo.salvar()
            if dados["fase"] == "coleta" and partes[1] == "computador":
                dados["enderecos"] = [f"http://{ip}:{PORTA}" for ip in enderecos()]
            self.envia_json(dados)
        except Erro as e:
            self.envia_json({"erro": str(e)}, 409)


class Servidor(ThreadingHTTPServer):
    allow_reuse_address = False
    daemon_threads = True

    def handle_error(self, request, client_address):
        # Celular que saiu do Wi-Fi no meio do pedido não é problema.
        if not isinstance(sys.exc_info()[1], (ConnectionError, TimeoutError)):
            super().handle_error(request, client_address)


if __name__ == "__main__":
    abrir = "--sem-navegador" not in sys.argv
    tela = f"http://localhost:{PORTA}"
    try:
        servidor = Servidor(("0.0.0.0", PORTA), Pedido)
    except OSError:
        print(f"O jogo já está aberto (porta {PORTA} em uso). Abrindo {tela}")
        if abrir:
            webbrowser.open(tela)
        sys.exit(0)
    print("\n  AMIGO SECRETO\n")
    print(f"  Tela do computador: {tela}")
    print(f"  Celulares:          http://{enderecos()[0]}:{PORTA}")
    print("\n  Deixe esta janela aberta durante o jogo. Para sair, feche-a.\n")
    if abrir:
        webbrowser.open(tela)
    try:
        servidor.serve_forever()
    except KeyboardInterrupt:
        pass
