# Simulation 3D & Blueprint Karton Maket (Three.js)

Simulasi 3D interaktif dan blueprint pola potong karton maket untuk **Smart Waste Bin** (`20 × 20 × 30 cm`, tutup belakang `1/3` untuk kompartemen elektronik & tutup depan `2/3` ayun servo).

## Cara Menjalankan
> **Penting:** Jangan membuka `index.html` langsung dengan `file://` karena ES Modules (`import` Three.js) diblokir oleh CORS browser. Jalankan melalui server lokal:

1. **Cara Cepat (Windows):** Klik dua kali file `start_simulasi.bat` (otomatis menjalankan Python HTTP server di port `8080` dan membuka browser).
2. **Lewat Terminal:**
   ```powershell
   python -m http.server 8080 --directory "e:\Semester 5\IOT\Project IoT\simulation-3d"
   ```
   Lalu buka `http://localhost:8080`.

## Fitur Utama
- **3 Mode Visual:** `Maket Karton`, `X-Ray` (transparan), dan `Blueprint 3D`.
- **Mode Bongkar (Exploded View `0–100%`):** Memisahkan seluruh kepingan karton `P1–P9` serta komponen di dalam ruang `1/3` tutup (ESP32, Mini Breadboard, Servo SG90, 3× LED, Buzzer Pasif, dan HC-SR04).
- **Pola Potong 2D (`✂️ Pola Potong 2D`):** Menampilkan gambar teknik SVG seluruh potongan karton lengkap dengan tanda lubang sensor, tabel *Cutting List*, estimasi lembar karton A2/plano, dan tombol cetak/simpan PDF.
- **Simulasi Sensor & Servo:** Slider isi sampah (`0–100%`) dengan indikator Hijau/Kuning/Merah + animasi alarm buzzer, sudut servo `0–85°`, simulasi tangan mendekat (`≤15 cm`), dan tampilan 1 atau 2 tong (Bin A & Bin B).
