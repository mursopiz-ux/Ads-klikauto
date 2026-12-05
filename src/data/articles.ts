import type { Article } from '../types/publisher';

export const PUBLISHER_ARTICLES: Article[] = [
  {
    id: 'art-ux-monetization',
    title: 'Menyeimbangkan Pengalaman Baca dan Monetisasi di Aplikasi Android',
    category: 'Monetisasi',
    summary:
      'Strategi menempatkan unit iklan adaptif tanpa mengganggu fokus pembaca maupun melanggar pedoman antarmuka modern.',
    readTimeMinutes: 5,
    publishedAt: '4 Des 2026',
    author: 'Raka Pratama',
    imageUrl: '/src/assets/images/article_mobile_ux_1796470201273.jpg',
    paragraphs: [
      'Keberhasilan jangka panjang seorang publisher Android tidak diukur dari seberapa banyak iklan yang tampil dalam satu sesi, melainkan dari seberapa nyaman pembaca kembali membuka aplikasi setiap hari. Ketika tata letak konten terasa bersih, durasi baca meningkat secara alami dan kualitas impresi pun ikut membaik.',
      'Penempatan banner adaptif di bagian bawah area baca atau di sela daftar artikel yang terstruktur memberi ruang bernapas bagi tipografi. Jarak aman minimal 16 piksel dari tombol navigasi utama sangat krusial untuk mencegah ketukan tidak disengaja yang dapat menurunkan skor kepatuhan jaringan iklan.',
      'Selain itu, pemisahan konfigurasi iklan dari logika antarmuka utama memungkinkan tim pengembang melakukan pengujian lintas perangkat menggunakan Test Ad Unit ID resmi tanpa risiko membocorkan ID produksi ke lingkungan uji coba.',
    ],
    exclusiveTakeawayTitle: 'Daftar Periksa Penempatan Iklan Sehat',
    exclusiveTakeawayPoints: [
      'Sisakan ruang kosong minimal 16dp antara konten interaktif dan unit banner.',
      'Selalu berikan label penanda "Iklan" yang kontras dan mudah terbaca.',
      'Gunakan Rewarded Ad hanya pada fitur tambahan yang bersifat opsional.',
    ],
  },
  {
    id: 'art-ethical-ads',
    title: 'Prinsip Anti-Invalid-Traffic untuk Publisher Pemula dan Menengah',
    category: 'Strategi',
    summary:
      'Mengenal batasan teknis agar tayangan iklan tetap sah, bebas manipulasi trafik, dan terlindungi dari penangguhan akun.',
    readTimeMinutes: 6,
    publishedAt: '3 Des 2026',
    author: 'Nadia Kusuma',
    imageUrl: '/src/assets/images/article_ad_ethics_1796470201190.jpg',
    paragraphs: [
      'Jaringan periklanan resmi menerapkan sistem deteksi anomali yang sangat ketat terhadap pola klik berulang, penyegaran banner terlalu cepat, maupun pemicu iklan tersembunyi. Memahami aturan ini sejak hari pertama membangun aplikasi adalah investasi terbaik bagi publisher.',
      'Langkah paling mendasar adalah mengaktifkan Test Mode secara konsisten selama tahap pengembangan dan QA. Memuat iklan produksi pada perangkat pengembang atau emulator dapat tercatat sebagai trafik tidak valid.',
      'Di sisi arsitektur aplikasi, menerapkan jeda waktu minimum antar permintaan iklan serta mewajibkan konfirmasi pengguna sebelum memutar Rewarded Ad menjamin setiap interaksi iklan berasal dari niat pengguna yang tulus.',
    ],
    exclusiveTakeawayTitle: 'Protokol Perlindungan Akun Publisher',
    exclusiveTakeawayPoints: [
      'Validasi format Ad Unit ID sebelum inisialisasi SDK dijalankan.',
      'Terapkan jeda cooldown di layer layanan iklan agar muat ulang cepat tertahan otomatis.',
      'Sediakan mekanisme degradasi aman apabila SDK iklan belum siap atau dinonaktifkan.',
    ],
  },
  {
    id: 'art-material-design-3',
    title: 'Menerapkan Material Design 3 untuk Kenyamanan Baca Harian',
    category: 'Desain UI',
    summary:
      'Cara memanfaatkan permukaan tonal, kontras adaptif, dan navigasi bilah bawah agar aplikasi terasa ringan dan responsif.',
    readTimeMinutes: 4,
    publishedAt: '1 Des 2026',
    author: 'Dimas Wijaya',
    imageUrl: '/src/assets/images/article_performance_1796470202921.jpg',
    paragraphs: [
      'Material Design 3 memperkenalkan pendekatan permukaan tonal yang menggantikan ketergantungan pada bayangan tebal. Dengan membedakan warna latar belakang utama dan kartu konten secara halus, mata pembaca tidak cepat lelah meski membaca artikel panjang.',
      'Untuk aplikasi Android berorientasi satu tangan, bilah navigasi bawah dengan maksimal empat tujuan utama memudahkan perpindahan antara dasbor analitik, ruang baca, pusat iklan, dan pengaturan profil dalam jangkauan ibu jari.',
      'Dukungan mode terang dan mode gelap yang konsisten juga menjadi standar kenyamanan modern, memastikan keterbacaan tetap terjaga baik di luar ruangan maupun di ruang minim cahaya.',
    ],
    exclusiveTakeawayTitle: 'Panduan Ergonomi Layar Sentuh M3',
    exclusiveTakeawayPoints: [
      'Pastikan ukuran target sentuh tombol dan tab minimal 44x44 piksel.',
      'Pertahankan rasio tinggi bar atas dan bawah tetap ringkas agar konten utama mendominasi.',
      'Gunakan angka tabular pada kartu statistik agar perubahan angka tidak menggeser tata letak.',
    ],
  },
  {
    id: 'art-lightweight-sdk',
    title: 'Arsitektur Modular: Menguji Aplikasi Tanpa Ketergantungan SDK Iklan',
    category: 'Performa',
    summary:
      'Mengapa memisahkan adapter iklan dari modul konten membuat pengujian lebih cepat, stabil, dan tahan terhadap kegagalan jaringan.',
    readTimeMinutes: 5,
    publishedAt: '29 Nov 2026',
    author: 'Siti Rahmawati',
    imageUrl: '/src/assets/images/article_content_strategy_1796470203040.jpg',
    paragraphs: [
      'Ketergantungan langsung antara komponen antarmuka dan SDK iklan pihak ketiga sering kali menyulitkan proses pengujian otomatis maupun pratinjau fitur baru. Jika SDK gagal menginisialisasi karena kondisi jaringan, aplikasi yang tidak modular berisiko mengalami crash.',
      'Dengan membungkus logika pemuatan iklan ke dalam antarmuka layanan terpisah, komponen halaman baca cukup meminta status kesiapan iklan. Ketika SDK nonaktif, ruang iklan dapat disembunyikan secara rapi tanpa merusak struktur halaman.',
      'Pendekatan modular ini juga memudahkan pergantian Ad Unit ID dari menu pengaturan maupun pengujian skenario tanpa jaringan secara langsung.',
    ],
    exclusiveTakeawayTitle: 'Pola Desain Adapter SDK Iklan',
    exclusiveTakeawayPoints: [
      'Simpan ID unit iklan dan flag testMode di file konfigurasi terpisah.',
      'Kembalikan objek status terstruktur alih-alih melempar exception saat SDK nonaktif.',
      'Catat statistik impresi secara lokal atau ke server hanya setelah callback resmi terverifikasi.',
    ],
  },
];
