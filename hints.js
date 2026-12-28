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

/*
 * Petunjuk kedua khusus untuk soal bacaan: "nomor soal|petunjuk". Petunjuk konsep di atas berlaku untuk banyak soal,
 * sedangkan baris ini menunjuk bagian yang perlu dibaca pada satu soal tertentu tanpa menyebut jawabannya.
 */
const QUESTION_HINTS = new Map(`0|Jangkar kapal menahan posisi. Dalam teks, apa yang “ditahan” oleh angka kemarin ketika pedagang mulai menawar?
1|Lihat keterangan angka yang disebut tepat sebelumnya. Harga apa, dan dari hari apa?
2|Bandingkan nada kalimat terakhir dengan kalimat sebelumnya. Apakah ia menambah pujian atau memberi syarat?
3|Pikirkan mengapa harga lama bisa kurang berguna ketika cuaca dan tangkapan berubah.
4|Pilih yang memuat dua sisi sekaligus: manfaat papan harga dan batasnya.
5|Pupuk membuat tanaman tumbuh. Apa yang tumbuh di sini, dan lewat kebiasaan apa?
6|Cari dua kata kerja yang objeknya sama, tetapi satu menambah dan satu mengurangi.
7|Baca kalimat sesudahnya. Apa yang bisa dilakukan warga terhadap buku itu?
8|Tanyakan: apakah kejadian sesudah “apabila” sudah pasti terjadi, atau baru kemungkinan?
9|Peringatan teks menyangkut catatan yang terlambat. Cari kejadian yang memuat masalah itu berulang kali.
10|Hubungkan “ringan” dengan tanjakan dan pesepeda, bukan dengan berat benda.
11|Akhiran “-nya” menunjuk jalan. Apa yang dilakukan orang terhadap jalan itu?
12|Kalimat itu menyebut kebutuhan pemula. Tanyakan pernyataan mana yang didukung olehnya.
13|“Fokus” adalah hal yang diperhatikan. Apa yang terjadi padanya bila digeser?
14|Tanjakan adalah bagian jalan dengan ciri tertentu. Cari pasangan bagian dan keseluruhan yang serupa.
15|Kalimat membahas dua benda yang disebut dengan nama warna sama tetapi tampak berbeda.
16|Bayangkan pembeli dan penjual memakai istilah berbeda. Apa gunanya melihat kain yang sama?
17|Jembatan menghubungkan dua sisi. Siapa dua sisi itu, dan apa yang perlu disamakan?
18|Tandai kalimat yang berisi kesulitan dan kalimat yang berisi tindakan.
19|Rumuskan prinsipnya dahulu: istilah yang kabur dijelaskan dengan contoh nyata.
20|Dua kata itu sama-sama memperkenalkan tujuan. Cukup satu yang dipakai.
21|Bayangkan kegiatannya secara nyata. Apa yang harus selesai sebelum bibit dipindahkan?
22|Kalimat (4) membahas perbandingan pertumbuhan. Cari kegiatan yang menghasilkan ukuran pertumbuhan.
23|Ingat pasangan kata benda dan kata sifatnya: yang satu berakhiran “-ik”, yang lain “praktis”.
24|Tanyakan untuk apa tanggal semai dicatat. Judul harus memuat kegiatan dan tujuannya.
25|Cari batas antara anak kalimat yang diawali penanda waktu dan induk kalimatnya.
26|Lihat dua kata kerja sebelumnya. Imbuhan apa yang dipakai keduanya?
27|Tentukan siapa yang menyimpan. Jadikan pelaku itu subjek dan pertahankan bendanya sebagai objek.
28|Cari kata untuk benda yang tampak keras tetapi mudah patah.
29|“Pemeriksaan itu” harus muncul setelah kegiatan memeriksa disebut.
30|Tentukan apakah kalimat (3) menyatakan alasan, pertentangan, atau langkah berikutnya.
31|Kedua kata itu bermakna sama. Hapus salah satunya.
32|Buang keterangan waktu, tempat, dan tujuan. Sisakan siapa melakukan apa.
33|Teks berjalan dari jadwal sementara ke pemeriksaan. Tahap apa yang wajar datang sesudahnya?
34|Perhatikan apakah “ulang” menjadi imbuhan atau kata tersendiri yang menerangkan kata kerja.
35|Cari versi dengan pelaku yang jelas di depan dan kata kerja aktif, tanpa kata berlebih.
36|Kalimat diawali keterangan tujuan. Koma diletakkan tepat di akhir keterangan itu, sebelum subjek.
37|Dua kata kerja tidak bisa langsung berdempetan. Tambahkan penanda tujuan di antara keduanya.
38|Periksa apakah gabungan itu masih menyebut sumber air, tempatnya, tujuannya, dan waktunya.
39|Cari kata penunjuk yang dipakai untuk benda yang sudah pernah disebut.
40|Baca keterangan pengunjung sendiri. Apa yang ingin mereka lihat dari tempat duduk itu?
41|Setelah cahaya disamakan, apakah pilihan kursi berubah? Simpulkan secukupnya, jangan berlebihan.
42|Alasan yang diuji berkaitan dengan melihat bus. Ubah hal itu saja, lalu amati pilihan kursinya.
43|“Beberapa” tidak sama dengan “semua”. Apa akibatnya bagi luas simpulan?
44|Teks menyelidiki alasan di balik suatu kebiasaan. Cari judul yang memuat pertanyaan itu.
45|Bandingkan pengiriman pertama dan kedua. Catat semua yang berbeda, bukan hanya penutupnya.
46|Bila jalan yang dilalui berbeda, apa lagi yang bisa memecahkan gelas?
47|Pada perbandingan yang adil, hanya jenis penutup yang berbeda. Periksa apa lagi yang masih berbeda pada tiap pilihan.
48|Pilih yang tertulis sebagai hasil hitungan, bukan penjelasan penyebabnya.
49|Tingkat kerusakan adalah pecah dibagi sesuatu. Angka pembagi apa yang belum ada?
50|Perhatikan ucapan nenek tentang bunyi lama dan siapa yang diingatnya.
51|Telinga dipakai untuk mendengar. Apa yang biasanya terdengar dari jam itu dahulu?
52|Bandingkan yang diharapkan Sari di awal dengan yang ia simpan di akhir.
53|Siapa yang langkahnya disebut, dan indra apa yang menghubungkannya dengan jam?
54|Cari rincian yang memperlihatkan pikiran atau harapan, bukan tindakan yang terlihat orang lain.
55|Bandingkan hal yang dihitung dengan hal yang disimpulkan. Mana yang lebih luas?
56|Pilih yang benar-benar dicatat selama uji coba, tanpa kata “semua” atau “pasti”.
57|Sayur melewati beberapa tahap. Tahap mana yang ada dalam catatan koperasi?
58|Peti dipakai berkali-kali. Bagaimana cara membandingkannya dengan kantong sekali pakai?
59|Ia meminta data tambahan sebelum menyimpulkan. Sikap apa yang tampak dari permintaan itu?
60|Lihat jam dan hari pada amplop. Bagaimana keduanya bisa memengaruhi jumlah lapak yang terlihat?
61|Label yang baik hanya menyebut yang tampak di foto dan keadaan saat dipotret.
62|Dua foto hanya memperlihatkan dua saat. Data seperti apa yang bisa menunjukkan perubahan dari waktu ke waktu?
63|Pisahkan yang sama dari yang berbeda pada kedua foto.
64|Kurator mengubah keterangan, bukan membuang fotonya. Apa artinya bagi sumber yang terbatas?
65|Lani mengamati satu parit. Apa yang ditunjukkan pengamatan di tempat lain?
66|Pintu air dapat mengalihkan aliran. Jadi, keringnya parit bisa memiliki berapa macam penyebab?
67|Aliran bisa berubah sepanjang hari. Apa yang dicegah dengan mencatat pada jam yang sama?
68|Bedakan yang dilihat Lani sendiri dari pendapatnya tentang seluruh kampung.
69|Perhatikan kapan parit berhenti mengalir. Jadwal apa yang bertepatan dengannya?
70|Aturan hanya menghitung waktu menyeberang. Siapa yang tetap gagal, dan mengapa?
71|Cari angka detik yang ditambahkan pada paragraf kedua. Untuk apa detik itu diberikan?
72|Ada dua waktu berbeda: sebelum melangkah dan selama menyeberang.
73|Tim menyalahkan waktu persiapan. Temuan apa yang menunjukkan bahwa persiapan bukan masalahnya?
74|Memutar kereta bayi terjadi sebelum atau sesudah mulai menyeberang?
75|Pilih simpulan yang hanya berbicara tentang tempat dan orang yang diamati.
76|Teks A memakai peti kosong sebagai tanda keberhasilan. Apa keberatan Teks B terhadap tanda itu?
77|Cari kapan petani menerima salinan pesanan, sebelum dan sesudah perubahan.
78|Baca tiga kemungkinan nasib hasil panen yang disebut di Teks B.
79|Keberatan Teks B adalah peti kosong tidak menjelaskan nasib isinya. Catatan mana yang menjelaskannya?
80|Cari pernyataan yang tidak ditolak Teks B, walaupun Teks B menambahkan kemungkinan lain.
81|Bukti penjualan menghapus kemungkinan lain yang mana?
82|Bandingkan sikap Hana terhadap kawat di awal dan di akhir cerita.
83|Kawat menghadap dinding berarti tidak terlihat. Mengapa ia tidak ingin orang melihatnya?
84|Tanda pensil menunjukkan tinggi badan seorang anak. Apa hubungannya dengan lamanya waktu?
85|Label pertama berhenti pada pembuatan mangkuk. Bagian kisah mana yang belum ditulis?
86|Perhatikan cara bibi berbicara: panjang dan emosional, atau singkat dan apa adanya?
87|Cari tindakan yang membalik keputusan awal untuk menyembunyikan kawat.
88|Yang berubah lebih dahulu adalah cara mencatat. Apa akibatnya bagi tanggal yang tercatat?
89|Jika tidak ada yang mendengarkan pada awal musim, apakah suara burung akan tercatat?
90|Perhatikan kata “earliest recorded”. Angka itu membandingkan catatan yang mana?
91|Tanyakan apa yang disamakan ketika hanya tanggal dan tempat yang sama dipakai.
92|Perbandingan yang lebih adil memperkuat dugaan, tetapi apakah sudah membuktikan penyebabnya?
93|Cari kata benda jamak yang dibahas pada kalimat sebelumnya.
94|Kedua kelompok sama baiknya pada rute biasa. Kapan perbedaannya muncul?
95|Cari hal yang ada pada kedua lembar petunjuk, bukan hanya pada denah.
96|Denah memperlihatkan letak tempat satu sama lain. Apa gunanya ketika satu jalan ditutup?
97|Siswa yang datang lebih awal mungkin berbeda dari yang terlambat. Apa akibatnya bila tidak diselang-seling?
98|Pesertanya siswa baru. Apa yang mungkin sudah dimiliki staf lama?
99|Keadaan apa yang membuat perbedaan kedua kelompok terlihat?
100|Bagi jumlah kemasan dengan jumlah perbaikan untuk setiap penawaran.
101|Pelanggan dan pemilik menilai dengan tujuan berbeda. Angka apa yang lebih besar pada L?
102|Periksa setiap pertanyaan: apakah angka yang diperlukan ada di teks? Perhatikan uang.
103|Ukuran pemilik adalah bahan yang dipakai dibagi hasil kerja. Cari bentuk “per” yang sama.
104|Kata itu muncul ketika teks membahas dasar untuk memilih penawaran.
105|Setiap penawaran dijalankan pada minggu yang berbeda. Apa lagi yang mungkin berbeda antarminggu?
2290|Data hanya berasal dari titik yang diukur. Pilih simpulan yang tidak melampaui titik itu.
2291|Bandingkan sisi jalan yang diukur di Anggrek dan di Kenanga.
2292|Alat yang tepat masih bisa ditempatkan di titik yang kurang mewakili. Apa yang dipisahkan penulis?
2293|Angka dari beberapa titik dipakai untuk menggambarkan apa?
2294|Relawan khawatir satu sisi terlewat. Temuan apa yang menunjukkan bahwa sisi itu memang penting?
2295|Bandingkan arti obeng di awal dengan kursi di akhir.
2296|Jika ponsel sudah memberi waktu, mengapa Ayah masih menoleh ke jam?
2297|Apa yang terjadi setelah kursi itu tersedia dan Ayah duduk?
2298|Pelanggan datang untuk mendengar bunyi itu. Apa yang dijelaskannya tentang perasaan Ayah?
2299|Susun tindakan Lila menurut urutannya: mengambil obeng, menahan diri, lalu apa?
2300|Perhatikan perubahan katalog dan rak. Apa akibatnya bagi siswa yang mencari buku?
2301|Pinjaman di meja naik, tetapi bagaimana dengan buku di tempat lain?
2302|Meja pamer memperlihatkan sampul dan isi. Siapa yang memilih buku dengan cara itu?
2303|Hitung berapa hal yang berubah pada waktu yang sama.
2304|Pertanyaannya tentang jumlah keseluruhan. Data harus mencakup meja dan apa lagi, serta kapan?
2305|Hitung hasil total dan hasil per tanaman untuk setiap petak. Apakah urutannya sama?
2306|Pesanan membutuhkan kilogram yang benar-benar ada. Jumlahkan hasil kedua petak.
2307|Dari mana angka 30 berasal? Hitung hasil per tanaman di petak kedua.
2308|Tanaman di dekat air mungkin tumbuh lebih baik. Apa artinya bagi penjelasan tentang tata tanam?
2309|Guru tidak memihak satu ukuran. Apa yang ia tanyakan sebelum memilih?
2310|Pengelola membahas isi tulisan. Penjaga membahas siapa yang membacanya. Rumuskan bedanya.
2311|Petunjuknya sama, tetapi pembacanya berbeda. Apa yang sudah diketahui pedagang lama?
2312|Sebelum mengikuti arah, apa yang harus diketahui seseorang tentang dirinya di denah?
2313|Yang tercatat adalah jumlah pertanyaan. Hindari simpulan tentang semua pengunjung.
2314|Penjaga ingin informasi tetap benar dan bisa dipakai pendatang baru. Cari contoh yang memenuhi keduanya.
2315|Periksa tanggal kedua foto. Apakah urutannya sesuai dengan kesan dari judul?
2316|Bandingkan pertanyaan lama dan baru. Mana yang langsung menganggap ada kemunduran?
2317|Tren memerlukan pengamatan berulang, tempat tetap, dan cara mengukur yang sama.
2318|Foto hanya menunjukkan tampilan pada dua saat. Hindari klaim tentang penyebab.
2319|Tanggal dan cuaca bukan bagian dari gambarnya. Apa yang ditambahkannya bagi pembaca?
2320|Yang dipugar adalah bangunan lama. Apa yang dijaga ketika bangunan seperti itu diperbaiki?
2321|Bandingkan hal yang diperhatikan orang dengan hal yang disebut sesudah “padahal”.
2322|Cari bentuk fisik pada kalimat (3) yang bisa disebut lekukan.
2323|Uji setiap pilihan dengan kalimat “ambang pintu, daun jendela, dan kusen adalah …”.
2324|Cari hal yang dihubungkan oleh semua kalimat: label, ruang sempit, dan arti kata “lokal”.
2325|Ruang pada label sempit. Apa yang harus dilakukan pada informasinya?
2326|Perhatikan daftar desa, kabupaten, dan negara. Apa yang ditunjukkan daftar itu tentang batas “lokal”?
2327|Kalimat (3) menuntut kecermatan memilih kata. Apa peran contoh pada kalimat (4)?
2328|Baca kalimat (2) dan (3). Apa yang sengaja dibuat tidak sama dengan kenyataan?
2329|Pembuat peta memilih informasi tertentu. Agar pembaca melakukan apa terhadapnya?
2330|Peta jalur menunjukkan urutan. Cari gambar lain yang juga menunjukkan urutan.
2331|Apakah jarak pada gambar dibuat sesuai ukuran sebenarnya?
2332|Jika diam memiliki banyak alasan, seberapa kuat tafsir “diam berarti setuju”?
2333|Lihat dua anggota yang sama-sama diam. Apa yang membedakan mereka?
2334|Ruang di sini bukan tempat. Apa yang diharapkan pemimpin rapat dari peserta?
2335|Penulis memberi beberapa penjelasan lain untuk diam. Apakah itu mendukung atau meragukan tafsirnya?
2336|Perhatikan posisi penonton pada setiap kalimat.
2337|Cari kata “gerak” pada kalimat sebelumnya. Gerak siapa?
2338|Pertunjukannya sama, tetapi yang terlihat berbeda. Apa penyebabnya?
2339|Imbuhan per-…-an di sini menyatakan proses. Proses apa yang dilakukan penonton?
2340|Temukan akhir anak kalimat waktu, sebelum subjek induk kalimat.
2341|“Agar” dan “supaya” bermakna sama. Periksa juga apakah “memastikan” masih memerlukan keduanya.
2342|Kalimat (4) menyebut komunikasi antarpetugas. Cari kalimat yang menunjukkan cara melakukannya.
2343|Apa yang diperiksa dari tribun jauh? Judul perlu menyebut kegiatan dan bendanya.
2344|Cari kalimat yang tidak berkaitan dengan permintaan, pendataan, atau penempatan bangku.
2345|Pastikan yang meminta tetap warga dan yang mendata tetap pengelola.
2346|“Titik” di sini adalah tempat memasang bangku, bukan tanda baca.
2347|“Ada pula” menambahkan contoh. Contoh serupa apa yang harus ada sebelumnya?
2348|“di” sebelum tempat dipisah, sedangkan “di-” sebelum kata kerja digabung. Periksa keduanya.
2349|Letakkan panitia di depan, ganti di- menjadi me-, dan pertahankan penerimanya.
2350|Kehilangan belum tentu terjadi. Cari kata yang menyatakan pengandaian.
2351|Cari kalimat yang menyebut kedua sumber, siapa yang memeriksa, dan tujuannya.
2352|Dua bagian itu bisa berdiri sendiri dan tidak dihubungkan kata penghubung. Tanda apa yang lebih kuat dari koma?
2353|Buang keterangan tempat dan rincian. Tanyakan apa yang dikenai tindakan dan apa tindakannya.
2354|Dua unsur sebelumnya adalah kata kerja aktif. Lanjutkan dengan bentuk yang sama.
2355|Kata dasarnya “aktif”. Perhatikan huruf yang berubah ketika mendapat akhiran.
2356|Teks memuat masalah papan, permintaan rancangan, dan penilaiannya. Judul mana yang mencakup semuanya?
2357|Hubungannya akibat. Jika memakai penghubung antarkalimat, tanda baca sebelum dan sesudahnya ikut berubah.
2358|Kriterianya mudah dibaca. Bagaimana cara mengujinya secara nyata dan adil?
2359|Subjek harus menyebut bagian yang benar-benar memudar. Akibatnya bagi pembaca tetap dipertahankan.
2400|Anggapan itu hanya melihat jumlah penutur. Apa yang terjadi pada ruang pemakaiannya?
2401|Tamu datang sesekali. Seberapa sering bahasa itu dipakai di tempat asalnya?
2402|Kalimat (2) menyebut gagasan umum. Apa yang ditambahkan kalimat (3) padanya?
2403|Bayangkan memakai peta seperti itu di kota asing. Siapa yang paling kesulitan?
2404|Kedua ungkapan muncul setelah pernyataan umum pada kalimat (1). Apakah takarannya jelas?
2405|Sebelum resep dicatat, apa yang harus dilakukan orang yang bingung?
2406|Perhatikan kata “namun”. Masalah sudah selesai, tetapi apa yang ikut terjadi?
2407|Ganti kata itu dalam frasa “serupa peta” dan rasakan apakah artinya masih membandingkan.
2408|Lihat kalimat (4). Apa yang dihitung atau dicatat di sana?
2409|Cahaya remang tidak gelap dan tidak terang. Hubungkan dengan keyakinan terhadap keberhasilan itu.
2410|Kalimat (2) memuat kesan baik. Apakah kalimat (3) mendukung atau membaliknya?
2411|Anggapan apa yang diperiksa dari kalimat pertama sampai terakhir?
2412|Lepaskan imbuhannya: kata dasarnya “gagal”. Apakah hasilnya pelaku, tempat, atau keadaan?
2413|Warga tidak menandai bangunan, tetapi hal lain. Kata apa yang menyatakan penggantian?
2414|Penulis menyebut kekurangan peta, lalu apa yang ia tonjolkan pada akhir teks?
2415|Benda mati tidak berbicara. Apa yang dapat diketahui orang dari hilangnya bunyi?
2416|Tandai yang tidak bisa dan yang bisa dilakukan peta sebelum dan sesudah “akan tetapi”.
2417|Kalimat (5) menghubungkan kesunyian dengan pabrik dan sumur. Apa yang terjadi pada keduanya?
2418|Buat kalimat “bor adalah alat untuk …”, lalu uji pada setiap pasangan dengan urutan yang sama.
2419|Baca kata sesudahnya, yaitu “merawat”. Apakah maksudnya benda atau sikap?
2420|Tanyakan “mengapa?” pada kalimat (3). Apakah kalimat (2) menjawabnya?
2421|Benda apa yang dibahas pada kalimat (2) dan bisa dipinjam?
2422|Lihat tuntutan pada kalimat (4) dan (5). Pilih pernyataan yang tidak memakai kata berlebihan.
2423|Foto banyak, tetapi apakah ingatan otomatis bertambah? Cari kata yang bermakna “dengan sendirinya”.
2424|Surat tanpa alamat ada, tetapi sampai kepada siapa?
2425|Kalimat (3) menyebut masalah. Apa hubungan kebiasaan keluarga dengan masalah itu?
2426|Untuk memilih dua belas foto, apa yang harus dilakukan keluarga terlebih dahulu?
2427|Kalimat (1) menyebut ribuan foto. Hal apa yang ditekankan?
2428|Racun jamur berasal dari alam. Anggapan apa yang dibantahnya?
2429|Dua contoh berlawanan mendukung satu simpulan tentang label “alami”. Apa simpulannya?
2430|Bandingkan contoh pada kalimat (3) dan (4). Apakah arahnya sama?
2431|Vitamin dari buah dan dari pabrik dibandingkan bentuknya. Apa yang sama dan apa yang berbeda?
2432|Kapan lelucon disebut “hidup”? Lihat juga ungkapan tentang tawa pada kalimat (5).
2433|Cari tindakan sebagian penerjemah pada kalimat (4).
2434|Penulis menciptakan naskah. Cari pasangan pencipta dan ciptaannya, bukan pembawa karya.
2435|Pada kalimat (5), ada yang diselamatkan dan ada yang dikorbankan.
2436|Kata ini dipertentangkan dengan “pelanggaran”. Jejak dianggap memberi apa kepada pengelola?
2437|Rumput tidak berbicara. Apa yang tampak pada rumput yang sering diinjak?
2438|Pengelola menunggu jejak sebelum membangun. Kemungkinan mana pada kalimat (3) yang sesuai?
2439|Apa kegunaan yang sama dari trotoar, lorong, dan gang?
2440|Pilih satu bentuk kata kerja untuk ketiga rincian, misalnya semuanya aktif.
2441|Tanyakan apakah kalimat (4) terjadi karena kalimat sebelumnya atau bertentangan dengannya.
2442|Temukan akhir anak kalimat “Setelah …”, sebelum pelaku pada induk kalimat.
2443|Topiknya kebun yang dikelola siswa. Kalimat mana yang membahas hal di luar kebun?
2444|“Para” sudah berarti banyak. Cari bentuk tanpa penanda jamak kedua.
2445|Kalimat (5) membandingkan catatan. Apa kegunaan perbandingan itu?
2446|Judul harus mencakup tempat dan siapa yang mengurusnya, bukan satu rincian.
2447|Kata ini serapan dari bahasa Arab. Ingat ejaannya di KBBI, bukan bunyi yang biasa diucapkan.
2448|Kata dasarnya “periksa”, sebuah kata kerja. Apakah di- di sini menunjukkan tempat?
2449|Cari tiga unsur dengan pola yang sama: ke-…-an diikuti kata benda.
2450|Kemiripan dua naskah baru diketahui sesudah kegiatan apa?
2451|Naskah terbaik dipilih setelah naskah mirip dikeluarkan dan sebelum pengumuman.
2452|Siapa yang mengumumkan? Letakkan pelaku itu di depan kata kerja me-.
2453|“Akibatnya” menunjukkan hubungan sebab dan akibat. Kata hubung apa yang sesuai di dalam satu kalimat?
2454|Unsur pertama diawali kata kerja “memperpendek”. Unsur kedua perlu diawali apa?
2455|Kalimat awal berisi hambatan, kalimat akhir berisi penyelesaian. Cari yang memuat keduanya.
2456|Kata itu menunjukkan urutan. Cari kata lain yang bermakna sesudah itu.
2457|Penutup yang baik kembali ke masalah pada kalimat (3). Bagaimana keadaannya sekarang?
2458|Kata dasarnya diawali k dan diikuti huruf vokal. Apa yang terjadi pada k setelah me-?
2459|“Dikurangi” sudah bermakna dibuat lebih kecil. Bagian mana yang mengulangnya?
2460|Ungkapan penghubung antarkalimat di awal kalimat diikuti tanda apa?
2461|Dua kata itu sama-sama menyatakan pertentangan. Mana yang cukup berdiri sendiri?
2462|Nelayan memakai dua sumber informasi. Judul perlu mencakup keduanya.
2463|Bagian awal kalimat (5) adalah ungkapan penghubung. Koma diletakkan tepat sesudahnya.
2464|“Catatan mingguan itu” harus muncul setelah pencatatan disebut dan sebelum isinya dibahas.
2465|Dusun dikunjungi satu demi satu. Cari kata yang menyatakan urutan giliran.
2466|Hilangkan kata depan yang mengaburkan subjek. Siapa yang harus menunjukkan kartu?
2467|Lihat kalimat (3). Hal apa yang dicatat setiap pekan?
2468|Bubur tidak melakukan tindakan, tetapi dikenai tindakan. Bentuk kata kerja apa yang sesuai?
2469|“Mula-mula” menandai langkah pertama. Mana yang harus terjadi sebelum kertas direndam?
2470|Uji setiap “di”: apakah menunjukkan tempat atau membentuk kata kerja pasif?
2471|Teks menjelaskan urutan dari kertas bekas sampai lembaran baru.
2472|Kata “tidak” memiliki pasangan tetap. Kata apa yang biasa mengikutinya?
2473|Siapa pada kalimat sebelumnya yang memberi arahan dan pantas disebut dengan hormat?
2474|Cari yang mencakup biaya, latihan, dan jumlah anggota sekaligus.
2475|Hitung selisih anggota awal dan akhir. Bedakan “bertambah” dan “menjadi”.
2476|Kata “juga” menunjukkan bahwa kedua syarat berlaku bersama.
2477|Pengumuman mencari calon pemandu. Pertanyaan mana yang mengajak pembaca mendaftar?
2478|Cari kalimat yang merujuk pada dua syarat dan mengantar ke cara mendaftar.
2479|“Adalah” dan “merupakan” berfungsi sama. Pakai salah satu saja.
2480|Angin laut muncul dari selisih suhu darat dan laut. Keadaan mana yang mengecilkan selisih itu?
2481|Kalimat pertama menyebut perbedaan. Apakah kalimat kedua memberi contoh, alasan, atau akibat?
2482|Misalkan pendapatan per malam semula 100. Hitung total sepekan sebelum dan sesudah perubahan.
2483|Yang satu menilai per malam, yang lain menghitung banyak malam. Apa yang berbeda dari cara mereka menilai?
2484|Cari daftar penyebab lain sesudah kata “namun”.
2485|Serangga bisa menyerang satu pohon saja. Apa yang tampak bila banyak pohon dibandingkan?
2486|Jika hampir semua pohon sama, penyebabnya khusus satu pohon atau berlaku luas?
2487|Sebelum “namun”, penulis menyebut kekeringan. Apa yang diingatkannya sesudah itu?
2488|Tekanan rendah menurunkan titik didih. Balikkan hubungan itu untuk tekanan tinggi.
2489|Suhu air mendidih di gunung lebih rendah dan tidak naik oleh api besar. Apa lagi yang bisa ditambah?
2490|Bandingkan suhu mendidih di pegunungan dan di permukaan laut.
2491|Penulis menyebut cara yang tampak masuk akal. Apakah cara itu berhasil?
2492|Bakteri yang peka dipertentangkan dengan yang bertahan. Apa yang terjadi padanya setelah diberi obat?
2493|Ikuti prosesnya: ada yang mati, ada yang bertahan, lalu siapa yang berkembang biak?
2494|Seleksi mengubah susunan, bukan hanya jumlah. Data apa yang menunjukkan bagian tahan obat membesar?
2495|Cari pernyataan yang dibantah bacaan. Perhatikan siapa yang disebut mengalami perubahan.
2496|Di mana pejalan kaki berada, dan apa yang mereka rasakan: permukaan atau udara?
2497|Bandingkan kata “sangat” dengan angka penurunan suhu udara di jalan.
2498|Penguapan memerlukan air. Tempat mana yang menyediakan tanah basah dan tumbuhan?
2499|“Kedua ukuran” merujuk pada dua macam suhu. Apakah perubahannya sama?
2500|Bandingkan kedua uji: musik berbeda, waktu berbeda, dan apa lagi?
2501|Hanya musik yang boleh berbeda. Periksa daftar, waktu, dan cara membagi siswa.
2502|Tiga hal berubah bersamaan. Pilih pernyataan yang hanya melaporkan hasilnya.
2503|Bedakan hal yang diukur dari hal yang harus disamakan sebelum pengukuran.
2504|Cari penjelasan yang mengikuti istilah itu. Apakah yang dihitung uang atau barang?
2505|Bagi setiap kenaikan dengan nilai awalnya, bukan nilai akhirnya.
2506|Semula upah cukup untuk berapa paket? Kalikan banyak paket itu dengan harga baru.
2507|Bandingkan kenaikan upah dengan kenaikan harga. Mana yang lebih cepat?
2508|Kapal apa yang ditangani pedagang itu, dan kapal apa yang tidak ia catat?
2509|Jendela membatasi yang bisa dilihat seseorang dari dalam. Terapkan pada penulis catatan.
2510|Cari sumber yang mencakup semua kapal, bukan sebagian saja.
2511|Bandingkan luas bukti dengan luas simpulan siswa.
2512|Dari mana angka 70 persen berasal, dan apa yang diklaim pejabat?
2513|Klaimnya tentang sampah. Ukuran mana yang paling langsung?
2514|Jika kantong belanja tidak ada, warga memakai apa untuk membuang sampah?
2515|Swalayan mana yang memberikan data? Batasi simpulan pada tempat itu.
2516|Baca ucapan warga. Bagaimana perasaan mereka tentang kerja itu setelah dibayar?
2517|Perhatikan kata “tidak pernah”, lalu hitung berapa kasus yang diamati.
2518|Guru tidak menolak semua imbalan. Apa yang menurutnya perlu diperhatikan?
2519|Uang sudah dihapus, tetapi peserta belum kembali. Apa yang belum pulih?
2520|Pertanyaan “mengapa” menganggap sesuatu sudah terjadi. Apa itu?
2521|Judul mengatakan remaja pergi. Data mana yang menunjukkan mereka masih datang?
2522|Penulis meneruskan penurunan lima tahun ke masa depan. Apa yang harus tetap sama?
2523|Data menunjukkan peralihan ke buku digital dan ruang belajar. Judul harus netral terhadap itu.
2524|Barang lain dicoret karena sudah dibeli. Apa arti lingkaran pada barang yang tidak dicoret?
2525|Dua cangkir berarti untuk dua orang. Apa yang baru dipahami Raya sebelum menyeduh?
2526|Bandingkan barang yang dicoret dan yang tidak. Mana yang didahulukan?
2527|Ingat pertanyaan Raya dahulu, lalu lihat tindakannya setelah membaca daftar.
2528|Kapan ia berhenti menyapu, dan apa yang ia katakan setelah bus lewat?
2529|Halaman sudah bersih. Jadi, apa yang sebenarnya ia lewati dengan menyapu?
2530|Ada dua kursi, tetapi hanya satu yang bersih. Apa artinya tentang kursi lainnya?
2531|Tetangga hanya melihat perbuatannya. Informasi apa yang belum mereka ketahui?
2532|Bandingkan nada ucapannya dengan yang dilakukan tangannya dan langkahnya.
2533|Cari bagian ketika janjinya berbeda dari yang ia lakukan sesudahnya.
2534|Mereka memilih membicarakan hal-hal kecil. Hal apa yang tidak ingin mereka sentuh?
2535|Tanpa tiket, adiknya tidak bisa berangkat. Apa artinya bila Kakak masih memegangnya?
2536|Mengapa ia membeli peta pada awalnya, dan ke mana ia pergi pada akhirnya?
2537|Tersesat biasanya buruk. Apa hal baik yang ditemukan tokoh ketika keluar dari rute biasa?
2538|Ia tinggal enam tahun di sana. Tempat mana saja yang selama ini ia lewati?
2539|Cari kalimat yang memuat “lebih karena”.
2540|Orang datang, mencari sesuatu di pintu, lalu pergi. Hindari jawaban yang memakai kata terlalu kuat.
2541|Jumlah kunjungan pagi turun dahulu. Apa yang terjadi setelah papan dipasang lagi?
2542|Festival terjadi pada waktu yang sama dengan kenaikan. Apa pengaruhnya pada penjelasan tentang papan?
2543|Teks memuat contoh yang merugikan dan yang membantu. Gagasan utamanya harus mencakup keduanya.
2544|Baca kalimat kedua. Bagian bunga apa yang tidak tersentuh?
2545|Nektar berkurang. Apa yang harus dilakukan lebah untuk mendapat cukup makanan?
2546|“In some …” berpasangan dengan “in others”. Kata benda apa yang dihilangkan?
2547|Nama “robbing” terdengar buruk. Apakah akibatnya selalu begitu?
2548|Hitung kenaikannya, lalu bagi dengan jumlah pada bulan Mei.
2549|Kurangi jumlah seluruh pinjaman Juni dengan yang terjadi setelah pukul tujuh malam.
2550|Bandingkan besar kenaikan dengan jumlah pinjaman pada jam tambahan.
2551|Apakah pustakawan mengatakan lebih dari yang ditunjukkan catatan waktu?
2552|Coba temukan jawaban setiap pilihan di teks. Perhatikan tahunnya.
2553|Baca tulisan pada kartu dan perhatikan apakah radionya benar-benar rusak.
2554|Dahulu ia selalu membawa radio. Apa yang ia bawa pada Jumat berikutnya?
2555|Ungkapan itu diucapkan saat barang dikembalikan kepada pelanggan. Charge berkaitan dengan apa?
2556|Perhatikan kebaikan tukang radio dan kopi pada akhir cerita. Suasananya dingin atau ramah?
2557|Cari bukti bahwa Tomas datang walaupun tidak memiliki alasan perbaikan.
2558|Cari hal tentang lampu baru yang disebut kedua teks tanpa dibantah.
2559|Teks A menyukai lampu yang bagaimana? Bandingkan dengan saran Teks B.
2560|Teks B meragukan satu hal, lalu mengusulkan hal lain.
2561|Petugas datang untuk memperbaiki. Apa yang mereka cari?
2562|Teks B setuju listrik bisa dihemat, tetapi dengan lampu seperti apa?
2563|Bagaimana karyawan masuk ke kelompok yang mendapat tanaman?
2564|Jika peserta tidak memilih sendiri, apa yang menjadi seimbang di antara kedua kelompok?
2565|Tanpa ukuran awal, hal apa yang tidak bisa diketahui?
2566|Lihat karyawan yang disebut pada kalimat sebelumnya.
2567|Pilih yang hanya melaporkan perbedaan, tanpa menyatakan penyebabnya.
2568|Akar menghalangi aliran. Apa yang terjadi pada lumpur bila air melambat?
2569|Bibit perlu waktu dan tempat yang cocok. Apa artinya bagi perlindungan pantai?
2570|Tanah harus cocok untuk pohon muda. Cari kata yang bermakna cocok.
2571|Ringkasan harus memuat manfaat mangrove dan syarat pemulihannya.
2572|Rak kosong adalah masalah. Bagaimana Ines menyampaikannya?
2573|Bandingkan pemberitahuan pesaing dengan pesan Ines. Mengapa keduanya diletakkan berdampingan?
2574|Reason to come back berkaitan dengan keinginan pelanggan untuk melakukan apa?
2575|Penulis mengatakan hanya pesan Ines yang berhasil. Penilaiannya positif atau negatif?
2576|Lagu diibaratkan rute. Kesalahan apa di jalan yang sepadan dengan nada yang salah?
2577|Baca kalimat terakhir. Dari mana latihan sebaiknya dimulai?
2578|Bagian-bagian yang dikenal bergabung menjadi lebih panjang. Kata benda apa yang cocok?
2579|Ketika salah, bagaimana pemain berpengalaman bisa masuk kembali ke lagu?
2602|Cocokkan pernyataan 1 dengan kalimat (2), pernyataan 2 dengan (5), dan pernyataan 3 dengan (4).
2603|Cari ungkapan yang memakai nama bagian tubuh untuk menggambarkan pentingnya jembatan.
2604|“Pembangunan” berarti proses membangun. Cari kata pe-…-an lain yang bisa diartikan “proses …”.
2605|Uraikan kalimat (4): keterangan waktu, pelaku, tindakan, benda, lalu cara. Cocokkan urutannya.
2606|Tentukan arti setiap kata dari contoh, lalu ikuti urutan benda, sifat, dan penunjuk.
2607|Bandingkan dua contoh yang sama-sama memuat arti “besar”, lalu lihat posisi kata sifatnya.
2608|Buat kalimat “termometer adalah alat untuk mengukur …”, lalu uji pada setiap pasangan.
2609|Uji pernyataan 1 dengan “… adalah jenis …”, dan pernyataan 2 dari sisi kedua orang yang terlibat.
2610|“Tidak semua menolak” berarti sedikitnya ada berapa pedagang yang tidak menolak?
2611|Topiknya layanan perpustakaan keliling di desa. Cari kalimat yang membahas hal lain.
2612|Kalimat (5) meniadakan sesuatu dan kalimat (6) menyebut gantinya. Hubungan apa yang cocok?
2613|Judul harus mencakup kedatangan, tempat, dan aturan peminjaman.
2614|Periksa kata yang sering salah ditulis dengan huruf e, padahal bentuk bakunya memakai i.
2615|Cari koma yang diletakkan tepat sebelum anak kalimat “bahwa”.
2616|Bayangkan perjalanan kopi dari kebun sampai kemasan. Langkah mana yang pertama?
2617|Tempat dan arah ditulis terpisah, sedangkan awalan kata kerja digabung. Terapkan pada ketiganya.
2618|Cari makna yang dinyatakan dua kali pada setiap kalimat.
2619|Hujan berkurang, tetapi penjualan payung naik. Apakah itu sesuai dengan dugaan?
2644|Baca dua titik pada hari ke-8 dan kurangkan. Untuk pernyataan lain, lihat jumlah air dan tanaman yang rebah.
2645|Hitung pertambahan tinggi Kelompok G pada setiap selang hari, lalu selisih kedua kelompok.
2646|Cari temuan yang menunjukkan hal lain selain cahaya juga berbeda.
2647|Definisinya ditulis tepat setelah kata “yaitu”.
2648|Baca persentase sepeda pada survei kedua, lalu kalikan dengan jumlah peserta survei itu.
2649|Ubah persentase angkutan umum menjadi jumlah siswa pada kedua survei sebelum membandingkan.
2650|Cari hal lain yang terjadi pada tahun yang sama dan bisa mendorong siswa bersepeda.
2651|Orang yang berhemat memberi sedikit. Lihat apa yang dibawa pulang ayah.
2652|Perhatikan gambaran tangan, bau, dan raut wajah ayah.
2653|Cari tanggal kedua status itu pada tabel, lalu kurangkan.
2654|Baca kolom status dari atas ke bawah, dan kalikan gempa 9 Mei dengan dua.
2655|Lihat status pada 15 Mei, lalu cari aturan untuk status itu.
2656|Bagi berat sampah dengan jumlah relawan untuk setiap pantai.
2657|Bandingkan jam kerja, hitung berat per orang, lalu jumlahkan ketiga berat.
2658|Kardus basah menjadi lebih berat. Apa akibatnya bila sampah dinilai dari beratnya?
2659|Cari kebutuhan siswa yang diakui kedua penulis, walaupun mereka berbeda tentang jam mulai.
2660|Cari kata “my students” di Teks B, dan teks mana yang membahas kendaraan.
2661|Penulis Teks B menerima masalahnya. Apa yang ia persoalkan dari usulannya?
2662|Rasa takut dan kenyataan saling berlawanan. Cari penghubung pertentangan yang diikuti klausa.
2663|Kelelawar memakan serangga, jadi kebutuhan bahan kimia berkurang. Perhatikan apakah bendanya bisa dihitung.
2664|Sesudah rumpang ada “visitors to stay”. Kata kerja mana yang memakai pola orang + to?
2665|Jumlahkan seluruh pengunjung, lalu bandingkan dengan Sabtu ditambah Minggu.
2666|Hitung setengah dari angka Jumat, bandingkan hari kerja, dan ingat batas data satu minggu.`.split('\n').map(line => { const cut = line.indexOf('|'); return [Number(line.slice(0, cut)), line.slice(cut + 1)]; }));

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
  const item = BANK[id], { level, steps } = conceptHints(id), own = QUESTION_HINTS.get(id);
  if (own) steps[1] = own;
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
