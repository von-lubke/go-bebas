import { Chapter } from './types';

export const CHAPTERS_PART_1: Chapter[] = [
  {
    id: 'bab-1',
    number: 1,
    title: 'Pengenalan Go',
    subtitle: 'Pahami struktur dasar program Go dan cara mencetak output ke layar.',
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
            heading: 'Selamat Datang di Bahasa Go',
            body: 'Go (atau Golang) adalah bahasa pemrograman modern yang cepat, ringkas, dan sangat populer untuk backend, microservices, dan cloud. Setiap program Go yang bisa dijalankan dimulai dari `package main` dan fungsi `func main()`.',
            codeExample: `package main

import "fmt"

func main() {
    fmt.Println("Selamat belajar Go!")
}`,
            codeCaption: 'Program Go paling dasar',
          },
          {
            heading: 'Fungsi fmt.Println',
            body: 'Package `fmt` (singkatan dari format) menyediakan fungsi `fmt.Println(...)` untuk mencetak teks ke layar dan otomatis menambahkan baris baru di akhirnya. Pastikan teks dibungkus tanda kutip ganda `"..."`.',
          },
        ],
        taskTitle: 'Cetak sapaan pertamamu',
        taskSteps: [
          'Lengkapi fungsi `main()` di editor sebelah kanan.',
          'Gunakan `fmt.Println` untuk mencetak teks persis: `Halo, Go!`',
          'Klik tombol **Periksa Jawaban** untuk menguji hasilnya.',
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
          'Gunakan fungsi `fmt.Println("...")` di dalam blok `func main()`.',
          'Perhatikan huruf besar dan tanda baca: `"Halo, Go!"` (huruf H dan G kapital, diikuti koma dan tanda seru).',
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
        summary: 'Pelajari perbedaan fmt.Print dan fmt.Println serta cara menulis komentar.',
        kind: 'lesson',
        xp: 15,
        estimatedMinutes: 4,
        sections: [
          {
            heading: 'Komentar di Go',
            body: 'Komentar adalah catatan untuk manusia yang diabaikan oleh komputer saat program berjalan. Gunakan `//` untuk komentar satu baris dan `/* ... */` untuk komentar beberapa baris.',
            codeExample: `// Ini komentar satu baris
/* Ini komentar
   lebih dari satu baris */
fmt.Println("Baris 1")
fmt.Println("Baris 2")`,
          },
          {
            heading: 'fmt.Print vs fmt.Println',
            body: '`fmt.Println` selalu berpindah ke baris baru setelah mencetak, sedangkan `fmt.Print` menyambung output pada baris yang sama.',
            codeExample: `fmt.Print("Belajar ")
fmt.Println("Go")
// Output: Belajar Go`,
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
          'Kamu cukup menambahkan dua pemanggilan `fmt.Println(...)` lagi di bawah baris pertama.',
          'Pastikan teksnya persis: `"Bahasa: Go"` dan `"Status: Siap Ngoding"`.',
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
        intro: 'Sebelum lanjut ke variabel, jawab 3 pertanyaan singkat ini untuk memastikan fondasi Go kamu kuat.',
        questions: [
          {
            prompt: 'Fungsi apa yang menjadi titik awal eksekusi setiap program Go?',
            options: ['func start()', 'func main()', 'func run()', 'func init()'],
            correctIndex: 1,
            explanation: 'Setiap program Go yang dapat dijalankan (executable) harus berada di package main dan dimulai dari func main().',
          },
          {
            prompt: 'Apa output dari potongan kode berikut?',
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
            explanation: 'fmt.Print tidak menambahkan spasi otomatis antar string maupun baris baru, sehingga ketiganya bergabung menjadi "GoLang!".',
          },
          {
            prompt: 'Manakah penulisan komentar satu baris yang benar di Go?',
            options: ['# Ini komentar', '-- Ini komentar', '// Ini komentar', '<!-- Ini komentar -->'],
            correctIndex: 2,
            explanation: 'Go menggunakan // untuk komentar satu baris dan /* ... */ untuk komentar multi-baris.',
          },
        ],
      },
    ],
  },
  {
    id: 'bab-2',
    number: 2,
    title: 'Variabel & Tipe Data',
    subtitle: 'Simpan data dengan tipe statis Go: int, float64, string, bool, dan konstanta.',
    lessons: [
      {
        id: 'go-04-variabel',
        number: 4,
        chapterId: 'bab-2',
        title: 'Deklarasi Variabel dengan var',
        summary: 'Kenali tipe data dasar Go dan cara mendeklarasikan variabel secara eksplisit.',
        kind: 'lesson',
        xp: 20,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Tipe Data Dasar di Go',
            body: 'Go adalah bahasa bertipe statis (*statically typed*), artinya setiap variabel memiliki tipe data yang jelas:\n- `int` untuk bilangan bulat (`10`, `-5`)\n- `float64` untuk angka desimal (`3.14`, `98.5`)\n- `string` untuk teks (`"Halo"`)\n- `bool` untuk nilai benar/salah (`true`, `false`)',
            codeExample: `var nama string = "Raka"
var umur int = 21
var tinggi float64 = 172.5
var aktif bool = true`,
          },
          {
            heading: 'Zero Value (Nilai Bawaan)',
            body: 'Jika kamu mendeklarasikan variabel tanpa nilai awal (`var skor int`), Go otomatis memberinya nilai awal aman: `0` untuk angka, `""` untuk string, dan `false` untuk bool.',
          },
        ],
        taskTitle: 'Buat 3 variabel bertipe eksplisit',
        taskSteps: [
          'Deklarasikan variabel `var bahasa string = "Go"`',
          'Deklarasikan variabel `var tahun int = 2009`',
          'Deklarasikan variabel `var cepat bool = true`',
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
          'Gunakan pola `var namaVariabel tipeData = nilai`.',
          'Contoh baris pertama: `var bahasa string = "Go"`.',
          'Di akhir, panggil `fmt.Println(bahasa, tahun, cepat)`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Mencetak Go 2009 true',
            expectedOutput: 'Go 2009 true',
            requiredCodePattern: {
              regex: '\\bvar\\s+',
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
        summary: 'Tulis variabel lebih cepat dengan operator := dan buat nilai tetap dengan const.',
        kind: 'lesson',
        xp: 20,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Operator Short Declaration (:=)',
            body: 'Di dalam fungsi, developer Go paling sering memakai `:=`. Go akan menebak tipe datanya secara otomatis dari nilai yang diberikan.',
            codeExample: `kota := "Bandung"     // otomatis bertipe string
populasi := 2500000   // otomatis bertipe int
rating := 4.9         // otomatis bertipe float64`,
          },
          {
            heading: 'Konstanta dengan const',
            body: 'Gunakan `const` untuk nilai yang tidak boleh berubah sepanjang program berjalan, seperti nilai Pi atau batas maksimum.',
            codeExample: `const pi = 3.14
const batasSkor = 100`,
          },
        ],
        taskTitle: 'Hitung keliling lingkaran',
        taskSteps: [
          'Buat konstanta `const pi = 3.14`.',
          'Buat variabel `radius := 10.0` menggunakan `:=`.',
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
          'Mulai dengan `const pi = 3.14` dan `radius := 10.0`.',
          'Gunakan rumus `keliling := 2 * pi * radius`.',
          'Cetak dengan `fmt.Println(keliling)` — hasilnya adalah `62.8`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Hasil keliling = 62.8',
            expectedOutput: '62.8',
            requiredCodePattern: {
              regex: '\\bconst\\s+pi\\b',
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
        summary: 'Kendalikan format string, angka desimal, dan tipe data menggunakan format verbs.',
        kind: 'lesson',
        xp: 20,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Format Verbs yang Paling Sering Dipakai',
            body: '`fmt.Printf` memungkinkan kamu menyisipkan nilai ke dalam template teks dengan kode khusus (format verb):\n- `%s` untuk string\n- `%d` untuk bilangan bulat (`int`)\n- `%.2f` untuk desimal dengan 2 angka di belakang koma\n- `%v` untuk nilai apapun secara otomatis\n- `%T` untuk mencetak nama tipe datanya\n\nCatatan penting: `fmt.Printf` tidak menambah baris baru otomatis, jadi tambahkan `\\n` di akhir string.',
            codeExample: `produk := "Kopi"
jumlah := 2
harga := 18.5

fmt.Printf("%dx %s = Rp%.2f\\n", jumlah, produk, float64(jumlah)*harga)
// Output: 2x Kopi = Rp37.00`,
          },
        ],
        taskTitle: 'Format laporan nilai ujian',
        taskSteps: [
          'Gunakan variabel `nama := "Dina"`, `ujian := 3`, dan `rataRata := 91.6667`.',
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
          'Gunakan `%s` untuk `nama`, `%d` untuk `ujian`, dan `%.2f` untuk `rataRata`.',
          'Format lengkapnya: `fmt.Printf("%s menyelesaikan %d ujian dengan rata-rata %.2f\\n", nama, ujian, rataRata)`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Format teks dan 2 angka desimal tepat',
            expectedOutput: 'Dina menyelesaikan 3 ujian dengan rata-rata 91.67',
            requiredCodePattern: {
              regex: 'fmt\\.Printf\\s*\\(',
              message: 'Gunakan fmt.Printf untuk memformat output.',
            },
          },
        ],
      },
      {
        id: 'go-07-tantangan-profil',
        number: 7,
        chapterId: 'bab-2',
        title: 'Tantangan Bab 2: Kartu Profil Developer',
        summary: 'Gabungkan variabel, konstanta, dan fmt.Printf untuk membuat ringkasan profil.',
        kind: 'challenge',
        xp: 30,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Tantangan Praktik',
            body: 'Saatnya mempraktikkan semua materi Bab 2 tanpa contoh langsung! Buatlah program yang menampilkan kartu profil developer dengan rapi.',
          },
        ],
        taskTitle: 'Tampilkan Kartu Profil',
        taskSteps: [
          'Buat variabel `nama := "Budi"`, `level := 5`, `xp := 420.5`, dan `pro := true`.',
          'Cetak 4 baris berikut dengan format persis:\n`Developer: Budi`\n`Level: 5`\n`Total XP: 420.5`\n`Akses Tanpa Limit: true`',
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
          'Kamu bisa memakai `fmt.Printf` atau `fmt.Println("Developer:", nama)` — keduanya valid!',
          'Untuk `Total XP: 420.5`, pakai `%.1f` atau `fmt.Println("Total XP:", xp)`.',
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
    subtitle: 'Lakukan perhitungan, perbandingan logika, dan baca input interaktif.',
    lessons: [
      {
        id: 'go-08-aritmatika',
        number: 8,
        chapterId: 'bab-3',
        title: 'Operator Aritmatika',
        summary: 'Gunakan +, -, *, /, % serta pahami pembagian bilangan bulat di Go.',
        kind: 'lesson',
        xp: 20,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Aritmatika Dasar & Pembagian Integer',
            body: 'Go mendukung `+`, `-`, `*`, `/`, dan `%` (sisa bagi/modulo). Perhatian khusus: jika dua angka bertipe `int` dibagi (misalnya `17 / 5`), hasilnya juga `int` (`3`), bukan `3.4`! Untuk mendapatkan desimal, konversi ke `float64`.',
            codeExample: `a := 17
b := 5
fmt.Println(a / b) // 3 (pembagian bulat)
fmt.Println(a % b) // 2 (sisa bagi)
a++                // a menjadi 18`,
          },
        ],
        taskTitle: 'Bagi apel ke dalam kotak',
        taskSteps: [
          'Terdapat `totalApel := 29` dan `kapasitasKotak := 6`.',
          'Hitung berapa kotak penuh yang terisi (`kotakPenuh := totalApel / kapasitasKotak`).',
          'Hitung berapa apel yang tersisa (`sisa := totalApel % kapasitasKotak`).',
          'Cetak hasil dengan format: `Kotak penuh: 4, Sisa apel: 5`.',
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
          'Pembagian bulat: `kotakPenuh := totalApel / kapasitasKotak`.',
          'Sisa bagi: `sisa := totalApel % kapasitasKotak`.',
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
        summary: 'Evaluasi ekspresi boolean dengan ==, !=, <, >, &&, ||, dan !.',
        kind: 'lesson',
        xp: 20,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Menghasilkan Nilai Boolean',
            body: 'Operator perbandingan (`==`, `!=`, `<`, `<=`, `>`, `>=`) selalu menghasilkan `bool` (`true` atau `false`). Kita bisa menggabungkan syarat menggunakan:\n- `&&` (DAN — keduanya harus benar)\n- `||` (ATAU — salah satu benar)\n- `!` (BUKAN — membalik nilai boolean)',
            codeExample: `umur := 20
punyaTiket := true
bolehMasuk := umur >= 17 && punyaTiket
fmt.Println(bolehMasuk) // true`,
          },
        ],
        taskTitle: 'Cek syarat diskon member',
        taskSteps: [
          'Diberikan `totalBelanja := 150000` dan `isMember := false`.',
          'Buat variabel `dapatDiskon` yang bernilai `true` jika `totalBelanja >= 100000 || isMember`.',
          'Buat variabel `dapatBonus` yang bernilai `true` jika `totalBelanja >= 100000 && isMember`.',
          'Cetak `dapatDiskon` di baris pertama dan `dapatBonus` di baris kedua.',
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
          'Operator ATAU di Go adalah `||`, sedangkan DAN adalah `&&`.',
          '`dapatDiskon := totalBelanja >= 100000 || isMember` akan menghasilkan `true`.',
          '`dapatBonus := totalBelanja >= 100000 && isMember` akan menghasilkan `false`.',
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
        summary: 'Buat program interaktif yang menerima data masukan dari pengguna.',
        kind: 'lesson',
        xp: 25,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Mengambil Input Pengguna',
            body: 'Untuk membaca input dari terminal (stdin), Go menyediakan `fmt.Scan(&variabel)`. Perhatikan tanda `&` di depan nama variabel — tanda itu memberi tahu Go alamat memori tempat nilai input harus disimpan.',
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
          'Baca `nama` (string) dan `umur` (int) dari input menggunakan `fmt.Scan(&nama, &umur)`.',
          'Cetak: `Halo <nama>, 5 tahun lagi umurmu <umur+5>`',
          'Pengujian otomatis akan menjalankan kodemu dengan beberapa input berbeda!',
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
          'Gunakan `fmt.Scan(&nama, &umur)` (atau dua kali `fmt.Scan`). Jangan lupa tanda `&`!',
          'Cetak dengan `fmt.Printf("Halo %s, 5 tahun lagi umurmu %d\\n", nama, umur+5)`.',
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
        id: 'go-11-tantangan-suhu',
        number: 11,
        chapterId: 'bab-3',
        title: 'Tantangan Bab 3: Konverter Suhu Celcius',
        summary: 'Baca suhu Celcius dari input dan ubah ke Fahrenheit dengan rumus akurat.',
        kind: 'challenge',
        xp: 35,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Rumus Konversi',
            body: 'Konversi suhu dari Celcius (`C`) ke Fahrenheit (`F`) menggunakan rumus:\n`F = (C * 9.0 / 5.0) + 32.0`\n\nPastikan memakai `float64` agar tidak terpotong pembagian integer.',
          },
        ],
        taskTitle: 'Konversi Celcius ke Fahrenheit',
        taskSteps: [
          'Baca sebuah angka desimal `celcius` (`var celcius float64`) menggunakan `fmt.Scan(&celcius)`.',
          'Hitung nilai Fahrenheit.',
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
          'Rumus: `fahrenheit := (celcius * 9.0 / 5.0) + 32.0`.',
          'Gunakan `fmt.Printf("%.1f C = %.1f F\\n", celcius, fahrenheit)`.',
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
    subtitle: 'Buat program mengambil keputusan cerdas menggunakan if-else dan switch.',
    lessons: [
      {
        id: 'go-12-if-else',
        number: 12,
        chapterId: 'bab-4',
        title: 'Percabangan if, else if, dan else',
        summary: 'Kendalikan jalannya program berdasarkan kondisi yang terpenuhi.',
        kind: 'lesson',
        xp: 20,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Sintaks if di Go',
            body: 'Berbeda dari C/Java/JavaScript, kondisi `if` di Go **tidak memakai tanda kurung** `(...)`, tetapi blok `{ ... }` wajib selalu ditulis.',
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
          'Baca satu bilangan bulat `n` dari input (`fmt.Scan(&n)`).',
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
          'Bilangan genap memiliki sisa bagi 0 saat dibagi 2 (`n%2 == 0`).',
          'Pastikan tanda `{` berada di baris yang sama dengan `if` dan `else`.',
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
        summary: 'Ganti rantai if-else panjang dengan switch tanpa perlu menulis break.',
        kind: 'lesson',
        xp: 25,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Keunggulan switch di Go',
            body: 'Di Go, setiap `case` otomatis berhenti setelah selesai dieksekusi — kamu **tidak perlu** menulis `break`! Kamu juga bisa mengelompokkan beberapa nilai dalam satu `case` dipisahkan koma.',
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
          'Baca string `hari` dari input.',
          'Gunakan `switch hari` untuk mencetak:\n- `"Sabtu"` atau `"Minggu"` → `Libur`\n- `"Jumat"` → `Hampir Libur`\n- Hari lainnya (`default`) → `Hari Kerja`',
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
          'Gunakan `case "Sabtu", "Minggu":` untuk mencocokkan kedua hari sekaligus.',
          'Tambahkan `case "Jumat":` dan `default:` untuk hari lainnya.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Input: Sabtu -> Libur',
            stdin: 'Sabtu',
            expectedOutput: 'Libur',
            requiredCodePattern: {
              regex: '\\bswitch\\b',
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
        summary: 'Cek pemahamanmu soal aturan if-else dan switch di Go.',
        kind: 'quiz',
        xp: 20,
        estimatedMinutes: 3,
        intro: 'Jawab 3 pertanyaan ini sebelum menghadapi tantangan Bab 4.',
        questions: [
          {
            prompt: 'Apa yang terjadi jika tidak ada kata kunci break di akhir sebuah case pada switch di Go?',
            options: [
              'Program tetap berhenti di case itu secara otomatis',
              'Program otomatis lanjut ke case berikutnya',
              'Terjadi error kompilasi',
              'Switch menjadi infinite loop',
            ],
            correctIndex: 0,
            explanation: 'Di Go, switch tidak melakukan fallthrough secara default. Setiap case otomatis berhenti setelah dieksekusi.',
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
            explanation: 'Kondisi pertama (10 > 5 && 10 < 8) bernilai false, lalu else if (x == 10) bernilai true sehingga mencetak B.',
          },
          {
            prompt: 'Bolehkah kondisi if di Go menggunakan angka langsung seperti `if 1 { ... }`?',
            options: [
              'Boleh, 1 dianggap true',
              'Tidak boleh, kondisi if di Go harus bertipe bool',
              'Boleh hanya untuk tipe int',
              'Boleh jika memakai tanda kurung',
            ],
            correctIndex: 1,
            explanation: 'Go sangat ketat soal tipe data: kondisi if wajib berupa ekspresi bertipe bool.',
          },
        ],
      },
      {
        id: 'go-15-tantangan-grade',
        number: 15,
        chapterId: 'bab-4',
        title: 'Tantangan Bab 4: Penentu Grade Nilai',
        summary: 'Klasifikasikan skor ujian 0–100 menjadi grade A, B, C, atau D.',
        kind: 'challenge',
        xp: 35,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Aturan Penilaian',
            body: 'Buat program yang membaca bilangan bulat `nilai` dari input, lalu cetak grade-nya:\n- `90` ke atas → `A`\n- `80` sampai `89` → `B`\n- `70` sampai `79` → `C`\n- Di bawah `70` → `D`',
          },
        ],
        taskTitle: 'Tentukan Grade Berdasarkan Skor',
        taskSteps: [
          'Baca `nilai` (`int`) dengan `fmt.Scan(&nilai)`.',
          'Gunakan `if / else if / else` atau `switch` tanpa tag (`switch { case nilai >= 90: ... }`).',
          'Cetak satu huruf grade (`A`, `B`, `C`, atau `D`).',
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
          'Periksa dari batas tertinggi dulu: `if nilai >= 90`, lalu `else if nilai >= 80`, lalu `else if nilai >= 70`, dan terakhir `else`.',
          'Kamu juga bisa memakai tagless `switch { case nilai >= 90: ... }` yang sangat idiomatis di Go!',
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
