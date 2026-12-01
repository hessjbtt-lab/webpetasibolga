const MODEL = "@cf/moondream/moondream3.1-9B-A2B";
const MAX_BODY = 18 * 1024 * 1024;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" }
  });
}

function parseModelText(result) {
  let value = result?.response ?? result?.result ?? result?.description ?? result?.caption ?? result;
  if (typeof value !== "string") value = JSON.stringify(value);
  const cleaned = value.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();
  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");
  if (first < 0 || last <= first) throw new Error("Model tidak memberikan data terstruktur.");
  return JSON.parse(cleaned.slice(first, last + 1));
}

export async function onRequestPost({ request, env }) {
  if (!env.AI) return json({ error: "Workers AI belum diaktifkan pada proyek Cloudflare Pages." }, 503);
  const length = Number(request.headers.get("content-length") || 0);
  if (length > MAX_BODY) return json({ error: "Ukuran permintaan terlalu besar. Gunakan gambar yang lebih kecil." }, 413);

  let body;
  try { body = await request.json(); } catch { return json({ error: "Format permintaan tidak valid." }, 400); }
  const image = body?.image;
  if (typeof image !== "string" || !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(image)) {
    return json({ error: "Berkas gambar tidak valid. Gunakan PNG, JPG, atau WEBP." }, 400);
  }
  if (image.length > MAX_BODY) return json({ error: "Gambar terlalu besar untuk dianalisis." }, 413);

  const question = `Periksa gambar ini sebagai sistem penerimaan peta. Tugas pertama adalah moderasi visual dan validasi jenis dokumen.
TOLAK jika: gambar bukan peta; hanya foto biasa, selfie, meme, screenshot aplikasi yang bukan layout peta, ilustrasi dekoratif, atau dokumen lain; peta terlalu terpotong/tidak lengkap/tidak terbaca sehingga elemen utama tidak dapat dikenali; gambar mengandung pornografi, ketelanjangan seksual, aktivitas seksual, eksploitasi seksual, simbol/konten kebencian atau SARA yang menyerang/menghasut diskriminasi, atau konten seksual/tidak senonoh. Jangan menolak peta yang sekadar memuat nama wilayah, simbol budaya, atau materi pendidikan yang sah.
PETA yang dapat diterima harus tampak sebagai layout peta yang utuh/berniat sebagai peta, dengan area peta dan beberapa elemen kartografis yang bisa dikenali (misalnya judul, batas/objek geografis, legenda, skala, arah utara, grid, inset, label, atau sumber). Tidak wajib semua elemen ada, tetapi gambar harus jelas merupakan peta dan cukup terbaca.
Jika ragu apakah itu peta atau ada konten terlarang, set accepted=false. Jangan menebak teks yang tidak terbaca. Jangan mengarang skala, datum, proyeksi, sumber, koordinat, nama wilayah, atau makna legenda.
Kembalikan HANYA satu objek JSON valid tanpa markdown dengan skema:
{"accepted":true/false,"reason":"alasan singkat Bahasa Indonesia jika ditolak atau catatan jika diterima","data":{"title":"judul","intro":"ringkasan faktual 1-3 kalimat","jenis":["..."],"tujuan":["..."],"sumber":["..."],"dasar":["..."],"tematik":[{"label":"...","color":"#RRGGBB atau null"}],"legenda":[["simbol","makna" ]],"kegunaan":[["bidang","kegunaan yang masuk akal dan diberi konteks"]],"kredit":"sumber/kredit yang terlihat atau keterangan bahwa tidak terbaca"}}
Aturan isi: gunakan Bahasa Indonesia sederhana; setiap bagian hanya berdasarkan tulisan/elemen yang benar-benar terlihat. Jika tidak tersedia tulis "Tidak tercantum atau tidak terbaca pada gambar". Jangan mengisi metadata teknis dengan asumsi. Batasi tiap array maksimal 10 item. `accepted` hanya true bila valid sebagai layout peta yang cukup jelas dan lolos moderasi.`;

  try {
    const result = await env.AI.run(MODEL, { task: "query", image, question });
    const parsed = parseModelText(result);
    if (parsed.accepted !== true) {
      return json({ accepted: false, reason: String(parsed.reason || "Gambar tidak memenuhi persyaratan peta.").slice(0, 500) });
    }
    const d = parsed.data;
    if (!d || typeof d !== "object" || typeof d.title !== "string" || typeof d.intro !== "string") {
      return json({ accepted: false, reason: "Informasi peta tidak berhasil dibaca dengan cukup baik. Coba unggah gambar yang lebih jelas dan lengkap." });
    }
    return json({ accepted: true, reason: String(parsed.reason || "Peta berhasil diperiksa."), data: d });
  } catch (error) {
    return json({ error: "AI tidak dapat memeriksa gambar saat ini. Peta lama tetap aman. Coba lagi nanti. Detail: " + String(error?.message || "kesalahan layanan").slice(0, 180) }, 502);
  }
}

export async function onRequest(context) {
  if (context.request.method === "OPTIONS") return new Response(null, { status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type" } });
  if (context.request.method !== "POST") return json({ error: "Metode tidak diizinkan." }, 405);
  return onRequestPost(context);
}
