const $ = id => document.getElementById(id);
const NAMA = {altar:"Altar", apse:"Apse", bell_tower:"Menara lonceng", Chandelier:"Lampu gantung",
  column:"Kolom", "dome(inner)":"Kubah bagian dalam", "dome(outer)":"Kubah bagian luar",
  flying_buttress:"Flying buttress", Frescoes:"Fresko", gargoyle:"Gargoyle", Lunette:"Lunette",
  stained_glass:"Kaca patri", vault:"Vault"};
for (const [k, v] of Object.entries(NAMA)) $("filter").add(new Option(v, k));
let files = [], hasil = [], sibuk = false;

function saring() {
  const f = $("filter").value;
  for (const k of $("galeri").children) k.hidden = f && k.dataset.label !== f;
}

ort.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
const siap = Promise.all([ort.InferenceSession.create("model.onnx"),
  fetch("kelas.json").then(r => r.json())]);

async function tebak(file) {
  const [sesi, kelas] = await siap;
  const bmp = await createImageBitmap(file);
  const c = document.createElement("canvas"); c.width = c.height = 224;
  const g = c.getContext("2d"); g.imageSmoothingQuality = "high";
  g.drawImage(bmp, 0, 0, 224, 224);
  const p = g.getImageData(0, 0, 224, 224).data, x = new Float32Array(3 * 224 * 224);
  const mean = [0.485, 0.456, 0.406], std = [0.229, 0.224, 0.225];
  for (let i = 0; i < 224 * 224; i++)
    for (let k = 0; k < 3; k++) x[k * 50176 + i] = (p[i * 4 + k] / 255 - mean[k]) / std[k];
  const y = (await sesi.run({x: new ort.Tensor("float32", x, [1, 3, 224, 224])})).y.data;
  const i = y.indexOf(Math.max(...y));
  return {label: kelas[i], skor: y[i]};
}

async function proses() {
  if (sibuk || !files.length) return;
  sibuk = true; hasil = []; $("galeri").replaceChildren();
  $("input").disabled = $("csv").disabled = true;
  const model = "mobilenetv2";
  for (const [n, file] of files.entries()) {
    $("status").textContent = `Memproses ${n + 1} dari ${files.length}`;
    const kartu = document.createElement("article"), img = new Image(), isi = document.createElement("div");
    kartu.className = "kartu"; img.src = URL.createObjectURL(file); img.alt = file.name;
    kartu.append(img, isi); $("galeri").append(kartu);
    let teks, detail = "";
    try {
      const j = await tebak(file);
      const persen = (j.skor * 100).toFixed(1);
      teks = NAMA[j.label]; detail = `Keyakinan ${persen}%`;
      if (j.skor < 0.8) detail += " (kurang yakin, cek manual)";
      kartu.dataset.label = j.label;
      hasil.push([file.name, teks, persen, model]);
    } catch { teks = "Gagal diproses"; }
    const b = document.createElement("b"), s = document.createElement("small"), s2 = document.createElement("small");
    b.textContent = teks; s.textContent = detail; s2.textContent = file.name;
    isi.append(b, s, s2); saring();
  }
  $("status").textContent = `${hasil.length} foto berhasil diberi label`;
  sibuk = false;
  $("input").disabled = false;
  $("csv").disabled = !hasil.length;
}

function pilih(list) { if (!sibuk) { files = [...list]; proses(); } }
$("input").onchange = e => { pilih(e.target.files); e.target.value = ""; };
$("filter").onchange = saring;
$("drop").ondragover = e => { e.preventDefault(); $("drop").classList.add("aktif"); };
$("drop").ondragleave = () => $("drop").classList.remove("aktif");
$("drop").ondrop = e => { e.preventDefault(); $("drop").classList.remove("aktif"); pilih(e.dataTransfer.files); };

$("csv").onclick = () => {
  const sel = v => `"${String(v).replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
  const teks = [["file", "label", "keyakinan_persen", "model"], ...hasil].map(r => r.map(sel).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + teks], {type: "text/csv"}));
  a.download = "label_foto.csv"; a.click();
};
