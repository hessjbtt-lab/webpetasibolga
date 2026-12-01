PETA INTERAKTIF - VERSI AI GRATIS (CLOUDFLARE WORKERS AI)

ISI PAKET
- index.html: website peta interaktif
- functions/api/analyze.js: endpoint pemeriksaan dan pembacaan gambar
- wrangler.toml: konfigurasi Pages + binding Workers AI

CARA PUBLIKASI
1. Unggah seluruh isi folder ini ke repository GitHub, bukan hanya index.html. Pastikan folder functions/ dan wrangler.toml ikut terunggah.
2. Di Cloudflare Dashboard, buka Workers & Pages lalu buat/ pilih project Pages yang terhubung ke repository tersebut.
3. Build settings: Framework preset = None; Build command kosong; Build output directory = . (titik).
4. Setelah deploy, buka project Pages > Settings > Functions > Workers AI (atau Settings > Bindings, tergantung tampilan dashboard). Tambahkan binding AI dengan nama variabel AI dan pilih Workers AI. Simpan lalu lakukan redeploy.
5. Jika dashboard menyediakan AI binding langsung melalui wrangler.toml, pastikan [ai] binding = "AI" aktif.
6. Buka URL *.pages.dev dan uji fitur Ganti gambar peta.

BIAYA DAN BATASAN
- Workers AI menyediakan kuota gratis 10.000 Neurons per hari pada Workers Free. Jika kuota habis, analisis berhenti sampai kuota direset. Jangan mengaktifkan paket berbayar jika ingin tetap gratis.
- Pages Functions berjalan dalam batas paket Workers Free.
- Model AI dapat salah membaca teks, legenda, atau klasifikasi gambar. Pemeriksaan konten juga tidak 100% sempurna; tetap sediakan pelaporan dan pengawasan manusia untuk situs publik.
- Gambar yang diunggah dan metadata hasil analisis disimpan di IndexedDB browser pengunjung saja; tidak mengganti peta asli untuk pengunjung lain. Reset mengembalikan tampilan peta awal.
- Gambar dikirim ke layanan Cloudflare Workers AI untuk dianalisis. Beri tahu pengunjung pada kebijakan privasi situs.

KEAMANAN
- Tidak ada API key pihak ketiga yang ditanam di HTML. Workers AI dipanggil melalui binding server-side Cloudflare.
- Backend menerima PNG/JPG/WEBP saja dan membatasi ukuran gambar.
