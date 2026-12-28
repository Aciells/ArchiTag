# Klasifikasi Elemen Arsitektur Bangunan

Aplikasi web yang memberi label elemen arsitektur pada foto, memakai MobileNetV2 dan ResNet50 (transfer learning, PyTorch).

**Demo:** https://huggingface.co/spaces/Marcell123/ArchiTag

## Latar belakang dan tujuan
Banyak orang melihat bagian bangunan tanpa tahu namanya, dan memilah foto arsitektur satu per satu memakan waktu. Proyek ini mengenali 13 elemen dari foto, memberi label banyak foto sekaligus, dan menyediakan hasil dalam CSV.

## Dataset
[Cultural Heritage Visual Dataset](https://www.kaggle.com/datasets/ziya07/cultural-heritage-visual-dataset) (Kaggle). Hanya folder arsitektur yang dipakai; folder lukisan tidak digunakan.

- 13 kelas: altar, apse, bell tower, chandelier, column, dome (dalam), dome (luar), flying buttress, fresco, gargoyle, lunette, stained glass, vault.
- `Dome` digabung ke `dome(outer)`, lalu file identik dibuang: 10.912 gambar.
- Pembagian stratified 70/15/15: 7.638 latih, 1.637 validasi, 1.637 uji.

![Distribusi kelas](results/distribusi.png)

## Model
Keduanya memakai bobot awal ImageNet, input 224×224, augmentasi (flip, rotasi, color jitter), dan class weight untuk data yang timpang. Training 5 epoch untuk lapisan akhir, lalu 10 epoch fine-tuning. Model disimpan berdasarkan macro F1 validasi terbaik.

## Hasil pada data uji
| Model | Akurasi | Macro F1 | Ukuran |
|---|---|---|---|
| MobileNetV2 | 93,0% | 92,4% | 9,2 MB |
| ResNet50 | 96,0% | 95,8% | 94,5 MB |

ResNet50 lebih akurat sekitar 3 poin. MobileNetV2 sekitar sepersepuluh ukurannya, tetapi demo online memakai ResNet50 karena paling akurat. Konsekuensinya, pemuatan pertama mengunduh model sekitar 94 MB. Pada ResNet50, fine-tuning menaikkan macro F1 validasi; pada MobileNetV2 tidak melampaui hasil tahap pertama.

| MobileNetV2 | ResNet50 |
|---|---|
| ![](results/mobilenetv2_grafik.png) | ![](results/resnet50_grafik.png) |
| ![](results/mobilenetv2_confusion.png) | ![](results/resnet50_confusion.png) |

## Instalasi (Python 3.11)
Dengan PDM:

    pdm install
    pdm run python app.py

Atau dengan pip:

    py -3.11 -m venv .venv
    .\.venv\Scripts\python.exe -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cu126
    .\.venv\Scripts\python.exe -m pip install -r requirements.txt
    .\.venv\Scripts\python.exe app.py

Buka http://127.0.0.1:5000 (Flask, ResNet50).

Melatih ulang: taruh dataset di `data/archive.zip`, lalu jalankan notebook 01 sampai 04.
Versi statis: `python ekspor_onnx.py` mengubah ResNet50 ke ONNX di folder `web_statis`. Model berjalan di browser dengan ONNX Runtime Web, tanpa server Python.

## Keterbatasan
- Hanya mengenali elemen, bukan nama gedung. Foto di luar 13 kelas tetap diberi salah satu label.
- Yang dibuang hanya file identik; foto yang mirip mungkin tersebar di data latih dan uji, sehingga hasil bisa sedikit optimis.
- Pengecilan gambar di browser tidak sama persis dengan di Python, dan akurasi versi online belum diukur.