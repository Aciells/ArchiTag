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

async function proses() {
  if (sibuk || !files.length) return;
  sibuk = true; hasil = []; $("galeri").replaceChildren();
  $("model").disabled = $("input").disabled = $("csv").disabled = true;
  const model = $("model").value;
  for (const [n, file] of files.entries()) {
    $("status").textContent = `Memproses ${n + 1} dari ${files.length}`;
    const kartu = document.createElement("article"), img = new Image(), isi = document.createElement("div");
    kartu.className = "kartu"; img.src = URL.createObjectURL(file); img.alt = file.name;
    kartu.append(img, isi); $("galeri").append(kartu);
    const data = new FormData();
    data.append("gambar", file); data.append("model", model);
    let teks, detail = "";
    try {
      const r = await fetch("/predict", {method: "POST", body: data});
      if (!r.ok) throw new Error();
      const j = await r.json();
      const persen = (j.skor * 100).toFixed(1);
      teks = NAMA[j.label]; detail = `Keyakinan ${persen}%`;
      kartu.dataset.label = j.label;
      hasil.push([file.name, teks, persen, model]);
    } catch { teks = "Gagal diproses"; }
    const b = document.createElement("b"), s = document.createElement("small"), s2 = document.createElement("small");
    b.textContent = teks; s.textContent = detail; s2.textContent = file.name;
    isi.append(b, s, s2); saring();
  }
  $("status").textContent = `${hasil.length} foto berhasil diberi label`;
  sibuk = false;
  $("model").disabled = $("input").disabled = false;
  $("csv").disabled = !hasil.length;
}

function pilih(list) { if (!sibuk) { files = [...list]; proses(); } }
$("input").onchange = e => { pilih(e.target.files); e.target.value = ""; };
$("model").onchange = proses;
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
