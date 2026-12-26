import sys
from pathlib import Path
import torch
from flask import Flask, jsonify, render_template, request
from PIL import Image, ImageOps

sys.path.insert(0, str(Path(__file__).resolve().parent / "notebooks"))
from umum import DEVICE, EVAL_TF, ROOT, buat_model

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024
MODELS = {}
for nama in ["resnet50"]:
    ck = torch.load(ROOT / f"models/{nama}.pt", map_location=DEVICE)
    m = buat_model(nama, len(ck["kelas"]), pretrained=False)
    m.load_state_dict(ck["state"])
    MODELS[nama] = (m.eval(), ck["kelas"])


@app.get("/")
def index():
    return render_template("index.html")


@app.post("/predict")
def predict():
    pilihan = request.form.get("model", "resnet50")
    file = request.files.get("gambar")
    if pilihan not in MODELS or file is None:
        return jsonify(error="Permintaan tidak valid"), 400
    try:
        img = ImageOps.exif_transpose(Image.open(file.stream)).convert("RGB")
    except Exception:
        return jsonify(error="File bukan gambar yang bisa dibaca"), 400
    model, kelas = MODELS[pilihan]
    with torch.no_grad():
        prob = model(EVAL_TF(img)[None].to(DEVICE)).softmax(1)[0]
    skor, i = prob.max(0)
    return jsonify(label=kelas[i], skor=skor.item())


if __name__ == "__main__":
    app.run(port=5000)
