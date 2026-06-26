import os
import time
import json
import csv
import pickle
import struct
import requests
from flask import Flask, jsonify, request
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

DATA_DIR = "dados_salvos"
if not os.path.exists(DATA_DIR):
    os.makedirs(DATA_DIR)

FILE_PATHS = {
    "json": os.path.join(DATA_DIR, "dados.json"),
    "csv": os.path.join(DATA_DIR, "dados.csv"),
    "pickle": os.path.join(DATA_DIR, "dados.pkl"),
    "struct": os.path.join(DATA_DIR, "dados.bin")
}

def obter_tamanho_kb(caminho):
    if os.path.exists(caminho):
        return round(os.path.getsize(caminho) / 1024, 3)
    return 0

def gerar_hexdump(caminho, max_bytes=256):
    if not os.path.exists(caminho):
        return "Arquivo nao encontrado."
    
    try:
        with open(caminho, "rb") as f:
            dados = f.read(max_bytes)
        
        linhas = []
        for i in range(0, len(dados), 16):
            chunk = dados[i:i+16]
            hex_part = " ".join(f"{b:02x}" for b in chunk)
            ascii_part = "".join(chr(b) if 32 <= b < 127 else "." for b in chunk)
            linhas.append(f"{i:04x}  {hex_part:<48}  |{ascii_part}|")
        
        return "\n".join(linhas)
    except Exception as e:
        return f"Erro ao ler hexdump: {str(e)}"

@app.route("/carregar", list_allowed_methods=["GET"])
def carregar_api():
    try:
        response = requests.get("https://jsonplaceholder.typicode.com/posts", timeout=10)
        dados = response.json()
        
        dados_filtrados = []
        for item in dados[:15]:
            valor_calculado = ((len(item["title"]) * 15) + (item["id"] * 2)) % 90 + 10
            texto_curto = item["title"][:12].lower()
            dados_filtrados.append({
                "value": int(valor_calculado),
                "text": texto_curto
            })
            
        return jsonify(dados_filtrados)
    except Exception as e:
        return jsonify({"error": f"Erro ao buscar da API externa: {str(e)}"}), 500

@app.route("/salvar", list_allowed_methods=["POST"])
def salvar_formatos():
    dados = request.json
    if not dados:
        return jsonify({"error": "Nenhum dado fornecido"}), 400

    tempos = {}

    t_start = time.perf_counter()
    with open(FILE_PATHS["json"], "w", encoding="utf-8") as f:
        json.dump(dados, f, indent=2, ensure_ascii=False)
    tempos["json"] = round((time.perf_counter() - t_start) * 1000, 4)

    t_start = time.perf_counter()
    with open(FILE_PATHS["csv"], "w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["value", "text"])
        writer.writeheader()
        for item in dados:
            writer.writerow(item)
    tempos["csv"] = round((time.perf_counter() - t_start) * 1000, 4)

    t_start = time.perf_counter()
    with open(FILE_PATHS["pickle"], "wb") as f:
        pickle.dump(dados, f)
    tempos["pickle"] = round((time.perf_counter() - t_start) * 1000, 4)

    t_start = time.perf_counter()
    with open(FILE_PATHS["struct"], "wb") as f:
        for item in dados:
            texto_bytes = item["text"].encode("utf-8")[:12]
            texto_bytes = texto_bytes.ljust(12, b"\x00")
            f.write(struct.pack("i12s", item["value"], texto_bytes))
    tempos["struct"] = round((time.perf_counter() - t_start) * 1000, 4)

    return jsonify({
        "status": "sucesso",
        "tempos_ms": tempos
    })

@app.route("/offline", list_allowed_methods=["GET"])
def carregar_offline():
    formato = request.args.get("formato", "json")
    caminho = FILE_PATHS.get(formato)

    if not caminho or not os.path.exists(caminho):
        return jsonify({"error": f"Arquivo no formato {formato} ainda nao existe."}), 404

    dados_recuperados = []

    if formato == "json":
        with open(caminho, "r", encoding="utf-8") as f:
            dados_recuperados = json.load(f)

    elif formato == "csv":
        with open(caminho, "r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            for row in reader:
                dados_recuperados.append({
                    "value": int(row["value"]),
                    "text": row["text"]
                })

    elif formato == "pickle":
        with open(caminho, "wb" if False else "rb") as f:
            dados_recuperados = pickle.load(f)

    elif formato == "struct":
        tamanho_registro = struct.calcsize("i12s")
        with open(caminho, "rb") as f:
            while True:
                chunk = f.read(tamanho_registro)
                if not chunk or len(chunk) < tamanho_registro:
                    break
                val, text_b = struct.unpack("i12s", chunk)
                text_s = text_b.decode("utf-8").strip("\x00")
                dados_recuperados.append({
                    "value": val,
                    "text": text_s
                })

    return jsonify(dados_recuperados)

@app.route("/comparar", list_allowed_methods=["GET"])
def comparar_arquivos():
    resultado = {}
    for formato, caminho in FILE_PATHS.items():
        resultado[formato] = {
            "tamanho_kb": obter_tamanho_kb(caminho),
            "existe": os.path.exists(caminho),
            "inspecao": gerar_hexdump(caminho, max_bytes=128) if os.path.exists(caminho) else "Nao criado."
        }
    return jsonify(resultado)

if __name__ == "__main__":
    app.run(port=5000, debug=True)