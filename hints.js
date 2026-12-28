'use strict';
/*
 * Petunjuk bertahap dan perkiraan tingkat kesulitan.
 * Petunjuk 1: konsep. Petunjuk 2: pendekatan. Petunjuk 3: petunjuk kuat
 * (langkah hitung, atau dua pilihan salah disingkirkan bila tidak ada teks ketiga).
 * Tingkat adalah perkiraan editorial per konsep, bukan data statistik ujian.
 */

// Kunci: "SUBTES|Konsep" -> [tingkat, petunjuk 1, petunjuk 2, petunjuk 3?]
const CONCEPT_HINTS = {
  // Pengetahuan Kuantitatif
  'PK|Akar persamaan kuadrat': [2, 'Soal ini memakai hubungan akar dan koefisien (rumus Viète).', 'Cari r + s dan rs dari koefisien, tanpa perlu menghitung akarnya satu per satu.', 'Gunakan (r − s)² = (r + s)² − 4rs.'],
  'PK|Rasio berantai': [1, 'Dua perbandingan memiliki satu besaran yang sama, yaitu Q.', 'Samakan dahulu bagian Q pada kedua perbandingan agar P : Q : R bisa ditulis sekaligus.', 'Bagi jumlah totalnya dengan jumlah seluruh bagian untuk memperoleh nilai satu bagian, lalu kalikan dengan selisih bagian R dan P.'],
  'PK|Pertidaksamaan nilai mutlak': [2, 'Bentuk |x − a| < b berarti jarak x dari a kurang dari b.', 'Ubah menjadi a − b < x < a + b, lalu perhatikan bahwa kedua batas tidak ikut.', 'Bilangan bulatnya simetris terhadap a. Jumlahnya sama dengan banyak bilangan dikali a.'],
  'PK|Jumlah barisan aritmetika': [2, 'Selisih dua suku barisan aritmetika bergantung pada beda (d).', 'Hitung d dari dua suku yang diketahui, lalu mundur untuk mencari U₁.', 'Masukkan ke Sₙ = n(2U₁ + (n − 1)d)/2.'],
  'PK|Peluang tanpa pengembalian': [2, 'Pengambilan kedua dipengaruhi pengambilan pertama karena kartu tidak dikembalikan.', 'Ada dua urutan yang menghasilkan warna berbeda. Hitung keduanya.', 'Kalikan banyak kartu tiap warna, kalikan 2, lalu bagi dengan N(N − 1), dengan N jumlah seluruh kartu.'],
  'PK|Rata-rata gabungan': [1, 'Rata-rata dikali banyak data sama dengan jumlah data.', 'Bandingkan jumlah seluruh nilai sebelum dan sesudah dua nilai baru masuk.', 'Nilai baru lainnya = jumlah akhir − jumlah awal − nilai baru yang sudah diketahui.'],
  'PK|Geometri koordinat': [1, 'Dua titik berada pada sumbu x, sehingga sisi itu bisa menjadi alas.', 'Tinggi segitiga adalah jarak titik C ke sumbu x.', 'Luas = ½ × koordinat x titik B × koordinat y titik C.'],
  'PK|Komposisi dan invers fungsi': [2, 'f(g(x)) berarti g dikerjakan lebih dahulu, kemudian f.', 'Kerjakan mundur: cari dulu nilai g(x) yang membuat f menghasilkan angka di ruas kanan.', 'Setelah nilai g(x) ditemukan, samakan dengan rumus g(x), lalu selesaikan untuk x.'],
  'PK|Selisih luas persegi panjang': [1, 'Luas bahan bingkai adalah luas luar dikurangi luas lubang.', 'Lebar bingkai menambah ukuran pada dua sisi yang berhadapan, bukan satu sisi.', 'Tambahkan dua kali lebar bingkai ke panjang dan ke lebar lubang, lalu hitung selisih luasnya.'],
  'PK|Himpunan dan kelipatan': [2, 'Kata “atau” meminta gabungan dua himpunan kelipatan.', 'Hitung kelipatan masing-masing bilangan, lalu perhatikan anggota yang terhitung dua kali.', 'Banyak gabungan = kelipatan pertama + kelipatan kedua − kelipatan KPK keduanya.'],
  'PK|Aritmetika modulo': [1, 'Yang diperlukan hanya sisa pembagian, bukan nilai x yang sebenarnya.', 'Ganti x dengan sisa pembagiannya, lalu hitung bentuk yang ditanyakan.', 'Jika hasilnya masih sama atau lebih besar dari pembagi, bagi lagi dan ambil sisanya.'],
  'PK|Kombinasi': [2, 'Urutan pemilihan tidak berpengaruh, jadi gunakan kombinasi.', 'Pisahkan menjadi dua pilihan: dua siswa kelas XI dan satu siswa kelas XII, lalu kalikan.', 'Banyak pasangan dari n orang adalah n(n − 1)/2.'],

  'PK|Bangun ruang': [2, 'Rusuk, diagonal sisi, dan diagonal ruang membentuk segitiga siku-siku.', 'Hitung diagonal sisi dengan Pythagoras lebih dahulu, lalu pakai hasilnya bersama rusuk tegak.'],
  'PK|Luas di bidang koordinat': [1, 'Panjang sisi mendatar dan tegak dapat dibaca dari selisih koordinat.', 'Tentukan sisi yang sejajar sumbu x sebagai alas, lalu tingginya dari selisih koordinat y.'],
  'PK|Lingkaran': [2, 'Jari-jari, garis dari pusat, dan busur yang dihadapi adalah kunci soal lingkaran.', 'Gambar jari-jari yang diperlukan. Cari segitiga siku-siku atau sudut yang menghadap busur yang sama.'],
  'PK|Trigonometri segitiga': [2, 'Sinus = depan/miring, cosinus = samping/miring, tangen = depan/samping.', 'Tentukan sisi depan dan samping dari sudut yang ditanyakan. Sisi miring selalu di depan sudut siku-siku.'],
  'PK|Membandingkan dua besaran': [2, 'Hitung atau sederhanakan P dan Q dengan cara yang sama.', 'Periksa apakah lebih dari satu nilai mungkin. Jika hubungannya berubah, hubungan itu tidak dapat ditentukan.'],
  'PK|Statistika data': [1, 'Tinggi batang adalah banyak data, bukan nilai datanya. Rata-rata = jumlah nilai ÷ banyak data.', 'Untuk median, urutkan data dan cari yang di tengah. Untuk rata-rata, kalikan nilai dengan banyaknya.'],
  'PK|Eksponen': [1, 'Ubah semua bilangan ke basis yang sama.', 'Pada basis yang sama, pangkat dijumlahkan saat dikali dan dikurangkan saat dibagi.'],
  'PK|Kecukupan data': [2, 'Yang dinilai adalah cukup atau tidaknya informasi, bukan besar jawabannya.', 'Uji pernyataan (1) sendiri, lalu (2) sendiri. Gabungkan hanya bila keduanya belum cukup.'],
  'PK|Garis di bidang koordinat': [2, 'Gradien = selisih y ÷ selisih x dari dua titik pada garis.', 'Tulis persamaan y = mx + c dari grafik. Hasil kali gradien dua garis yang tegak lurus adalah −1.'],

  // Penalaran Matematika
  'PM|Membaca grafik': [2, 'Kemiringan grafik menunjukkan laju perubahan. Bagian mendatar berarti tidak ada perubahan.', 'Baca dua titik pada setiap bagian grafik, lalu hitung perubahan untuk setiap satuan.'],
  'PM|Pola gambar': [2, 'Bandingkan satu pola dengan pola sebelumnya: apa yang ditambah, dikali, atau dihapus?', 'Tulis nilai beberapa pola pertama, lalu hitung berapa langkah menuju pola yang ditanyakan.'],
  'PM|Peluang dari gambar': [2, 'Peluang = banyak hasil yang diinginkan ÷ banyak semua hasil.', 'Hitung bola tiap warna dari gambar. Bila bola tidak dikembalikan, jumlahnya berkurang.'],
  'PM|Fungsi dan grafik': [3, 'Setiap titik pada kurva memasangkan waktu dengan tinggi.', 'Samakan fungsi dengan tinggi yang ditanyakan. Manfaatkan sifat simetris kurva kuadrat.'],
  'PM|Skala dan bangun': [2, 'Bangun yang tidak beraturan bisa dilengkapi menjadi persegi panjang, lalu dikurangi.', 'Cari panjang sisi yang belum tertulis. Bila panjang dikali k, luas dikali k².'],
  'PM|Interpretasi data': [1, 'Tentukan dahulu bagian dan keseluruhannya.', 'Jumlahkan semua batang yang diperlukan sebelum membandingkan atau menghitung persentase.'],
  'PM|Debit bersih': [1, 'Air masuk dan keluar bersamaan, jadi gunakan debit bersih.', 'Hitung tambahan volume yang masih dibutuhkan, bukan volume akhirnya.', 'Waktu = (volume tujuan − volume awal) ÷ (debit masuk − debit keluar).'],
  'PM|Pembulatan kapasitas': [2, 'Jumlah kendaraan harus bulat dan mencukupi semua orang.', 'Jumlahkan peserta dan pendamping, lalu bulatkan ke atas hasil bagi dengan kapasitas.', 'Kursi kosong = jumlah minibus × kapasitas − jumlah orang.'],
  'PM|Laba setelah biaya tetap': [2, 'Setiap kotak menyumbang margin, yaitu harga jual dikurangi biaya bahan.', 'Total margin harus menutup biaya sewa sekaligus target laba.', 'Bagi (sewa + target laba) dengan margin per kotak, lalu bulatkan ke atas.'],
  'PM|Konversi satuan dan kemasan': [2, 'Soal ini berjalan bertahap: volume minuman, volume sirup, lalu jumlah botol.', 'Sirup hanya seperlima dari volume minuman akhir.', 'Bagi volume sirup dengan isi satu botol. Bila ada sisa, tetap perlu satu botol lagi.'],
  'PM|Model pasangan dalam kompetisi': [2, 'Setiap pasangan tim bertemu tepat satu kali.', 'Banyak pertandingan dari n tim adalah n(n − 1)/2.', 'Kelompokkan pertandingan per sepuluh, bulatkan ke atas, lalu kalikan tiga bola.'],
  'PM|Diskon bertingkat': [1, 'Potongan kedua dihitung dari harga setelah potongan pertama.', 'Kalikan harga dengan sisa persentase tiap tahap. Jangan menjumlahkan kedua persentase.', 'Yang ditanyakan adalah penghematan, yaitu harga awal dikurangi harga akhir.'],
  'PM|Titik impas dua tarif': [3, 'Paket A mahal di awal tetapi lebih hemat per halaman.', 'Cari jumlah halaman saat kedua biaya sama: selisih biaya awal ÷ selisih tarif per halaman.', 'Pada titik impas biayanya masih sama. Paket A baru lebih murah pada bilangan bulat setelah titik itu.'],
  'PM|Kecepatan rata-rata': [2, 'Kecepatan rata-rata adalah jarak total dibagi waktu total.', 'Durasi kedua bagian berbeda, jadi jangan merata-ratakan dua kecepatan begitu saja.', 'Bobot tiap kecepatan adalah durasinya: (v₁t₁ + v₂t₂)/(t₁ + t₂). Satuan menitnya saling menghilangkan.'],
  'PM|Persentase bertahap': [1, 'Ada dua kelompok yang lolos: langsung lolos dan lolos setelah diperbaiki.', 'Hitung unit yang gagal pada tahap pertama, lalu ambil setengahnya.', 'Jumlahkan unit yang langsung lolos dengan unit yang berhasil diperbaiki.'],
  'PM|Kebutuhan material berdasarkan luas': [1, 'Banyak ubin = luas lantai ÷ luas satu ubin.', 'Samakan satuan terlebih dahulu. Lantai dalam meter, ubin dalam sentimeter.', 'Satu meter persegi sama dengan 10.000 cm². Bila hasil bagi tidak bulat, bulatkan ke atas.'],
  'PM|Target proporsi kumulatif': [2, 'Target separuh berlaku untuk gabungan pelanggan lama dan baru.', 'Hitung setengah dari seluruh pelanggan, lalu bandingkan dengan pengguna digital saat ini.', 'Kekurangannya adalah jawaban. Bila target sudah tercapai, tidak perlu tambahan.'],
  'PM|Optimasi alokasi ruang': [3, 'Kapasitas aman palet lebih kecil daripada kapasitas penuhnya.', 'Kurangi slot pengaman, lalu cari sisa ruang gudang setelah sebanyak mungkin palet penuh masuk.', 'Kotak yang tidak tertampung = isi satu palet aman − sisa ruang gudang.'],

  // Penalaran Umum: kuantitatif
  'PU|Laju gabungan': [1, 'Kedua mesin bekerja dengan durasi yang berbeda.', 'Tentukan lama kerja masing-masing mesin terlebih dahulu.', 'Mesin B bekerja selama kedua rentang waktu. Jumlahkan hasil laju × waktu tiap mesin.'],
  'PU|Persentase bertingkat': [1, 'Persentase kedua dihitung dari harga yang sudah berubah.', 'Ubah tiap persentase menjadi pengali, lalu kalikan berurutan.', 'Naik p% berarti dikali (100 + p)/100. Turun q% berarti dikali (100 − q)/100.'],
  'PU|Proporsi campuran': [2, 'Hanya air yang ditambahkan, jadi volume sari buah tidak berubah.', 'Hitung volume sari buah dari campuran awal.', 'Jika sari buah menjadi seperlima, volume akhir adalah lima kali sari buah. Bandingkan dengan volume awal.'],
  'PU|Himpunan': [1, 'Siswa yang mengikuti kedua kelas terhitung dua kali.', 'Kurangi jumlah siswa dengan yang tidak mengikuti keduanya untuk memperoleh gabungan.', 'Irisan = kelas desain + kelas musik − gabungan.'],
  'PU|Rata-rata gabungan': [1, 'Kelompok yang lebih besar memberi pengaruh lebih besar.', 'Ubah tiap rata-rata menjadi jumlah skor kelompok.', 'Jumlahkan skor kedua kelompok, lalu bagi dengan seluruh anggota.'],
  'PU|Selisih bertingkat': [1, 'Perhatikan selisih antarsuku, bukan sukunya langsung.', 'Tulis semua selisih, lalu cari selisih berikutnya.', 'Tambahkan 3 pada selisih terakhir, kemudian jumlahkan dengan suku terakhir.'],
  'PU|Proporsi kerja': [3, 'Total pekerjaan bisa dinyatakan dalam hari-orang.', 'Hitung sisa hari-orang setelah masa kerja bersama, lalu bagi dengan banyak pekerja yang tersisa.', 'Sembilan pekerja berkurang tiga. Jangan lupa mengubah jawaban ke satuan setengah hari.'],
  'PU|Perbandingan': [2, 'Uang yang dipindahkan mengurangi A sekaligus menambah B.', 'Karena akhirnya sama, selisih awal besarnya dua kali uang yang dipindahkan.', 'Samakan selisih awal dengan selisih bagian pada perbandingan, lalu cari nilai satu bagian.'],
  'PU|Laba bersih': [2, 'Laba bersih adalah total margin dikurangi biaya tetap.', 'Hitung margin per buah untuk pin dan kartu secara terpisah.', 'Kalikan tiap margin dengan jumlah terjual, jumlahkan, lalu kurangi biaya tetap.'],
  'PU|Konversi satuan': [2, 'Skala mengubah jarak di peta menjadi jarak sebenarnya.', 'Pada skala 1 : 25.000, setiap 4 cm mewakili 1 km.', 'Waktu dalam menit = jarak (km) ÷ kecepatan (km/jam) × 60.'],
  'PU|Laju relatif': [3, 'Mobil kedua mengejar jarak yang sudah ditempuh mobil pertama.', 'Gunakan selisih kecepatan sebagai laju pengejaran.', 'Waktu mengejar = kecepatan mobil pertama × waktu tunda ÷ selisih kecepatan.'],
  'PU|Titik impas': [1, 'Biaya awal paket A diimbangi oleh tarif per lembar yang lebih murah.', 'Hitung selisih tarif per lembar kedua paket.', 'Bagi biaya awal dengan selisih tarif per lembar.'],

  'PU|Membaca diagram': [1, 'Baca judul, satuan, dan nilai pada setiap bagian diagram terlebih dahulu.', 'Untuk persentase perubahan, bagi selisihnya dengan nilai awal, bukan nilai akhir.'],
  'PU|Membaca tabel': [2, 'Hubungkan kolom yang diperlukan. Tidak semua angka tersedia langsung.', 'Laba total = (harga jual − harga beli) × jumlah terjual. Hitung untuk setiap baris.'],
  'PU|Kecukupan data': [3, 'Yang dinilai adalah cukup atau tidaknya informasi, bukan besar jawabannya.', 'Uji pernyataan (1) sendiri, lalu (2) sendiri. Gabungkan hanya bila keduanya belum cukup.'],
  'PU|Pola gambar': [1, 'Hitung banyak unsur pada setiap pola, lalu lihat selisihnya.', 'Hubungkan banyak unsur dengan nomor pola, bukan hanya dengan pola sebelumnya.'],

  // Penalaran Umum: deduktif
  'PU|Kontraposisi': [2, 'Rangkaian “jika … maka …” dapat dibaca terbalik melalui kontraposisi.', 'Jika akibat terakhir tidak terjadi, telusuri mundur ke sebab pertama.'],
  'PU|Silogisme kategori': [2, 'Hubungkan dua pernyataan melalui kelompok yang muncul pada keduanya.', 'Gambarkan lingkaran untuk tiap kelompok, lalu lihat mana yang pasti terpisah.'],
  'PU|Urutan sebagian': [1, 'Setiap keterangan memberi urutan untuk dua hal saja.', 'Tulis semua hubungan dalam satu garis. Tandai pasangan yang urutannya tidak diketahui.'],
  'PU|Disjungsi eksklusif': [1, 'Tepat satu dari dua kemungkinan berlaku.', 'Cari keterangan yang menggugurkan salah satu kemungkinan.'],
  'PU|Syarat perlu': [3, '“Hanya jika” menyatakan syarat perlu, bukan jaminan.', 'Bedakan dua arah: dari hasil ke syarat, dan dari syarat ke hasil. Hanya satu arah yang pasti.'],
  'PU|Negasi kuantor': [2, 'Ingkaran “semua” dan ingkaran “ada” berbeda bentuknya.', 'Pikirkan keadaan paling sederhana yang cukup untuk membuat pernyataan itu salah.'],
  'PU|Pilihan konsisten': [2, 'Mulailah dari syarat yang sudah pasti.', 'Uji pasangan yang tersisa terhadap setiap aturan dan coret yang melanggar.'],
  'PU|Implikasi bercabang': [1, 'Sebab sudah terjadi, jadi sedikitnya satu akibat harus terjadi.', 'Lihat cabang mana yang sudah dinyatakan tidak terjadi.'],
  'PU|Tepat satu benar': [3, 'Uji setiap lokasi sebagai pengandaian.', 'Untuk tiap lokasi, hitung berapa tulisan yang menjadi benar. Bisa jadi lebih dari satu lokasi memenuhi.'],
  'PU|Simpulan eksistensial': [3, 'Kata “beberapa” menjamin ada anggota yang memenuhi.', 'Ikuti anggota itu dan kumpulkan semua sifat yang pasti dimilikinya.'],
  'PU|Aturan posisi': [2, 'Isi dahulu posisi yang sudah pasti.', 'Pasangan yang harus berdampingan memerlukan dua tempat kosong berurutan.'],
  'PU|Irisan kelompok': [3, 'Yang dicari adalah pernyataan yang belum tentu benar.', 'Dua kelompok yang memiliki sifat sama belum tentu memiliki anggota yang sama.'],

  // Penalaran Umum: induktif
  'PU|Bias seleksi': [2, 'Periksa siapa yang berpeluang ikut menjawab survei.', 'Bandingkan kelompok responden dengan kelompok yang ingin digambarkan.'],
  'PU|Penjelasan alternatif': [2, 'Dua hal yang terjadi bersamaan belum tentu sebab-akibat.', 'Cari kejadian lain pada waktu yang sama yang juga bisa menghasilkan perubahan itu.'],
  'PU|Bukti pembanding': [2, 'Pengujian yang kuat memerlukan kelompok pembanding.', 'Cari rancangan yang menyamakan waktu dan keadaan, serta tidak memilih kelompok berdasarkan selera.'],
  'PU|Generalisasi terbatas': [2, 'Simpulan tidak boleh lebih luas daripada datanya.', 'Hindari pilihan yang mencakup kelompok yang tidak diamati atau menyatakan sebab-akibat.'],
  'PU|Membedakan prediksi': [3, 'Bukti terbaik adalah yang diprediksi berbeda oleh kedua dugaan.', 'Cari keadaan ketika satu dugaan meramalkan suatu hasil, sedangkan dugaan lain tidak.'],
  'PU|Analogi': [2, 'Analogi kuat bila mekanisme masalahnya sama.', 'Rumuskan penyebab atau urutan peristiwa pada keadaan pertama, lalu cari yang sama pada keadaan kedua.'],
  'PU|Variabel tersembunyi': [2, 'Mungkin ada faktor ketiga yang memengaruhi keduanya.', 'Cari hal yang dapat memengaruhi kedua keadaan sekaligus.'],
  'PU|Memperkuat hipotesis': [2, 'Dugaan menguat bila hanya satu faktor yang berubah.', 'Cari hasil yang membedakan faktor yang diduga sambil menjaga hal lain tetap sama.'],
  'PU|Ukuran keberhasilan': [2, 'Angka yang mudah dicatat belum tentu mengukur tujuan yang sebenarnya.', 'Tentukan tujuan yang diklaim, lalu cari data yang mengukurnya secara langsung.'],
  'PU|Menilai pembanding': [1, 'Perhatikan perbedaan kedua kelompok sebelum perlakuan diberikan.', 'Tanyakan apakah selisihnya bisa muncul meskipun kedua kelompok diperlakukan sama.'],
  'PU|Informasi tambahan': [2, 'Jumlah total saja belum cukup untuk membandingkan dua keadaan.', 'Cari angka pembagi yang mengubah total menjadi rata-rata atau proporsi.'],
  'PU|Menemukan pengecualian': [1, 'Perhatikan kata “setiap kali”.', 'Satu contoh cukup, asalkan syaratnya terpenuhi tetapi akibatnya tidak terjadi.']
};

// Untuk soal bacaan: [pola nama konsep, tingkat, petunjuk 1, petunjuk 2]. Pola pertama yang cocok dipakai.
const FAMILY_HINTS = [
  [/^Pola kalimat/, 2, 'Soal ini menguji susunan fungsi kalimat: subjek, predikat, objek, dan keterangan.', 'Tandai fungsi setiap bagian kalimat acuan, lalu cari kalimat dengan urutan fungsi yang sama.'],
  [/^Penguraian bahasa/, 2, 'Bandingkan dua contoh yang hanya berbeda pada satu bagian.', 'Cocokkan kata yang berulang dengan arti yang berulang, lalu perhatikan urutan katanya.'],
  [/baku|^Tanda|^Penulisan|imbuhan/, 1, 'Soal ini menguji kaidah ejaan atau pembentukan kata.', 'Baca kalimat perlahan. Periksa bentuk kata dasar, imbuhan, dan jeda antarbagian kalimat.'],
  [/rujukan/i, 1, 'Soal ini menanyakan hal yang ditunjuk oleh suatu kata.', 'Lihat kalimat tepat sebelum kata itu, lalu ganti katanya dengan tiap pilihan dan periksa maknanya.'],
  [/tokoh|sudut pandang|perspektif|^Sikap|^Nada|motif/i, 2, 'Perhatikan siapa yang berbicara atau bertindak dan bagaimana sikapnya.', 'Cari tindakan atau pilihan kata yang menunjukkan sikap itu. Hindari pilihan yang terlalu ekstrem.'],
  [/^Makna(?! perubahan)|^Padanan|setara|^Kelas makna|^Hubungan (makna|kata)$|kiasan|figuratif/i, 2, 'Makna kata ditentukan oleh kalimat di sekitarnya.', 'Tutup kata itu, tebak maknanya dari konteks, lalu cari pilihan yang paling dekat.'],
  [/analogi|^Penerapan|^Aplikasi|^Membandingkan/i, 2, 'Soal ini meminta pola yang sama diterapkan pada keadaan lain.', 'Rumuskan dahulu hubungan atau prinsip dalam bacaan dengan satu kalimat pendek.'],
  [/bukti|hipotesis|variabel|desain|rancangan|metode|evaluasi|verifikasi|standarisasi|pengujian|pemilihan (data|indikator)|sumber|membedakan|asumsi|fakta dan tafsir|agregat|belum diketahui|dukungan/i, 3, 'Soal ini menilai hubungan antara bukti dan klaim.', 'Tentukan klaimnya dengan tepat, lalu tanyakan data apa yang langsung menguji klaim itu.'],
  [/^Gagasan utama|^Kalimat inti|judul|^Ringkasan|^Persamaan gagasan/i, 1, 'Cari hal yang dibahas oleh seluruh bagian teks.', 'Singkirkan pilihan yang hanya memuat satu rincian atau melampaui isi teks.'],
  [/^Fungsi|^Peran|^Tujuan|perubahan pertanyaan/i, 2, 'Soal ini menanyakan peran suatu bagian, bukan isinya.', 'Bayangkan bagian itu dihapus. Apa yang hilang dari alur pembahasan?'],
  [/^Relasi|^Hubungan|konjungsi|hubung/i, 2, 'Soal ini menguji hubungan antargagasan.', 'Tentukan apakah hubungannya sebab, pertentangan, tambahan, syarat, atau urutan waktu.'],
  [/proporsi|angka|^Membaca data/i, 1, 'Soal ini meminta angka dalam bacaan dibaca atau dibandingkan.', 'Catat angka yang diperlukan beserta satuannya, lalu tentukan pembandingnya sebelum menghitung.'],
  [/tersurat|^Detail naratif|^Membaca/i, 1, 'Jawabannya tertulis dalam bacaan.', 'Temukan kalimat yang memuat kata kunci pertanyaan, lalu cocokkan setiap unsur pilihan.'],
  [/inferensi|^Implikasi|simpulan|generalisasi|^Batas|cakupan|tersirat|interpretasi|reflektif/i, 2, 'Soal ini meminta simpulan yang didukung bacaan.', 'Waspadai kata seperti “semua”, “selalu”, dan “pasti”. Pilih yang tidak melebihi bukti.'],
  [/kehematan|kesejajaran|sejajar|variasi|gabung|perbaikan|penyuntingan|diksi|pilihan kata/i, 2, 'Soal ini menguji kalimat yang jelas dan efektif.', 'Cari unsur yang berulang, tidak sejajar, atau mengubah makna awal.'],
  [/kepaduan|kohesi|penempatan|urutan waktu|pelengkap|rincian/i, 2, 'Soal ini menguji keterpaduan antarkalimat.', 'Baca kalimat sebelum dan sesudahnya. Pastikan topik dan urutannya bersambung.']
];

const LEVELS = { 1: 'Dasar', 2: 'Menengah', 3: 'Lanjut' };

/** Data petunjuk untuk satu soal: { level, steps: [teks1, teks2, teks3 | null] }. */
function conceptHints(id) {
  const item = BANK[id], own = CONCEPT_HINTS[item.sub + '|' + item.concept];
  if (own) return { level: own[0], steps: [own[1], own[2], own[3] || null] };
  const family = FAMILY_HINTS.find(f => f[0].test(item.concept));
  return family
    ? { level: family[1], steps: [family[2], family[3], null] }
    : { level: 2, steps: ['Konsep yang diuji: ' + item.concept + '.', 'Tandai kata kunci pertanyaan, lalu cari bagian bacaan yang membahasnya.', null] };
}

/** Petunjuk konsep, disesuaikan untuk soal benar/salah dan soal nomor kalimat yang tidak punya pilihan untuk disingkirkan. */
function hintsFor(id) {
  const item = BANK[id], { level, steps } = conceptHints(id);
  if (!item.tf && !item.numeric) return { level, steps };
  let [one, two, three] = steps;
  if (item.clue) three = item.clue;
  if (/pilihan/i.test(two)) two = item.tf ? 'Nilai setiap pernyataan secara terpisah, lalu cari bagian soal yang mendukung atau membantahnya.' : 'Periksa kalimat satu per satu dan catat nomor yang mencurigakan.';
  if (!three && item.tf) { const j = id % item.tf.length; three = 'Pernyataan ' + (j + 1) + ' bernilai ' + (item.key[j] === 'B' ? 'Benar' : 'Salah') + '. Periksa dua pernyataan lainnya.'; }
  if (!three && item.numeric) { const k = Number(item.opts[item.key]), other = k > 2 ? k - 2 : k + 2; three = 'Jawabannya adalah nomor ' + Math.min(k, other) + ' atau ' + Math.max(k, other) + '.'; }
  return { level, steps: [one, two, three] };
}

/** Dua pilihan salah yang disingkirkan pada petunjuk ketiga. Selalu sama untuk soal yang sama. */
function eliminated(id) {
  const item = BANK[id], wrong = item.opts.map((_, j) => j).filter(j => j !== item.key), start = id % wrong.length;
  return [wrong[start], wrong[(start + 1) % wrong.length]];
}
