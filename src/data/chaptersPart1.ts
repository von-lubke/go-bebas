import { Chapter } from './types';

export const CHAPTERS_PART_1: Chapter[] = [
  {
    id: 'bab-1',
    number: 1,
    title: 'Pengenalan Go',
    subtitle: 'Kenali bentuk dasar program Go dan cara menampilkan teks ke layar.',
    lessons: [
      {
        id: 'go-01-halo',
        number: 1,
        chapterId: 'bab-1',
        title: 'Halo, Go!',
        summary: 'Tulis dan jalankan program Go pertamamu dengan fmt.Println.',
        kind: 'lesson',
        xp: 15,
        estimatedMinutes: 3,
        sections: [
          {
            heading: 'Apa itu Go?',
            body: 'Go (sering disebut Golang) adalah bahasa pemrograman untuk memberi perintah ke komputer. Banyak developer memakai Go untuk membuat server aplikasi karena programnya cepat dan kodenya mudah dibaca.\n\nAnggap saja program seperti buku resep. Komputer membaca instruksimu dari atas ke bawah. Setiap program Go yang bisa dijalankan langsung membutuhkan `package main` sebagai penanda program utama, dan fungsi `func main()` sebagai titik awal tempat Go mulai membaca instruksi.',
            codeExample: `package main

import "fmt"

func main() {
    fmt.Println("Selamat belajar Go!")
}`,
            codeCaption: 'Program Go paling dasar',
          },
          {
            heading: 'Mengenal import dan fmt.Println',
            body: 'Baris `import "fmt"` artinya kamu mengambil kotak alat bawaan Go bernama `fmt` (singkatan dari format). Kotak alat ini berisi fungsi untuk urusan menampilkan dan membaca teks.\n\nSalah satu fungsinya adalah `fmt.Println(...)`. Fungsi ini mencetak teks ke layar lalu langsung pindah ke baris baru di bawahnya. Setiap teks di Go wajib dibungkus tanda kutip ganda `"..."`.',
          },
        ],
        taskTitle: 'Cetak sapaan pertamamu',
        taskSteps: [
          'Lengkapi bagian di dalam `func main()` pada editor sebelah kanan.',
          'Gunakan `fmt.Println` untuk mencetak teks persis seperti ini: `Halo, Go!`',
          'Klik tombol **Periksa Jawaban** untuk menguji kodemu.',
        ],
        starterCode: `package main

import "fmt"

func main() {
    // Tulis kode untuk mencetak "Halo, Go!" di bawah ini
    
}`,
        solutionCode: `package main

import "fmt"

func main() {
    fmt.Println("Halo, Go!")
}`,
        hints: [
          'Tulis perintah `fmt.Println("...")` di dalam tanda kurung kurawal `{ }` milik `func main()`.',
          'Periksa huruf besar dan tanda bacanya: `"Halo, Go!"` (huruf H dan G kapital, diikuti koma, spasi, dan tanda seru).',
          'Baris lengkapnya: `fmt.Println("Halo, Go!")`',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Mencetak Halo, Go!',
            expectedOutput: 'Halo, Go!',
          },
        ],
      },
      {
        id: 'go-02-komentar-output',
        number: 2,
        chapterId: 'bab-1',
        title: 'Komentar & Beberapa Baris Output',
        summary: 'Bedakan fmt.Print dan fmt.Println, lalu belajar menulis catatan di kode.',
        kind: 'lesson',
        xp: 15,
        estimatedMinutes: 4,
        sections: [
          {
            heading: 'Komentar sebagai catatan untuk manusia',
            body: 'Saat kodemu makin panjang, kamu perlu meninggalkan catatan agar mudah diingat nanti. Di Go, catatan ini disebut **komentar**.\n\nKomputer selalu melewati komentar saat menjalankan program. Pakai `//` untuk komentar satu baris. Pakai `/* ... */` untuk komentar yang panjangnya lebih dari satu baris.',
            codeExample: `// Ini komentar satu baris
/* Ini komentar
   lebih dari satu baris */
fmt.Println("Baris 1")
fmt.Println("Baris 2")`,
          },
          {
            heading: 'Bedanya fmt.Print dan fmt.Println',
            body: 'Output adalah hasil yang dicetak program ke layar. `fmt.Println` bekerja seperti menekan tombol Enter setelah mengetik teks, sehingga output berikutnya muncul di baris baru.\n\nSebaliknya, `fmt.Print` tidak pindah baris. Output berikutnya langsung menyambung rapat di sebelah kanannya pada baris yang sama. Perlu diingat bahwa `fmt.Print` **tidak menambahkan spasi secara otomatis**. Jadi jika kamu memanggil `fmt.Print("Go")` lalu `fmt.Print("Lang")`, hasilnya menjadi `"GoLang"`, bukan `"Go Lang"`.',
            codeExample: `fmt.Print("Go")
fmt.Print("Lang")
fmt.Println("!")
// Output: GoLang!`,
          },
        ],
        taskTitle: 'Cetak 3 baris perkenalan',
        taskSteps: [
          'Cetak baris pertama: `Nama: Gopher`',
          'Cetak baris kedua: `Bahasa: Go`',
          'Cetak baris ketiga: `Status: Siap Ngoding`',
        ],
        starterCode: `package main

import "fmt"

func main() {
    fmt.Println("Nama: Gopher")
    // Tambahkan dua baris fmt.Println lagi di bawah ini
    
}`,
        solutionCode: `package main

import "fmt"

func main() {
    fmt.Println("Nama: Gopher")
    fmt.Println("Bahasa: Go")
    fmt.Println("Status: Siap Ngoding")
}`,
        hints: [
          'Tambahkan dua baris `fmt.Println(...)` lagi tepat di bawah baris pertama.',
          'Pastikan teks dan huruf besarnya persis: `"Bahasa: Go"` dan `"Status: Siap Ngoding"`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Output 3 baris sesuai format',
            expectedOutput: 'Nama: Gopher\nBahasa: Go\nStatus: Siap Ngoding',
          },
        ],
      },
      {
        id: 'go-03-kuis-dasar',
        number: 3,
        chapterId: 'bab-1',
        title: 'Kuis Cepat: Struktur Program Go',
        summary: 'Uji pemahamanmu tentang package main, import, dan fmt.',
        kind: 'quiz',
        xp: 20,
        estimatedMinutes: 3,
        intro: 'Jawab 3 pertanyaan singkat ini sebelum lanjut ke materi variabel.',
        questions: [
          {
            prompt: 'Fungsi apa yang menjadi titik awal saat program Go mulai berjalan?',
            options: ['func start()', 'func main()', 'func run()', 'func init()'],
            correctIndex: 1,
            explanation: 'Setiap program Go yang bisa dijalankan langsung harus berada di dalam package main. Komputer selalu mulai menjalankan kode dari func main().',
          },
          {
            prompt: 'Apa hasil output dari potongan kode berikut?',
            codeSnippet: `fmt.Print("Go")
fmt.Print("Lang")
fmt.Println("!")`,
            options: [
              'Go\nLang\n!',
              'Go Lang !',
              'GoLang!',
              'Error saat kompilasi',
            ],
            correctIndex: 2,
            explanation: 'fmt.Print tidak menambah spasi maupun baris baru secara otomatis. Jadi ketiga teks itu langsung menyambung menjadi "GoLang!".',
          },
          {
            prompt: 'Manakah cara menulis komentar satu baris yang benar di Go?',
            options: ['# Ini komentar', '-- Ini komentar', '// Ini komentar', '<!-- Ini komentar -->'],
            correctIndex: 2,
            explanation: 'Di Go, komentar satu baris diawali tanda //. Untuk komentar beberapa baris, pakai /* di awal dan */ di akhir.',
          },
        ],
      },
    ],
  },
  {
    id: 'bab-2',
    number: 2,
    title: 'Variabel & Tipe Data',
    subtitle: 'Simpan data dalam kotak berlabel bernama variabel dan kenali tipe data dasar Go.',
    lessons: [
      {
        id: 'go-04-variabel',
        number: 4,
        chapterId: 'bab-2',
        title: 'Deklarasi Variabel dengan var',
        summary: 'Kenali tipe data dasar Go dan cara membuat variabel dengan kata kunci var.',
        kind: 'lesson',
        xp: 20,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Variabel itu seperti kotak berlabel',
            body: 'Program perlu menyimpan data agar bisa dipakai ulang nanti. Bayangkan **variabel** seperti kotak penyimpanan yang diberi label nama, misalnya `umur` atau `nama`.\n\nDi Go, setiap kotak harus punya aturan jenis isi sejak awal dibuat. Aturan ketat ini membuat Go disebut bahasa bertipe statis. Misalnya, kotak khusus angka hanya boleh diisi angka, sehingga salah isi bisa ketahuan sebelum program berjalan.',
          },
          {
            heading: 'Empat tipe data dasar di Go',
            body: 'Inilah jenis isi paling sering dipakai:\n- `int` untuk bilangan bulat (`10`, `-5`)\n- `float64` untuk angka desimal atau berkoma (`3.14`, `98.5`)\n- `string` untuk teks (`"Halo"`)\n- `bool` untuk nilai kebenaran, hanya `true` (benar) atau `false` (salah)\n\nUntuk membuat variabel lengkap dengan tipenya, pakai kata kunci `var`.',
            codeExample: `var nama string = "Raka"
var umur int = 21
var tinggi float64 = 172.5
var aktif bool = true`,
          },
          {
            heading: 'Zero value (isi awal kotak kosong)',
            body: 'Bagaimana jika kamu membuat kotak tanpa langsung mengisinya, misalnya `var skor int`? Di Go, kotak baru tidak pernah benar-benar kosong. Go otomatis memberinya nilai awal bawaan (zero value) yang aman:\n- `0` untuk angka (`int` dan `float64`)\n- `""` (teks kosong) untuk `string`\n- `false` untuk `bool`',
          },
        ],
        taskTitle: 'Buat 3 variabel dengan var',
        taskSteps: [
          'Buat variabel `var bahasa string = "Go"`',
          'Buat variabel `var tahun int = 2009`',
          'Buat variabel `var cepat bool = true`',
          'Cetak ketiga variabel tersebut dalam satu baris dengan `fmt.Println(bahasa, tahun, cepat)`.',
        ],
        starterCode: `package main

import "fmt"

func main() {
    // Deklarasikan variabel bahasa, tahun, dan cepat di sini
    
    
}`,
        solutionCode: `package main

import "fmt"

func main() {
    var bahasa string = "Go"
    var tahun int = 2009
    var cepat bool = true
    fmt.Println(bahasa, tahun, cepat)
}`,
        hints: [
          'Ikuti pola: `var namaVariabel tipeData = nilai`.',
          'Contoh baris pertama: `var bahasa string = "Go"`.',
          'Di baris terakhir, tulis `fmt.Println(bahasa, tahun, cepat)`. Saat beberapa nilai dipisahkan koma, `fmt.Println` otomatis memberi spasi di antaranya.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Mencetak Go 2009 true',
            expectedOutput: 'Go 2009 true',
            requiredCodeCheck: {
              ast: { kind: 'varDecl' },
              message: 'Gunakan kata kunci var untuk mendeklarasikan variabel pada latihan ini.',
            },
          },
        ],
      },
      {
        id: 'go-05-short-const',
        number: 5,
        chapterId: 'bab-2',
        title: 'Deklarasi Singkat (:=) & Konstanta',
        summary: 'Tulis variabel lebih singkat dengan := dan buat nilai tetap dengan const.',
        kind: 'lesson',
        xp: 20,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Cara cepat membuat variabel dengan :=',
            body: 'Menulis `var nama string = "Bandung"` berulang kali terasa panjang. Di dalam fungsi, programmer Go lebih sering memakai tanda `:=` (short declaration atau deklarasi singkat).\n\nDengan `:=`, kamu cukup menulis nama kotak dan isinya. Go otomatis menebak tipe datanya dari nilai yang kamu masukkan. Teks ditebak sebagai `string`, angka bulat sebagai `int`, dan angka berkoma sebagai `float64`.',
            codeExample: `kota := "Bandung"     // otomatis bertipe string
populasi := 2500000   // otomatis bertipe int
rating := 4.9         // otomatis bertipe float64`,
          },
          {
            heading: 'Konstanta dengan const',
            body: 'Kadang kamu punya nilai yang tidak boleh berubah selama program berjalan, misalnya angka pi atau batas maksimum skor. Untuk itu, pakai `const` (konstanta).\n\nAnggap `const` seperti kotak yang langsung disegel setelah diisi. Jika ada kode yang mencoba mengganti isinya, Go langsung menolak.',
            codeExample: `const pi = 3.14
const batasSkor = 100`,
          },
        ],
        taskTitle: 'Hitung keliling lingkaran',
        taskSteps: [
          'Buat konstanta `const pi = 3.14`.',
          'Buat variabel `radius := 10.0` memakai operator `:=`.',
          'Hitung `keliling := 2 * pi * radius`.',
          'Cetak nilai `keliling` dengan `fmt.Println(keliling)`.',
        ],
        starterCode: `package main

import "fmt"

func main() {
    // Buat const pi, variabel radius, lalu hitung dan cetak keliling
    
}`,
        solutionCode: `package main

import "fmt"

func main() {
    const pi = 3.14
    radius := 10.0
    keliling := 2 * pi * radius
    fmt.Println(keliling)
}`,
        hints: [
          'Mulai dengan `const pi = 3.14` lalu `radius := 10.0`. Pakai `.0` supaya `radius` bertipe `float64`.',
          'Hitung dengan rumus `keliling := 2 * pi * radius`.',
          'Cetak dengan `fmt.Println(keliling)`. Hasil yang muncul adalah `62.8`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Hasil keliling = 62.8',
            expectedOutput: '62.8',
            requiredCodeCheck: {
              ast: { kind: 'constDecl', name: 'pi' },
              message: 'Pastikan kamu mendeklarasikan konstanta pi menggunakan kata kunci const.',
            },
          },
        ],
      },
      {
        id: 'go-06-printf',
        number: 6,
        chapterId: 'bab-2',
        title: 'Memformat Teks dengan fmt.Printf',
        summary: 'Sisipkan variabel ke dalam kalimat menggunakan fmt.Printf.',
        kind: 'lesson',
        xp: 20,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Cetakan kalimat dengan fmt.Printf',
            body: 'Kalau kamu ingin menggabungkan teks dan banyak variabel dalam satu kalimat rapi, `fmt.Println` bisa terasa merepotkan. Di sinilah `fmt.Printf` membantu.\n\nAnggap `fmt.Printf` seperti formulir kosong yang punya titik-titik untuk diisi. Di Go, penanda lubang itu disebut **format verb** dan diawali tanda `%`:\n- `%s` untuk teks (`string`)\n- `%d` untuk bilangan bulat (`int`)\n- `%.2f` untuk angka desimal dengan 2 angka di belakang koma (ganti angka 2 sesuai kebutuhan, misalnya `%.1f` untuk 1 angka)\n- `%t` untuk nilai `bool` (`true` atau `false`)\n- `%v` untuk nilai apa saja secara otomatis\n- `%T` untuk mencetak nama tipe datanya\n\nBerbeda dari `fmt.Println`, `fmt.Printf` tidak otomatis pindah baris. Tambahkan `\\n` di akhir teks jika kamu ingin baris baru.',
            codeExample: `produk := "Kopi"
jumlah := 2
harga := 18.5

fmt.Printf("%dx %s = Rp%.2f\\n", jumlah, produk, float64(jumlah)*harga)
// Output: 2x Kopi = Rp37.00`,
          },
        ],
        taskTitle: 'Format laporan nilai ujian',
        taskSteps: [
          'Pakai variabel `nama := "Dina"`, `ujian := 3`, dan `rataRata := 91.6667` yang sudah ada.',
          'Gunakan `fmt.Printf` untuk mencetak persis:\n`Dina menyelesaikan 3 ujian dengan rata-rata 91.67`',
        ],
        starterCode: `package main

import "fmt"

func main() {
    nama := "Dina"
    ujian := 3
    rataRata := 91.6667

    // Gunakan fmt.Printf di bawah ini
    
}`,
        solutionCode: `package main

import "fmt"

func main() {
    nama := "Dina"
    ujian := 3
    rataRata := 91.6667

    fmt.Printf("%s menyelesaikan %d ujian dengan rata-rata %.2f\\n", nama, ujian, rataRata)
}`,
        hints: [
          'Pakai `%s` untuk `nama`, `%d` untuk `ujian`, dan `%.2f` untuk `rataRata`. Urutan variabel harus sama dengan urutan tanda `%`.',
          'Baris lengkapnya: `fmt.Printf("%s menyelesaikan %d ujian dengan rata-rata %.2f\\n", nama, ujian, rataRata)`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Format teks dan 2 angka desimal tepat',
            expectedOutput: 'Dina menyelesaikan 3 ujian dengan rata-rata 91.67',
            requiredCodeCheck: {
              ast: { kind: 'call', pkg: 'fmt', name: 'Printf' },
              message: 'Gunakan fmt.Printf untuk memformat output.',
            },
          },
        ],
      },
      {
        id: 'go-q02-variabel',
        number: 7,
        chapterId: 'bab-2',
        title: 'Kuis Cepat: Variabel, Tipe & Printf',
        summary: 'Uji pemahaman tentang var, :=, const, dan verb format fmt.Printf.',
        kind: 'quiz',
        xp: 20,
        estimatedMinutes: 3,
        intro: 'Review singkat konsep variabel dan format teks sebelum masuk ke Tantangan Bab 2.',
        questions: [
          {
            prompt: 'Apa perbedaan utama antara var dan := saat membuat variabel di dalam fungsi?',
            options: [
              ':= hanya bisa dipakai untuk angka int',
              ':= otomatis menebak tipe data dari nilainya sehingga lebih ringkas',
              'var tidak boleh diubah nilainya',
              'Tidak ada perbedaan, keduanya hanya boleh di luar fungsi',
            ],
            correctIndex: 1,
            explanation: 'Operator := (short variable declaration) otomatis menyimpulkan tipe data dari nilai di sebelah kanan dan biasa dipakai di dalam fungsi.',
          },
          {
            prompt: 'Apa yang terjadi jika kita mencoba mengubah nilai yang dideklarasikan dengan kata kunci const?',
            options: [
              'Nilainya berubah seperti variabel biasa',
              'Program tetap berjalan dan mencetak peringatan',
              'Program gagal dijalankan karena nilai const bersifat tetap dan tidak bisa diubah',
              'Nilainya otomatis menjadi 0',
            ],
            correctIndex: 2,
            explanation: 'Konstanta (const) menyimpan nilai tetap seperti pi; mencoba mengisi ulang konstanta akan ditolak oleh Go.',
          },
          {
            prompt: 'Verb format mana pada fmt.Printf yang digunakan untuk mencetak angka desimal dengan 2 angka di belakang koma?',
            options: ['%s', '%d', '%.2f', '%t'],
            correctIndex: 2,
            explanation: 'Verb %.2f mencetak float64 tepat dengan 2 angka desimal, sedangkan %s untuk string, %d untuk int, dan %t untuk bool.',
          },
        ],
      },
      {
        id: 'go-07-tantangan-profil',
        number: 7,
        chapterId: 'bab-2',
        title: 'Tantangan Bab 2: Kartu Profil Developer',
        summary: 'Gabungkan variabel dan fmt.Printf untuk menampilkan kartu profil.',
        kind: 'challenge',
        xp: 30,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Waktunya mencoba sendiri',
            body: 'Kamu sudah belajar cara menyimpan data dan memformat teks di Bab 2. Sekarang coba buat kartu profil developer dari variabel yang sudah disiapkan di editor.',
          },
        ],
        taskTitle: 'Tampilkan Kartu Profil',
        taskSteps: [
          'Pakai variabel yang sudah ada: `nama := "Budi"`, `level := 5`, `xp := 420.5`, dan `pro := true`.',
          'Cetak 4 baris berikut dengan huruf besar dan tanda baca yang persis:\n`Developer: Budi`\n`Level: 5`\n`Total XP: 420.5`\n`Akses Tanpa Limit: true`',
        ],
        starterCode: `package main

import "fmt"

func main() {
    nama := "Budi"
    level := 5
    xp := 420.5
    pro := true

    // Cetak 4 baris kartu profil di sini
    
}`,
        solutionCode: `package main

import "fmt"

func main() {
    nama := "Budi"
    level := 5
    xp := 420.5
    pro := true

    fmt.Printf("Developer: %s\\n", nama)
    fmt.Printf("Level: %d\\n", level)
    fmt.Printf("Total XP: %.1f\\n", xp)
    fmt.Printf("Akses Tanpa Limit: %t\\n", pro)
}`,
        hints: [
          'Kamu boleh memakai `fmt.Printf` atau `fmt.Println("Developer:", nama)`. Keduanya menghasilkan output yang benar.',
          'Untuk `Total XP: 420.5`, pakai `%.1f` pada `fmt.Printf` atau langsung `fmt.Println("Total XP:", xp)`.',
          'Untuk `bool`, pakai `%t` pada `fmt.Printf` atau langsung `fmt.Println("Akses Tanpa Limit:", pro)`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Semua 4 baris kartu profil sesuai',
            expectedOutput: 'Developer: Budi\nLevel: 5\nTotal XP: 420.5\nAkses Tanpa Limit: true',
          },
        ],
      },
    ],
  },
  {
    id: 'bab-3',
    number: 3,
    title: 'Operator & Input Pengguna',
    subtitle: 'Hitung angka, bandingkan kondisi, dan terima masukan dari pengguna.',
    lessons: [
      {
        id: 'go-08-aritmatika',
        number: 8,
        chapterId: 'bab-3',
        title: 'Operator Aritmatika',
        summary: 'Pakai +, -, *, /, dan % serta pahami pembagian bilangan bulat di Go.',
        kind: 'lesson',
        xp: 20,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Berhitung di Go',
            body: 'Go punya operator hitung dasar seperti di kalkulator: `+` (tambah), `-` (kurang), `*` (kali), `/` (bagi), dan `%` (sisa bagi, sering disebut modulo).\n\nBayangkan kamu membagi `17` apel ke dalam beberapa kantong berisi `5` apel. Kamu mendapat `3` kantong penuh (`17 / 5`), lalu tersisa `2` apel di luar kantong (`17 % 5`).',
          },
          {
            heading: 'Hati-hati dengan pembagian bilangan bulat',
            body: 'Jika dua angka bertipe `int` dibagi, hasilnya ikut bertipe `int`. Jadi `17 / 5` menghasilkan `3`, bukan `3.4`. Bagian di belakang koma langsung dibuang.\n\nKalau kamu ingin hasil berkoma, ubah angkanya memakai `float64(...)` terlebih dulu, misalnya `float64(a) / float64(b)`. Selain itu, kamu bisa menulis `a++` sebagai cara singkat untuk menambah isi variabel `a` sebanyak `1`.',
            codeExample: `a := 17
b := 5
fmt.Println(a / b)               // 3 (pembagian bulat)
fmt.Println(float64(a) / float64(b)) // 3.4
fmt.Println(a % b)               // 2 (sisa bagi)
a++                              // a menjadi 18`,
          },
        ],
        taskTitle: 'Bagi apel ke dalam kotak',
        taskSteps: [
          'Pakai variabel `totalApel := 29` dan `kapasitasKotak := 6` yang sudah tersedia.',
          'Hitung berapa kotak penuh yang terisi dan simpan di `kotakPenuh` (`totalApel / kapasitasKotak`).',
          'Hitung berapa apel yang tersisa dan simpan di `sisa` (`totalApel % kapasitasKotak`).',
          'Cetak hasilnya persis seperti ini: `Kotak penuh: 4, Sisa apel: 5`.',
        ],
        starterCode: `package main

import "fmt"

func main() {
    totalApel := 29
    kapasitasKotak := 6

    // Hitung kotakPenuh dan sisa, lalu cetak hasilnya
    
}`,
        solutionCode: `package main

import "fmt"

func main() {
    totalApel := 29
    kapasitasKotak := 6

    kotakPenuh := totalApel / kapasitasKotak
    sisa := totalApel % kapasitasKotak
    fmt.Printf("Kotak penuh: %d, Sisa apel: %d\\n", kotakPenuh, sisa)
}`,
        hints: [
          'Hitung kotak penuh dengan `kotakPenuh := totalApel / kapasitasKotak`.',
          'Hitung apel sisa dengan `sisa := totalApel % kapasitasKotak`.',
          'Cetak dengan `fmt.Printf("Kotak penuh: %d, Sisa apel: %d\\n", kotakPenuh, sisa)`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Hasil bagi dan modulo benar',
            expectedOutput: 'Kotak penuh: 4, Sisa apel: 5',
          },
        ],
      },
      {
        id: 'go-09-logika',
        number: 9,
        chapterId: 'bab-3',
        title: 'Perbandingan & Operator Logika',
        summary: 'Cek apakah suatu pernyataan benar atau salah memakai operator perbandingan dan logika.',
        kind: 'lesson',
        xp: 20,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Membandingkan dua nilai',
            body: 'Operator perbandingan bekerja seperti pertanyaan ya atau tidak. Jawabannya selalu bertipe `bool`, yaitu `true` (benar) atau `false` (salah).\n- `==` artinya sama dengan\n- `!=` artinya tidak sama dengan\n- `<` dan `<=` artinya kurang dari, atau kurang dari sama dengan\n- `>` dan `>=` artinya lebih dari, atau lebih dari sama dengan',
          },
          {
            heading: 'Menggabungkan syarat dengan operator logika',
            body: 'Bayangkan syarat masuk bioskop: umur minimal 17 tahun **dan** punya tiket. Di Go, kamu menggabungkan beberapa syarat seperti itu dengan operator logika:\n- `&&` (DAN). Hasilnya `true` hanya jika kedua syarat benar.\n- `||` (ATAU). Hasilnya `true` jika minimal salah satu syarat benar.\n- `!` (BUKAN). Membalik `true` menjadi `false`, dan sebaliknya.',
            codeExample: `umur := 20
punyaTiket := true
bolehMasuk := umur >= 17 && punyaTiket
fmt.Println(bolehMasuk) // true`,
          },
        ],
        taskTitle: 'Cek syarat diskon member',
        taskSteps: [
          'Pakai `totalBelanja := 150000` dan `isMember := false` yang sudah tersedia.',
          'Buat variabel `dapatDiskon` dengan syarat `totalBelanja >= 100000 || isMember`.',
          'Buat variabel `dapatBonus` dengan syarat `totalBelanja >= 100000 && isMember`.',
          'Cetak `dapatDiskon` di baris pertama, lalu `dapatBonus` di baris kedua.',
        ],
        starterCode: `package main

import "fmt"

func main() {
    totalBelanja := 150000
    isMember := false

    // Tentukan dapatDiskon dan dapatBonus di bawah ini
    
}`,
        solutionCode: `package main

import "fmt"

func main() {
    totalBelanja := 150000
    isMember := false

    dapatDiskon := totalBelanja >= 100000 || isMember
    dapatBonus := totalBelanja >= 100000 && isMember
    fmt.Println(dapatDiskon)
    fmt.Println(dapatBonus)
}`,
        hints: [
          'Ingat: operator ATAU adalah `||`, sedangkan DAN adalah `&&`.',
          '`dapatDiskon := totalBelanja >= 100000 || isMember` menghasilkan `true` karena salah satu syaratnya benar.',
          '`dapatBonus := totalBelanja >= 100000 && isMember` menghasilkan `false` karena `isMember` bernilai `false`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Evaluasi OR dan AND tepat',
            expectedOutput: 'true\nfalse',
          },
        ],
      },
      {
        id: 'go-10-input-scan',
        number: 10,
        chapterId: 'bab-3',
        title: 'Membaca Input dengan fmt.Scan',
        summary: 'Buat program yang bisa menerima ketikan data dari pengguna.',
        kind: 'lesson',
        xp: 25,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Kenapa perlu fmt.Scan dan tanda &?',
            body: 'Sebelumnya semua nilai sudah kita tulis langsung di dalam kode. Supaya program bisa dipakai siapa saja, program perlu membaca data yang diketik pengguna lewat terminal (biasanya disebut `stdin`, jalur input standar).\n\nDi Go, gunakan `fmt.Scan(&variabel)`. Ingat lagi analogi kotak berlabel. Tanda `&` di depan nama variabel berfungsi seperti memberi tahu **alamat kotak** itu kepada Go. Dengan begitu, Go bisa langsung menaruh data ketikan pengguna ke dalam kotak yang tepat.',
            codeExample: `var nama string
var umur int
fmt.Scan(&nama)
fmt.Scan(&umur)
fmt.Printf("Halo %s, umurmu %d tahun\\n", nama, umur)`,
            codeCaption: 'Coba ubah tab Input (Stdin) untuk menguji berbagai masukan',
          },
        ],
        taskTitle: 'Sapa pengguna dan hitung umur 5 tahun lagi',
        taskSteps: [
          'Baca `nama` (`string`) dan `umur` (`int`) dari input memakai `fmt.Scan(&nama, &umur)`.',
          'Cetak kalimat ini: `Halo <nama>, 5 tahun lagi umurmu <umur+5>` (ganti bagian `<...>` dengan nilai variabel).',
          'Sistem akan menguji kodemu memakai beberapa input yang berbeda.',
        ],
        defaultStdin: 'Siti 20',
        starterCode: `package main

import "fmt"

func main() {
    var nama string
    var umur int

    // Baca nama dan umur dengan fmt.Scan, lalu cetak pesan sapaan
    
}`,
        solutionCode: `package main

import "fmt"

func main() {
    var nama string
    var umur int

    fmt.Scan(&nama, &umur)
    fmt.Printf("Halo %s, 5 tahun lagi umurmu %d\\n", nama, umur+5)
}`,
        hints: [
          'Tulis `fmt.Scan(&nama, &umur)` atau panggil `fmt.Scan` dua kali. Jangan lupa tanda `&` di depan setiap nama variabel.',
          'Untuk mencetak, tulis `fmt.Printf("Halo %s, 5 tahun lagi umurmu %d\\n", nama, umur+5)`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Input: Siti 20',
            stdin: 'Siti 20',
            expectedOutput: 'Halo Siti, 5 tahun lagi umurmu 25',
          },
          {
            id: 'tc-2',
            label: 'Input: Andi 17',
            stdin: 'Andi 17',
            expectedOutput: 'Halo Andi, 5 tahun lagi umurmu 22',
          },
        ],
      },
      {
        id: 'go-q03-operator',
        number: 12,
        chapterId: 'bab-3',
        title: 'Kuis Cepat: Operator & Input fmt.Scan',
        summary: 'Cek pemahaman tentang pembagian int, operator logika, dan tanda & pada fmt.Scan.',
        kind: 'quiz',
        xp: 20,
        estimatedMinutes: 3,
        intro: 'Pastikan kamu paham aritmatika Go, logika boolean, dan fmt.Scan sebelum masuk Tantangan Suhu.',
        questions: [
          {
            prompt: 'Berapa hasil ekspresi 7 / 2 pada tipe data int di Go?',
            options: ['3.5', '3', '4', '1'],
            correctIndex: 1,
            explanation: 'Pembagian sesama int di Go membuang angka di belakang koma, sehingga 7 / 2 menghasilkan 3. Gunakan float64(7) / float64(2) untuk hasil 3.5.',
          },
          {
            prompt: 'Kapan ekspresi logika A && B bernilai true?',
            options: [
              'Jika salah satu dari A atau B bernilai true',
              'Jika keduanya bernilai false',
              'Hanya jika A dan B sama-sama bernilai true',
              'Selalu true selama A bukan 0',
            ],
            correctIndex: 2,
            explanation: 'Operator DAN (&&) hanya menghasilkan true apabila kondisi di kiri dan kanan keduanya benar.',
          },
          {
            prompt: 'Mengapa kita harus menulis tanda & di depan variabel pada fmt.Scan(&nama)?',
            options: [
              'Agar Go bisa menyimpan input langsung ke alamat variabel nama',
              'Supaya teks input otomatis menjadi huruf kapital',
              'Karena fmt.Scan hanya menerima tipe angka',
              'Sebagai penanda komentar baris',
            ],
            correctIndex: 0,
            explanation: 'Tanda & memberikan alamat memori variabel kepada fmt.Scan sehingga nilai yang diketik pengguna bisa langsung disimpan ke variabel tersebut.',
          },
        ],
      },
      {
        id: 'go-11-tantangan-suhu',
        number: 11,
        chapterId: 'bab-3',
        title: 'Tantangan Bab 3: Konverter Suhu Celcius',
        summary: 'Baca suhu Celcius dari input lalu ubah ke Fahrenheit.',
        kind: 'challenge',
        xp: 35,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Rumus konversi suhu',
            body: 'Untuk mengubah suhu dari Celcius ke Fahrenheit, gunakan rumus ini:\n`fahrenheit = (celcius * 9.0 / 5.0) + 32.0`\n\nKita memakai angka berkoma seperti `9.0` dan `5.0` serta tipe `float64`. Tujuannya agar hasil pembagian `9.0 / 5.0` tetap bernilai `1.8`, bukan terpotong menjadi `1` seperti pembagian bilangan bulat.',
          },
        ],
        taskTitle: 'Konversi Celcius ke Fahrenheit',
        taskSteps: [
          'Kode awal sudah membaca angka desimal `celcius` (`float64`) memakai `fmt.Scan(&celcius)`.',
          'Hitung nilai `fahrenheit` memakai rumus konversi di atas.',
          'Cetak hasil dengan 1 angka di belakang koma: `<C> C = <F> F` (contoh: `100.0 C = 212.0 F`).',
        ],
        defaultStdin: '25',
        starterCode: `package main

import "fmt"

func main() {
    var celcius float64
    fmt.Scan(&celcius)

    // Hitung fahrenheit dan cetak dengan format "%.1f C = %.1f F\\n"
    
}`,
        solutionCode: `package main

import "fmt"

func main() {
    var celcius float64
    fmt.Scan(&celcius)

    fahrenheit := (celcius * 9.0 / 5.0) + 32.0
    fmt.Printf("%.1f C = %.1f F\\n", celcius, fahrenheit)
}`,
        hints: [
          'Tulis rumusnya: `fahrenheit := (celcius * 9.0 / 5.0) + 32.0`.',
          'Pakai `%.1f` untuk mencetak 1 angka di belakang koma: `fmt.Printf("%.1f C = %.1f F\\n", celcius, fahrenheit)`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Titik beku: 0 C -> 32.0 F',
            stdin: '0',
            expectedOutput: '0.0 C = 32.0 F',
          },
          {
            id: 'tc-2',
            label: 'Suhu ruang: 25 C -> 77.0 F',
            stdin: '25',
            expectedOutput: '25.0 C = 77.0 F',
          },
          {
            id: 'tc-3',
            label: 'Titik didih: 100 C -> 212.0 F',
            stdin: '100',
            expectedOutput: '100.0 C = 212.0 F',
          },
        ],
      },
    ],
  },
  {
    id: 'bab-4',
    number: 4,
    title: 'Alur Kontrol (Control Flow)',
    subtitle: 'Atur keputusan program seperti persimpangan jalan memakai if, else, dan switch.',
    lessons: [
      {
        id: 'go-12-if-else',
        number: 12,
        chapterId: 'bab-4',
        title: 'Percabangan if, else if, dan else',
        summary: 'Pilih jalur yang dijalankan program berdasarkan suatu syarat.',
        kind: 'lesson',
        xp: 20,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Percabangan seperti persimpangan jalan',
            body: 'Tidak semua kode harus dijalankan setiap saat. Bayangkan program seperti pengendara yang tiba di persimpangan jalan.\n\nDengan `if` (jika), `else if` (atau jika), dan `else` (selain itu), komputer mengecek papan syarat dari atas ke bawah. Begitu satu syarat bernilai `true`, komputer belok ke jalur tersebut dan melewati sisanya.',
          },
          {
            heading: 'Aturan penulisan if di Go',
            body: 'Ada tiga aturan penting saat menulis `if` di Go:\n- **Syarat wajib bertipe bool.** Hasil syarat di sebelah `if` harus berupa `true` atau `false`, misalnya `angka > 0` atau `umur >= 17 && punyaTiket`. Kamu **tidak boleh** memakai angka langsung seperti `if 1 { ... }`, karena Go tidak menganggap angka `1` sebagai `true`.\n- **Tanpa tanda kurung syarat.** Syarat setelah `if` tidak perlu dibungkus `(...)`.\n- **Kurung kurawal wajib ada.** Blok `{ ... }` harus selalu ditulis meski isinya hanya satu baris, dan `else` diletakkan satu baris dengan tanda `}` sebelumnya.',
            codeExample: `angka := -5
if angka > 0 {
    fmt.Println("Positif")
} else if angka < 0 {
    fmt.Println("Negatif")
} else {
    fmt.Println("Nol")
}`,
          },
        ],
        taskTitle: 'Cek bilangan genap atau ganjil',
        taskSteps: [
          'Kode awal sudah membaca satu bilangan bulat `n` memakai `fmt.Scan(&n)`.',
          'Jika `n % 2 == 0`, cetak `Genap`.',
          'Jika tidak, cetak `Ganjil`.',
        ],
        defaultStdin: '14',
        starterCode: `package main

import "fmt"

func main() {
    var n int
    fmt.Scan(&n)

    // Tulis percabangan if-else untuk memeriksa Genap atau Ganjil
    
}`,
        solutionCode: `package main

import "fmt"

func main() {
    var n int
    fmt.Scan(&n)

    if n%2 == 0 {
        fmt.Println("Genap")
    } else {
        fmt.Println("Ganjil")
    }
}`,
        hints: [
          'Bilangan genap selalu habis dibagi 2, jadi sisa baginya 0 (`n%2 == 0`).',
          'Taruh tanda `{` di baris yang sama dengan `if` dan `else`. Di Go, `else` juga harus satu baris dengan tanda `}` sebelumnya.',
        ],
        testCases: [
          { id: 'tc-1', label: 'Angka genap (14)', stdin: '14', expectedOutput: 'Genap' },
          { id: 'tc-2', label: 'Angka ganjil (7)', stdin: '7', expectedOutput: 'Ganjil' },
          { id: 'tc-3', label: 'Angka nol (0)', stdin: '0', expectedOutput: 'Genap' },
        ],
      },
      {
        id: 'go-13-switch',
        number: 13,
        chapterId: 'bab-4',
        title: 'Switch yang Rapi di Go',
        summary: 'Ganti tumpukan if-else panjang dengan switch yang lebih mudah dibaca.',
        kind: 'lesson',
        xp: 25,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Kapan sebaiknya memakai switch?',
            body: 'Saat kamu ingin mencocokkan satu nilai dengan banyak pilihan, menumpuk `if` dan `else if` membuat kode terasa ramai. `switch` bekerja seperti papan petunjuk arah yang merapikan semua pilihan itu.\n\nSetiap pilihan ditulis dengan `case`. Jika tidak ada satu pun pilihan yang cocok, Go menjalankan bagian `default` sebagai jalur cadangan.',
          },
          {
            heading: 'Dua kemudahan switch di Go',
            body: 'Di beberapa bahasa lain, kamu harus menulis `break` di akhir tiap `case` agar program berhenti dan tidak lanjut ke pilihan di bawahnya. Di Go, kamu **tidak perlu** menulis `break` karena setiap `case` otomatis berhenti setelah selesai.\n\nKamu juga bisa menggabungkan beberapa nilai dalam satu `case` cukup dengan memisahkannya pakai koma. Bahkan, kamu bisa menulis `switch { ... }` tanpa nama variabel setelah `switch` jika tiap `case` ingin memakai syarat perbandingan seperti `case nilai >= 90:`.',
            codeExample: `hari := "Sabtu"
switch hari {
case "Sabtu", "Minggu":
    fmt.Println("Akhir pekan")
default:
    fmt.Println("Hari kerja")
}`,
          },
        ],
        taskTitle: 'Terjemahkan kode hari',
        taskSteps: [
          'Kode awal sudah membaca teks `hari` dari input.',
          'Gunakan `switch hari` untuk mencetak:\n- Jika `"Sabtu"` atau `"Minggu"`, cetak `Libur`\n- Jika `"Jumat"`, cetak `Hampir Libur`\n- Untuk hari lainnya (`default`), cetak `Hari Kerja`',
        ],
        defaultStdin: 'Sabtu',
        starterCode: `package main

import "fmt"

func main() {
    var hari string
    fmt.Scan(&hari)

    // Gunakan switch hari di bawah ini
    
}`,
        solutionCode: `package main

import "fmt"

func main() {
    var hari string
    fmt.Scan(&hari)

    switch hari {
    case "Sabtu", "Minggu":
        fmt.Println("Libur")
    case "Jumat":
        fmt.Println("Hampir Libur")
    default:
        fmt.Println("Hari Kerja")
    }
}`,
        hints: [
          'Tulis `case "Sabtu", "Minggu":` untuk mencocokkan dua hari sekaligus dalam satu cabang.',
          'Tambahkan `case "Jumat":` dan `default:` untuk sisa hari lainnya. Pastikan huruf besar outputnya tepat: `Libur`, `Hampir Libur`, dan `Hari Kerja`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Input: Sabtu -> Libur',
            stdin: 'Sabtu',
            expectedOutput: 'Libur',
            requiredCodeCheck: {
              ast: { kind: 'switchStmt' },
              message: 'Gunakan pernyataan switch pada latihan ini.',
            },
          },
          { id: 'tc-2', label: 'Input: Jumat -> Hampir Libur', stdin: 'Jumat', expectedOutput: 'Hampir Libur' },
          { id: 'tc-3', label: 'Input: Selasa -> Hari Kerja', stdin: 'Selasa', expectedOutput: 'Hari Kerja' },
        ],
      },
      {
        id: 'go-14-kuis-kontrol',
        number: 14,
        chapterId: 'bab-4',
        title: 'Kuis Cepat: Logika & Percabangan',
        summary: 'Cek pemahamanmu tentang aturan if-else dan switch di Go.',
        kind: 'quiz',
        xp: 20,
        estimatedMinutes: 3,
        intro: 'Jawab 3 pertanyaan ini sebelum mengerjakan tantangan Bab 4.',
        questions: [
          {
            prompt: 'Apa yang terjadi jika kita tidak menulis kata kunci break di akhir sebuah case pada switch di Go?',
            options: [
              'Program tetap berhenti di case itu secara otomatis',
              'Program otomatis lanjut ke case berikutnya',
              'Terjadi error kompilasi',
              'Switch menjadi infinite loop',
            ],
            correctIndex: 0,
            explanation: 'Di Go, switch tidak otomatis lanjut menjalankan case di bawahnya. Setiap case langsung berhenti setelah selesai dijalankan.',
          },
          {
            prompt: 'Apa hasil dari kode berikut?',
            codeSnippet: `x := 10
if x > 5 && x < 8 {
    fmt.Println("A")
} else if x == 10 {
    fmt.Println("B")
} else {
    fmt.Println("C")
}`,
            options: ['A', 'B', 'C', 'A dan B'],
            correctIndex: 1,
            explanation: 'Syarat pertama (10 > 5 && 10 < 8) salah karena 10 tidak kurang dari 8. Go lanjut memeriksa else if (x == 10) yang bernilai benar, sehingga mencetak B.',
          },
          {
            prompt: 'Bolehkah syarat if di Go memakai angka langsung seperti if 1 { ... }?',
            options: [
              'Boleh, 1 dianggap true',
              'Tidak boleh, kondisi if di Go harus bertipe bool',
              'Boleh hanya untuk tipe int',
              'Boleh jika memakai tanda kurung',
            ],
            correctIndex: 1,
            explanation: 'Go sangat ketat soal tipe data. Syarat di dalam if wajib menghasilkan nilai bool, yaitu true atau false, bukan angka.',
          },
        ],
      },
      {
        id: 'go-15-tantangan-grade',
        number: 15,
        chapterId: 'bab-4',
        title: 'Tantangan Bab 4: Penentu Grade Nilai',
        summary: 'Ubah skor ujian 0 sampai 100 menjadi huruf nilai A, B, C, atau D.',
        kind: 'challenge',
        xp: 35,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Aturan penilaian',
            body: 'Tentukan grade berdasarkan bilangan bulat `nilai` yang dibaca dari input:\n- `90` ke atas, cetak `A`\n- `80` sampai `89`, cetak `B`\n- `70` sampai `79`, cetak `C`\n- Di bawah `70`, cetak `D`',
          },
        ],
        taskTitle: 'Tentukan Grade Berdasarkan Skor',
        taskSteps: [
          'Kode awal sudah membaca `nilai` (`int`) dengan `fmt.Scan(&nilai)`.',
          'Pakai `if`, `else if`, dan `else`, atau `switch` tanpa variabel (`switch { case nilai >= 90: ... }`).',
          'Cetak tepat satu huruf nilai (`A`, `B`, `C`, atau `D`).',
        ],
        defaultStdin: '85',
        starterCode: `package main

import "fmt"

func main() {
    var nilai int
    fmt.Scan(&nilai)

    // Tentukan grade A, B, C, atau D di sini
    
}`,
        solutionCode: `package main

import "fmt"

func main() {
    var nilai int
    fmt.Scan(&nilai)

    switch {
    case nilai >= 90:
        fmt.Println("A")
    case nilai >= 80:
        fmt.Println("B")
    case nilai >= 70:
        fmt.Println("C")
    default:
        fmt.Println("D")
    }
}`,
        hints: [
          'Periksa mulai dari batas paling tinggi dulu: `if nilai >= 90`, lalu `else if nilai >= 80`, lalu `else if nilai >= 70`, dan terakhir `else`. Kalau `95` diperiksa ke `>= 70` lebih dulu, hasilnya akan salah menjadi `C`.',
          'Alternatif yang rapi di Go adalah memakai `switch { ... }` tanpa variabel di samping `switch`. Setiap `case` berisi syarat seperti `case nilai >= 90:`.',
        ],
        testCases: [
          { id: 'tc-1', label: 'Skor 95 -> A', stdin: '95', expectedOutput: 'A' },
          { id: 'tc-2', label: 'Skor 80 -> B', stdin: '80', expectedOutput: 'B' },
          { id: 'tc-3', label: 'Skor 74 -> C', stdin: '74', expectedOutput: 'C' },
          { id: 'tc-4', label: 'Skor 55 -> D', stdin: '55', expectedOutput: 'D' },
        ],
      },
    ],
  },
];
