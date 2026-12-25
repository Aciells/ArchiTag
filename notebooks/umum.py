"""Fungsi yang dipakai bersama oleh semua notebook."""
from pathlib import Path
import pandas as pd
import torch
from PIL import Image
from torch import nn
from torch.utils.data import DataLoader, Dataset
from torchvision import models, transforms

ROOT = Path(__file__).resolve().parents[1]
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"
NORM = transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])
EVAL_TF = transforms.Compose([transforms.Resize((224, 224)), transforms.ToTensor(), NORM])
TRAIN_TF = transforms.Compose([
    transforms.Resize((224, 224)), transforms.RandomHorizontalFlip(),
    transforms.RandomRotation(10), transforms.ColorJitter(0.2, 0.2),
    transforms.ToTensor(), NORM])


class Gambar(Dataset):
    def __init__(self, split, tf):
        df = pd.read_csv(ROOT / "results/split.csv")
        self.classes = sorted(df.label.unique())
        self.df = df[df.split == split].reset_index(drop=True)
        self.tf = tf

    def __len__(self):
        return len(self.df)

    def __getitem__(self, i):
        r = self.df.iloc[i]
        img = Image.open(ROOT / r.path).convert("RGB")
        return self.tf(img), self.classes.index(r.label)


def loader(split, tf, batch=32, shuffle=False):
    return DataLoader(Gambar(split, tf), batch_size=batch, shuffle=shuffle, num_workers=2)


def buat_model(nama, n, pretrained=True):
    if nama == "mobilenetv2":
        m = models.mobilenet_v2(weights="DEFAULT" if pretrained else None)
        m.classifier[1] = nn.Linear(m.last_channel, n)
    else:
        m = models.resnet50(weights="DEFAULT" if pretrained else None)
        m.fc = nn.Linear(m.fc.in_features, n)
    return m.to(DEVICE)


@torch.no_grad()
def prediksi(model, dl):
    model.eval()
    asli, tebak = [], []
    for x, y in dl:
        tebak += model(x.to(DEVICE)).argmax(1).cpu().tolist()
        asli += y.tolist()
    return asli, tebak
