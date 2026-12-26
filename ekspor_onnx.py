"""Ubah MobileNetV2 ke ONNX. Jalankan dari folder proyek: python ekspor_onnx.py"""
import json
import sys
from pathlib import Path
import torch

sys.path.insert(0, str(Path(__file__).resolve().parent / "notebooks"))
from umum import ROOT, buat_model

ck = torch.load(ROOT / "models/mobilenetv2.pt", map_location="cpu")
model = buat_model("mobilenetv2", len(ck["kelas"]), pretrained=False).cpu()
model.load_state_dict(ck["state"])
model = torch.nn.Sequential(model, torch.nn.Softmax(dim=1)).eval()
keluar = ROOT / "web_statis"
keluar.mkdir(exist_ok=True)
torch.onnx.export(model, (torch.zeros(1, 3, 224, 224),), str(keluar / "model.onnx"),
                  input_names=["x"], output_names=["y"], external_data=False)
(keluar / "kelas.json").write_text(json.dumps(ck["kelas"]))
print("Selesai:", (keluar / "model.onnx").stat().st_size / 1e6, "MB")
