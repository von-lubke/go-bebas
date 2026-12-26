import { Chapter } from './types';

export const CHAPTERS_PART_2: Chapter[] = [
  {
    id: 'bab-5',
    number: 5,
    title: 'Perulangan (Loops)',
    subtitle: 'Ulangi pekerjaan di program dengan satu kata kunci saja di Go, yaitu for.',
    lessons: [
      {
        id: 'go-16-for-klasik',
        number: 16,
        chapterId: 'bab-5',
        title: 'Perulangan for Klasik',
        summary: 'Pelajari cara mengulang perintah dengan nilai awal, syarat lanjut, dan pembaruan angka.',
        kind: 'lesson',
        xp: 20,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Mengapa kita butuh perulangan?',
            body: 'Bayangkan kamu harus menulis nomor halaman dari 1 sampai 100. Kamu tentu tidak ingin menyalin baris kode yang sama sebanyak 100 kali.\n\nPerulangan membantu komputer mengerjakan tugas berulang secara otomatis. Di Go, tidak ada kata kunci `while` atau `do-while` terpisah, karena semua perulangan memakai `for`.',
          },
          {
            heading: 'Tiga bagian perulangan for',
            body: 'Bentuk paling umum dari `for` memiliki 3 bagian yang dipisah tanda titik koma `;`:\n- **Nilai awal** (`i := 1`) dijalankan sekali sebelum putaran pertama.\n- **Syarat lanjut** (`i <= 5`) dicek sebelum tiap putaran. Selama nilainya benar loop terus berjalan, dan saat salah loop berhenti.\n- **Pembaruan** (`i++`) menambah nilai `i` sebanyak `1` setelah tiap putaran.\n\nKesalahan yang sering terjadi pada pemula adalah menulis `i < n` padahal ingin menghitung sampai `n`. Jika memakai `<`, angka `n` tidak ikut dihitung.',
            codeExample: `for i := 1; i <= 5; i++ {
    fmt.Println("Langkah ke-", i)
}`,
          },
        ],
        taskTitle: 'Jumlahkan angka 1 sampai N',
        taskSteps: [
          'Program sudah menyiapkan variabel `n` dan membacanya dari input dengan `fmt.Scan(&n)`.',
          'Gunakan perulangan `for` dari `1` sampai `n` (pakai `<=` agar angka `n` ikut dihitung).',
          'Tambahkan nilai `i` ke `total` di setiap putaran, lalu biarkan `fmt.Println(total)` mencetak hasilnya.',
        ],
        defaultStdin: '5',
        starterCode: `package main

import "fmt"

func main() {
    var n int
    fmt.Scan(&n)

    total := 0
    // Tulis perulangan for dari 1 sampai n di sini
    

    fmt.Println(total)
}`,
        solutionCode: `package main

import "fmt"

func main() {
    var n int
    fmt.Scan(&n)

    total := 0
    for i := 1; i <= n; i++ {
        total += i
    }

    fmt.Println(total)
}`,
        hints: [
          'Tulis kepala perulangan `for i := 1; i <= n; i++ { }` tepat di bawah `total := 0`.',
          'Di dalam kurung kurawal, tulis `total += i`. Bentuk ini sama dengan `total = total + i`.',
          'Coba telusuri jika `n = 5`. Program menghitung `1 + 2 + 3 + 4 + 5`, lalu mencetak `15`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'n = 5 -> 15',
            stdin: '5',
            expectedOutput: '15',
            requiredCodeCheck: {
              ast: { kind: 'forLoop' },
              message: 'Gunakan perulangan for untuk menghitung jumlah.',
            },
          },
          { id: 'tc-2', label: 'n = 10 -> 55', stdin: '10', expectedOutput: '55' },
          { id: 'tc-3', label: 'n = 1 -> 1', stdin: '1', expectedOutput: '1' },
        ],
      },
      {
        id: 'go-17-while-break-continue',
        number: 17,
        chapterId: 'bab-5',
        title: 'For Gaya While, break, dan continue',
        summary: 'Ubah alur perulangan memakai continue untuk melewati giliran dan break untuk berhenti.',
        kind: 'lesson',
        xp: 25,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'For gaya while, continue, dan break',
            body: 'Kamu bisa menulis `for kondisi { ... }` tanpa nilai awal dan pembaruan, misalnya `for hitung <= 3 { ... }`. Bentuk ini bekerja seperti `while` di bahasa lain, yaitu terus berjalan selama syaratnya benar.\n\nSelain itu, ada dua kata kunci untuk mengatur alur putaran:\n- `continue` melompati sisa kode pada putaran saat ini, lalu langsung lanjut ke putaran berikutnya.\n- `break` menghentikan seluruh perulangan saat itu juga, seperti saat kamu sudah menemukan barang yang dicari.',
          },
          {
            heading: 'Membaca contoh alur loop',
            body: 'Pada contoh di bawah, saat `i == 3`, `continue` membuat `fmt.Println(i)` dilewati sehingga angka `3` tidak tercetak. Saat `i == 5`, `break` langsung mengakhiri perulangan sehingga angka `5` dan `6` tidak diproses.\n\nHati-hati saat memakai gaya `while`. Jika kamu lupa mengubah variabel syarat di dalam loop, program akan berulang terus tanpa berhenti.',
            codeExample: `for i := 1; i <= 6; i++ {
    if i == 3 {
        continue // lewati 3
    }
    if i == 5 {
        break // berhenti di 5
    }
    fmt.Println(i)
}
// Output: 1, 2, 4`,
          },
        ],
        taskTitle: 'Cetak angka ganjil sampai batas N',
        taskSteps: [
          'Program sudah membaca angka bulat `n` dari input.',
          'Buat perulangan `for` dari `i := 1` sampai `i <= n`.',
          'Periksa apakah `i` genap dengan `i%2 == 0`. Jika benar, jalankan `continue` untuk melewati angka itu.',
          'Cetak setiap bilangan ganjil di baris baru dengan `fmt.Println(i)`.',
        ],
        defaultStdin: '8',
        starterCode: `package main

import "fmt"

func main() {
    var n int
    fmt.Scan(&n)

    // Cetak angka ganjil dari 1 hingga n menggunakan continue
    
}`,
        solutionCode: `package main

import "fmt"

func main() {
    var n int
    fmt.Scan(&n)

    for i := 1; i <= n; i++ {
        if i%2 == 0 {
            continue
        }
        fmt.Println(i)
    }
}`,
        hints: [
          'Tulis `for i := 1; i <= n; i++ {`.',
          'Periksa angka genap terlebih dahulu dengan `if i%2 == 0 { continue }`. Tanda `%` mengambil sisa pembagian, jadi angka genap selalu bersisa `0` saat dibagi `2`.',
          'Di bawah blok `if`, tulis `fmt.Println(i)`. Karena `continue` langsung melompat ke putaran berikutnya, baris ini hanya berjalan untuk angka ganjil.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'n = 8 -> 1, 3, 5, 7',
            stdin: '8',
            expectedOutput: '1\n3\n5\n7',
            requiredCodeCheck: {
              ast: { kind: 'branch', keyword: 'continue' },
              message: 'Latih penggunaan kata kunci continue pada latihan ini.',
            },
          },
          { id: 'tc-2', label: 'n = 5 -> 1, 3, 5', stdin: '5', expectedOutput: '1\n3\n5' },
        ],
      },
      {
        id: 'go-q05-perulangan',
        number: 20,
        chapterId: 'bab-5',
        title: 'Kuis Cepat: Perulangan for, break & continue',
        summary: 'Review cepat bentuk loop for, cara kerja break, dan perbedaan dengan continue.',
        kind: 'quiz',
        xp: 20,
        estimatedMinutes: 3,
        intro: 'Uji pemahamanmu tentang perulangan Go sebelum menaklukkan tantangan FizzBuzz.',
        questions: [
          {
            prompt: 'Kata kunci perulangan apa saja yang dimiliki bahasa Go?',
            options: [
              'for, while, dan do-while',
              'Hanya for untuk semua jenis perulangan',
              'loop dan repeat',
              'foreach dan while saja',
            ],
            correctIndex: 1,
            explanation: 'Go menyederhanakan perulangan dengan hanya memiliki satu kata kunci yaitu for, yang bisa dipakai gaya klasik, gaya while, maupun loop tanpa syarat.',
          },
          {
            prompt: 'Apa perbedaan utama antara break dan continue di dalam loop?',
            options: [
              'break menghentikan loop seluruhnya, sedangkan continue melewati sisa putaran saat ini dan lanjut ke putaran berikutnya',
              'continue menghentikan seluruh program, sedangkan break mengulang dari awal',
              'Keduanya melakukan hal yang sama persis',
              'break hanya bisa dipakai di switch',
            ],
            correctIndex: 0,
            explanation: 'break langsung keluar dari perulangan, sementara continue hanya melompati sisa kode pada iterasi aktif lalu melanjutkan ke iterasi selanjutnya.',
          },
          {
            prompt: 'Berapa kali tubuh loop for i := 1; i <= 4; i++ dijalankan?',
            options: ['3 kali', '4 kali', '5 kali', 'Tidak berhenti (infinite loop)'],
            correctIndex: 1,
            explanation: 'Nilai i berjalan dari 1, 2, 3, lalu 4 (total 4 kali). Saat i menjadi 5, syarat i <= 4 bernilai false sehingga loop berhenti.',
          },
        ],
      },
      {
        id: 'go-18-tantangan-fizzbuzz',
        number: 18,
        chapterId: 'bab-5',
        title: 'Tantangan Bab 5: FizzBuzz Klasik',
        summary: 'Latih gabungan perulangan for dan kondisi if pada soal klasik FizzBuzz.',
        kind: 'challenge',
        xp: 40,
        estimatedMinutes: 7,
        sections: [
          {
            heading: 'Memahami aturan FizzBuzz',
            body: 'Dalam FizzBuzz, kamu memeriksa setiap angka `i` dari `1` sampai `n`. Istilah **habis dibagi** artinya sisa pembagiannya `0`, yang di Go dicek memakai tanda `%`.\n- Jika habis dibagi **3 dan 5**, cetak `FizzBuzz`.\n- Jika hanya habis dibagi **3**, cetak `Fizz`.\n- Jika hanya habis dibagi **5**, cetak `Buzz`.\n- Selain itu, cetak angkanya sendiri.',
          },
          {
            heading: 'Mengapa urutan if sangat penting?',
            body: 'Go hanya menjalankan cabang `if` pertama yang bernilai benar. Jika kamu mengecek `i%3 == 0` lebih dulu, angka `15` akan mencetak `Fizz` dan tidak pernah sampai ke pengecekan `FizzBuzz`.\n\nKarena itu, selalu taruh kondisi yang paling ketat (`i%3 == 0 && i%5 == 0`) di baris paling atas.',
          },
        ],
        taskTitle: 'Implementasikan FizzBuzz 1 sampai N',
        taskSteps: [
          'Program sudah membaca bilangan bulat `n` dari input.',
          'Buat perulangan `for` dari `1` sampai `n`.',
          'Periksa kelipatan `3` dan `5` paling awal (`i%3 == 0 && i%5 == 0` atau `i%15 == 0`), lalu cetak `FizzBuzz`.',
          'Setelah itu periksa kelipatan `3` (`Fizz`), lalu kelipatan `5` (`Buzz`), dan selain itu cetak angka `i`.',
        ],
        defaultStdin: '15',
        starterCode: `package main

import "fmt"

func main() {
    var n int
    fmt.Scan(&n)

    // Tulis solusi FizzBuzz di sini
    
}`,
        solutionCode: `package main

import "fmt"

func main() {
    var n int
    fmt.Scan(&n)

    for i := 1; i <= n; i++ {
        if i%3 == 0 && i%5 == 0 {
            fmt.Println("FizzBuzz")
        } else if i%3 == 0 {
            fmt.Println("Fizz")
        } else if i%5 == 0 {
            fmt.Println("Buzz")
        } else {
            fmt.Println(i)
        }
    }
}`,
        hints: [
          'Mulai perulangan dengan `for i := 1; i <= n; i++`.',
          'Tulis cabang pertama `if i%3 == 0 && i%5 == 0 { fmt.Println("FizzBuzz") }`.',
          'Lanjutkan dengan `else if i%3 == 0 { fmt.Println("Fizz") }`, lalu `else if i%5 == 0 { fmt.Println("Buzz") }`, dan tutup dengan `else { fmt.Println(i) }`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'n = 6',
            stdin: '6',
            expectedOutput: '1\n2\nFizz\n4\nBuzz\nFizz',
          },
          {
            id: 'tc-2',
            label: 'n = 15 (mencakup FizzBuzz)',
            stdin: '15',
            expectedOutput: '1\n2\nFizz\n4\nBuzz\nFizz\n7\n8\nFizz\nBuzz\n11\nFizz\n13\n14\nFizzBuzz',
          },
        ],
      },
    ],
  },
  {
    id: 'bab-6',
    number: 6,
    title: 'Fungsi (Functions)',
    subtitle: 'Bagi program menjadi fungsi kecil yang rapi, kembalikan banyak nilai, pakai variadik, dan defer.',
    lessons: [
      {
        id: 'go-19-fungsi-dasar',
        number: 19,
        chapterId: 'bab-6',
        title: 'Membuat Fungsi dengan Parameter & Return',
        summary: 'Tulis blok kode bernama yang bisa menerima input dan mengembalikan hasil.',
        kind: 'lesson',
        xp: 25,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Fungsi itu seperti mesin pembuat jus',
            body: 'Bayangkan sebuah fungsi sebagai mesin pembuat jus. Kamu memasukkan buah, mesin memprosesnya, lalu keluar segelas jus.\n- **Parameter** adalah bahan masukan yang kamu kirim ke dalam fungsi.\n- **Return** adalah hasil yang dikirim kembali oleh fungsi ke pemanggilnya.\n\nDengan fungsi, kamu bisa menulis satu logika lalu memakainya berulang kali di tempat berbeda.',
          },
          {
            heading: 'Menulis fungsi di Go',
            body: 'Di Go, tipe parameter ditulis **setelah** nama parameter. Jika dua parameter yang berurutan memiliki tipe sama, kamu boleh menyingkatnya menjadi `(a, b int)`. Tipe nilai kembali ditulis setelah kurung tutup parameter.\n\nJangan lupa menulis kata kunci `return` di dalam fungsi yang memiliki tipe nilai kembali. Jika `return` tertinggal, Go akan menolak menjalankan kode.',
            codeExample: `func tambah(a, b int) int {
    return a + b
}

func main() {
    hasil := tambah(8, 12)
    fmt.Println(hasil) // 20
}`,
          },
        ],
        taskTitle: 'Buat fungsi luasPersegiPanjang',
        taskSteps: [
          'Buat fungsi `luasPersegiPanjang` di atas `func main()` dengan parameter `panjang, lebar int` dan nilai kembali `int`.',
          'Di dalam tubuh fungsi, kembalikan hasil perkalian `panjang * lebar`.',
          'Fungsi `main()` sudah membaca `p` dan `l` dari input lalu mencetak `luasPersegiPanjang(p, l)`.',
        ],
        defaultStdin: '7 4',
        starterCode: `package main

import "fmt"

// Buat fungsi luasPersegiPanjang di sini


func main() {
    var p, l int
    fmt.Scan(&p, &l)
    fmt.Println(luasPersegiPanjang(p, l))
}`,
        solutionCode: `package main

import "fmt"

func luasPersegiPanjang(panjang, lebar int) int {
    return panjang * lebar
}

func main() {
    var p, l int
    fmt.Scan(&p, &l)
    fmt.Println(luasPersegiPanjang(p, l))
}`,
        hints: [
          'Mulai dengan kerangka `func luasPersegiPanjang(panjang, lebar int) int { }` di luar `func main()`.',
          'Di dalam kurung kurawal, tulis `return panjang * lebar`.',
          'Pastikan ejaan nama fungsi persis `luasPersegiPanjang`, termasuk huruf besar dan kecilnya.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: '7 x 4 = 28',
            stdin: '7 4',
            expectedOutput: '28',
            requiredCodeCheck: {
              ast: { kind: 'funcDecl', name: 'luasPersegiPanjang' },
              message: 'Pastikan kamu mendefinisikan fungsi bernama luasPersegiPanjang.',
            },
          },
          { id: 'tc-2', label: '12 x 5 = 60', stdin: '12 5', expectedOutput: '60' },
        ],
      },
      {
        id: 'go-20-multi-return-error',
        number: 20,
        chapterId: 'bab-6',
        title: 'Multiple Return & Error Handling',
        summary: 'Pelajari kebiasaan khas Go, yaitu mengembalikan hasil sekaligus pesan error dari satu fungsi.',
        kind: 'lesson',
        xp: 30,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Mengembalikan dua hal sekaligus',
            body: 'Bayangkan kamu memesan makanan ke pelayan. Pelayan bisa pulang membawa makanan yang berhasil dibuat, atau membawa catatan bahwa bahannya habis.\n\nDi Go, satu fungsi bisa mengembalikan dua nilai sekaligus (**multiple return**). Cara ini dipakai untuk **error handling**, yaitu menangani masalah dengan tenang agar program tidak berhenti mendadak. Nilai `nil` artinya kosong atau tidak ada error.',
          },
          {
            heading: 'Pola hasil dan error di Go',
            body: 'Tulis kedua tipe nilai kembali di dalam tanda kurung, seperti `(float64, error)`. Saat terjadi kesalahan, kembalikan nilai awal (`0`) bersama `errors.New("pesan")`. Saat berhasil, kembalikan hasil hitungan bersama `nil`.\n\nSaat memanggil fungsi itu di `main()`, tangkap kedua nilainya seperti `hasil, err := bagi(a, b)`, lalu cek `if err != nil` terlebih dulu sebelum memakai `hasil`. Pastikan jumlah dan urutan nilai setelah `return` selalu cocok dengan deklarasinya.',
            codeExample: `import (
    "errors"
    "fmt"
)

func bagi(a, b float64) (float64, error) {
    if b == 0 {
        return 0, errors.New("tidak bisa dibagi nol")
    }
    return a / b, nil
}`,
          },
        ],
        taskTitle: 'Buat fungsi pembagian aman',
        taskSteps: [
          'Lengkapi fungsi `bagi(a, b float64) (float64, error)`.',
          'Jika `b == 0`, kembalikan `0, errors.New("pembagi tidak boleh nol")`.',
          'Jika `b != 0`, kembalikan `a / b, nil`.',
          'Fungsi `main()` sudah memanggil `bagi(a, b)`. Saat error, outputnya `Error: pembagi tidak boleh nol`. Saat berhasil, outputnya berformat dua angka desimal seperti `2.50`.',
        ],
        defaultStdin: '10 4',
        starterCode: `package main

import (
    "errors"
    "fmt"
)

func bagi(a, b float64) (float64, error) {
    // Cek apakah b == 0, lalu kembalikan hasil dan error
    
}

func main() {
    var a, b float64
    fmt.Scan(&a, &b)

    hasil, err := bagi(a, b)
    if err != nil {
        fmt.Println("Error:", err)
        return
    }
    fmt.Printf("%.2f\\n", hasil)
}`,
        solutionCode: `package main

import (
    "errors"
    "fmt"
)

func bagi(a, b float64) (float64, error) {
    if b == 0 {
        return 0, errors.New("pembagi tidak boleh nol")
    }
    return a / b, nil
}

func main() {
    var a, b float64
    fmt.Scan(&a, &b)

    hasil, err := bagi(a, b)
    if err != nil {
        fmt.Println("Error:", err)
        return
    }
    fmt.Printf("%.2f\\n", hasil)
}`,
        hints: [
          'Cek pembagi nol dulu dengan `if b == 0 { return 0, errors.New("pembagi tidak boleh nol") }`.',
          'Pastikan teks pesan error persis `"pembagi tidak boleh nol"` dengan huruf kecil semua.',
          'Di bawah blok `if`, tulis `return a / b, nil` untuk kasus normal.',
        ],
        testCases: [
          { id: 'tc-1', label: '10 / 4 = 2.50', stdin: '10 4', expectedOutput: '2.50' },
          { id: 'tc-2', label: '10 / 0 -> Error ditangani', stdin: '10 0', expectedOutput: 'Error: pembagi tidak boleh nol' },
        ],
      },
      {
        id: 'go-21-variadik-defer',
        number: 21,
        chapterId: 'bab-6',
        title: 'Fungsi Variadik (...int) & defer',
        summary: 'Terima jumlah argumen yang bebas dengan ... dan tunda satu perintah dengan defer.',
        kind: 'lesson',
        xp: 25,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Fungsi variadik untuk argumen bebas jumlah',
            body: 'Bayangkan sebuah keranjang belanja. Kamu bisa memasukkan 2 buah atau 10 buah ke dalam keranjang yang sama.\n\nFungsi **variadik** adalah fungsi yang boleh menerima jumlah argumen yang tidak tetap. Cukup tambahkan tanda `...` sebelum tipe parameter (`angka ...int`). Di dalam fungsi, Go memperlakukan `angka` seperti **slice**, yaitu daftar data yang bisa kamu telusuri dengan `for _, v := range angka`.',
            codeExample: `func jumlahkan(angka ...int) int {
    total := 0
    for _, v := range angka {
        total += v
    }
    return total
}
// Bisa dipanggil: jumlahkan(1, 2) atau jumlahkan(1, 2, 3, 4)`,
          },
          {
            heading: 'Menunda perintah dengan defer',
            body: 'Kata kunci `defer` menunda satu perintah agar tidak langsung dijalankan saat itu juga. Go menyimpannya, lalu menjalankannya tepat sebelum fungsi pembungkusnya selesai.\n\nJika ada beberapa `defer`, Go menjalankannya dengan urutan **LIFO** (terakhir masuk, pertama keluar), seperti tumpukan piring di dapur di mana piring paling atas diambil lebih dulu. Fitur ini membantu merapikan tugas penutup di akhir fungsi.',
          },
        ],
        taskTitle: 'Buat fungsi cariMaks variadik',
        taskSteps: [
          'Lengkapi fungsi `cariMaks(angka ...int) int` untuk mencari dan mengembalikan angka terbesar dari semua argumen.',
          'Asumsikan minimal ada 1 angka yang dikirim ke fungsi.',
          'Di `main()`, sudah ada `defer fmt.Println("Selesai")`. Output harus menampilkan `15`, lalu `-2`, dan terakhir `Selesai`.',
        ],
        starterCode: `package main

import "fmt"

func cariMaks(angka ...int) int {
    // Asumsikan minimal ada 1 angka. Cari dan kembalikan nilai terbesarnya!
    
}

func main() {
    defer fmt.Println("Selesai")
    fmt.Println(cariMaks(3, 9, 2, 15, 7))
    fmt.Println(cariMaks(-5, -2, -10))
}`,
        solutionCode: `package main

import "fmt"

func cariMaks(angka ...int) int {
    maks := angka[0]
    for _, n := range angka {
        if n > maks {
            maks = n
        }
    }
    return maks
}

func main() {
    defer fmt.Println("Selesai")
    fmt.Println(cariMaks(3, 9, 2, 15, 7))
    fmt.Println(cariMaks(-5, -2, -10))
}`,
        hints: [
          'Simpan angka pertama sebagai patokan awal dengan `maks := angka[0]`. Jangan mulai dari `0`, karena jika semua angka bernilai negatif seperti `-5, -2, -10`, nilai terbesarnya bukan `0`.',
          'Telusuri semua angka memakai `for _, n := range angka`. Di dalamnya, jika `n > maks`, ubah `maks = n`.',
          'Setelah loop selesai, tulis `return maks`. Perintah `defer fmt.Println("Selesai")` di `main()` otomatis tercetak di baris paling terakhir.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Nilai maksimum positif, negatif, dan urutan defer benar',
            expectedOutput: '15\n-2\nSelesai',
          },
        ],
      },
      {
        id: 'go-q06-fungsi',
        number: 25,
        chapterId: 'bab-6',
        title: 'Kuis Cepat: Fungsi, Error & defer',
        summary: 'Cek pemahaman tentang multiple return, pola if err != nil, variadik, dan urutan defer.',
        kind: 'quiz',
        xp: 20,
        estimatedMinutes: 3,
        intro: 'Pastikan konsep fungsi Go sudah mantap sebelum mengerjakan Tantangan Statistik Nilai.',
        questions: [
          {
            prompt: 'Bagaimana kebiasaan idiomatis Go saat sebuah fungsi bisa gagal (misalnya pembagian dengan nol)?',
            options: [
              'Mengembalikan nilai error sebagai nilai kembali kedua dan mengecek if err != nil',
              'Mengembalikan string "ERROR" saja',
              'Membiarkan program langsung berhenti sendiri',
              'Menulis try-catch seperti bahasa lain',
            ],
            correctIndex: 0,
            explanation: 'Di Go, error adalah nilai biasa yang dikembalikan bersama hasil utama lalu dicek secara eksplisit memakai if err != nil.',
          },
          {
            prompt: 'Jika kita memanggil defer fmt.Println("A") lalu di baris berikutnya defer fmt.Println("B"), mana yang tercetak lebih dulu saat fungsi berakhir?',
            options: [
              'A lalu B',
              'B lalu A (urutan LIFO / terakhir masuk, pertama keluar)',
              'Keduanya tidak pernah dicetak',
              'Urutannya selalu acak',
            ],
            correctIndex: 1,
            explanation: 'defer bekerja seperti tumpukan piring (LIFO): perintah defer yang paling akhir didaftarkan akan dijalankan paling pertama saat fungsi selesai.',
          },
          {
            prompt: 'Apa arti tanda tiga titik pada parameter func jumlah(angka ...int) int?',
            options: [
              'Fungsi wajib menerima tepat 3 angka',
              'Fungsi variadik yang bisa menerima berapa saja argumen bertipe int',
              'Parameter angka boleh bertipe string',
              'Menandakan fungsi belum selesai ditulis',
            ],
            correctIndex: 1,
            explanation: 'Parameter variadik (...int) menerima nol atau lebih argumen int dan di dalam fungsi dapat diperlakukan seperti slice []int.',
          },
        ],
      },
      {
        id: 'go-22-tantangan-statistik',
        number: 22,
        chapterId: 'bab-6',
        title: 'Tantangan Bab 6: Statistik Nilai',
        summary: 'Gunakan fungsi dengan dua nilai kembali untuk menghitung total dan rata-rata nilai.',
        kind: 'challenge',
        xp: 35,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Menghitung dua hasil dalam satu fungsi',
            body: 'Kamu bisa menggabungkan **multiple return** dan perulangan untuk mengembalikan `total` (`int`) sekaligus `rataRata` (`float64`) dari satu slice angka.',
          },
          {
            heading: 'Hati-hati saat membagi bilangan bulat',
            body: 'Di Go, pembagian `int` dengan `int` akan membuang angka di belakang koma. Supaya rata-rata tetap akurat, ubah dulu `total` dan `len(data)` memakai `float64(...)` sebelum membagi.',
          },
        ],
        taskTitle: 'Hitung total dan rata-rata slice',
        taskSteps: [
          'Lengkapi fungsi `statistik(data []int) (int, float64)`.',
          'Jumlahkan seluruh elemen di `data` ke variabel `total`.',
          'Hitung rata-rata dengan `float64(total) / float64(len(data))`, lalu kembalikan `total` dan rata-rata tersebut.',
          'Fungsi `main()` sudah memakai `[]int{80, 70, 90, 60}` dan mencetak `Total: 300` serta `Rata-rata: 75.00`.',
        ],
        starterCode: `package main

import "fmt"

func statistik(data []int) (int, float64) {
    // Hitung total dan rata-rata dari slice data
    
}

func main() {
    nilai := []int{80, 70, 90, 60}
    total, rata := statistik(nilai)
    fmt.Printf("Total: %d\\nRata-rata: %.2f\\n", total, rata)
}`,
        solutionCode: `package main

import "fmt"

func statistik(data []int) (int, float64) {
    total := 0
    for _, v := range data {
        total += v
    }
    rata := float64(total) / float64(len(data))
    return total, rata
}

func main() {
    nilai := []int{80, 70, 90, 60}
    total, rata := statistik(nilai)
    fmt.Printf("Total: %d\\nRata-rata: %.2f\\n", total, rata)
}`,
        hints: [
          'Buat `total := 0`, lalu jumlahkan isi slice memakai `for _, v := range data { total += v }`.',
          'Hitung `rata := float64(total) / float64(len(data))` supaya pembagian memakai tipe desimal.',
          'Akhiri fungsi dengan `return total, rata`. Urutan ini harus cocok dengan `(int, float64)`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Total 300 dan Rata-rata 75.00',
            expectedOutput: 'Total: 300\nRata-rata: 75.00',
          },
        ],
      },
    ],
  },
  {
    id: 'bab-7',
    number: 7,
    title: 'Array, Slice & Map',
    subtitle: 'Simpan kumpulan data yang bisa bertambah dengan slice, for range, dan map.',
    lessons: [
      {
        id: 'go-23-slice',
        number: 23,
        chapterId: 'bab-7',
        title: 'Slice, append, dan Slicing',
        summary: 'Kenali slice, daftar data di Go yang ukurannya bisa bertambah saat program berjalan.',
        kind: 'lesson',
        xp: 25,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Array tetap, slice bisa tumbuh',
            body: 'Bayangkan kotak telur dengan 6 lubang tetap. Itulah **array** di Go (`[6]int`), karena jumlah isinya tidak bisa ditambah lagi.\n\nBerbeda dengan array, **slice** (`[]int`) seperti daftar belanja di kertas. Tanda kurung sikunya kosong karena ukurannya bebas bertambah saat program berjalan.',
          },
          {
            heading: 'Menambah data dan mengambil sebagian isi',
            body: 'Gunakan `append(slice, itemBaru)` untuk menambah elemen, dan `len(slice)` untuk melihat jumlah elemennya. Kamu juga bisa memotong sebagian isi dengan `buah[1:3]`, artinya ambil dari indeks `1` sampai tepat sebelum indeks `3`.\n\nKesalahan pemula yang paling sering terjadi adalah lupa menyimpan hasil `append` kembali ke variabel (`buah = append(...)`). Selain itu, ingat bahwa indeks selalu dimulai dari `0`, sehingga elemen terakhir ada di `len(slice)-1`.',
            codeExample: `buah := []string{"Apel", "Mangga"}
buah = append(buah, "Jeruk")
fmt.Println(len(buah)) // 3
fmt.Println(buah[1:3]) // [Mangga Jeruk]`,
          },
        ],
        taskTitle: 'Kelola daftar tugas dengan slice',
        taskSteps: [
          'Slice awal `tugas` sudah berisi `"Belajar Go"` dan `"Latihan Kode"`.',
          'Tambahkan `"Buat Proyek"` ke `tugas` memakai `append`.',
          'Cetak jumlah tugas (`len(tugas)`) di baris pertama, sehingga tercetak `3`.',
          'Cetak elemen terakhir (`tugas[len(tugas)-1]`) di baris kedua, sehingga tercetak `Buat Proyek`.',
        ],
        starterCode: `package main

import "fmt"

func main() {
    tugas := []string{"Belajar Go", "Latihan Kode"}

    // Tambahkan "Buat Proyek", lalu cetak panjang slice dan elemen terakhir
    
}`,
        solutionCode: `package main

import "fmt"

func main() {
    tugas := []string{"Belajar Go", "Latihan Kode"}
    tugas = append(tugas, "Buat Proyek")
    fmt.Println(len(tugas))
    fmt.Println(tugas[len(tugas)-1])
}`,
        hints: [
          'Simpan kembali hasil `append` ke variabel `tugas` dengan `tugas = append(tugas, "Buat Proyek")`.',
          'Cetak panjang slice dengan `fmt.Println(len(tugas))`.',
          'Karena indeks mulai dari `0`, elemen ke-3 ada di indeks `2`. Cetak dengan `fmt.Println(tugas[len(tugas)-1])`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Panjang 3 dan elemen terakhir Buat Proyek',
            expectedOutput: '3\nBuat Proyek',
            requiredCodeCheck: {
              ast: { kind: 'call', name: 'append' },
              message: 'Gunakan fungsi bawaan append() untuk menambahkan elemen ke slice.',
            },
          },
        ],
      },
      {
        id: 'go-24-for-range',
        number: 24,
        chapterId: 'bab-7',
        title: 'Iterasi Bersih dengan for range',
        summary: 'Telusuri isi slice satu per satu sambil mendapatkan posisi dan nilainya.',
        kind: 'lesson',
        xp: 25,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Menelusuri isi daftar satu per satu',
            body: 'Membaca isi slice dengan `for range` itu seperti mengecek daftar barang dari atas ke bawah. Kamu tidak perlu mengatur penghitung `i` secara manual atau khawatir melewati batas panjang slice.',
          },
          {
            heading: 'Indeks, salinan nilai, dan blank identifier',
            body: 'Bentuk `for idx, b := range bahasa` memberi dua hal pada setiap putaran, yaitu nomor indeks (`idx`) dan salinan nilainya (`b`).\n\nGo melarang variabel yang dibuat tetapi tidak pernah dipakai. Jika kamu tidak butuh nomor indeksnya, ganti `idx` dengan **blank identifier** (`_`), yaitu penanda untuk membuang nilai yang tidak dipakai.',
            codeExample: `bahasa := []string{"Go", "Rust", "Python"}
for idx, b := range bahasa {
    fmt.Printf("%d. %s\\n", idx+1, b)
}`,
          },
        ],
        taskTitle: 'Saring angka genap dari slice',
        taskSteps: [
          'Slice `angka` dan slice kosong `genap` sudah tersedia.',
          'Gunakan `for _, n := range angka` untuk memeriksa setiap elemen.',
          'Jika `n` habis dibagi `2` (`n%2 == 0`), tambahkan `n` ke slice `genap` memakai `append`.',
          'Biarkan `fmt.Println(genap)` mencetak `[20 42 68]`.',
        ],
        starterCode: `package main

import "fmt"

func main() {
    angka := []int{11, 20, 33, 42, 55, 68}
    genap := []int{}

    // Gunakan for range untuk menyaring angka genap
    

    fmt.Println(genap)
}`,
        solutionCode: `package main

import "fmt"

func main() {
    angka := []int{11, 20, 33, 42, 55, 68}
    genap := []int{}

    for _, n := range angka {
        if n%2 == 0 {
            genap = append(genap, n)
        }
    }

    fmt.Println(genap)
}`,
        hints: [
          'Tulis `for _, n := range angka { ... }`. Tanda `_` dipakai karena kita tidak membutuhkan nomor indeksnya.',
          'Di dalam loop, cek `if n%2 == 0 { genap = append(genap, n) }`.',
          'Pastikan hasil `append` disimpan kembali ke `genap`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Slice genap [20 42 68]',
            expectedOutput: '[20 42 68]',
            requiredCodeCheck: {
              ast: { kind: 'rangeLoop' },
              message: 'Gunakan kata kunci range untuk melakukan iterasi.',
            },
          },
        ],
      },
      {
        id: 'go-25-map',
        number: 25,
        chapterId: 'bab-7',
        title: 'Map (Pasangan Key-Value)',
        summary: 'Simpan data berpasangan seperti kamus, lalu cek keberadaan kunci dengan pola comma-ok.',
        kind: 'lesson',
        xp: 25,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Map itu seperti kamus atau daftar harga',
            body: 'Pada slice, kamu mencari data memakai nomor posisi seperti `0` atau `1`. Pada **map**, kamu menyimpan data berpasangan, seperti nama barang (**key** atau kunci) dan harganya (**value** atau nilai).\n\nJadi kamu bisa langsung mencari harga `"kopi"` tanpa harus menghafal nomor urutnya.',
          },
          {
            heading: 'Mengecek key dengan pola comma-ok',
            body: 'Tipe `map[string]int` berarti kunci bertipe `string` dan nilai bertipe `int`. Kamu menambah data dengan `stok["susu"] = 8` dan menghapusnya dengan `delete(stok, "teh")`.\n\nAda hal penting di Go. Jika kamu mencari kunci yang tidak ada, program tidak error, melainkan mengembalikan **zero value** (nilai bawaan, yaitu `0` untuk `int`). Supaya bisa membedakan stok yang benar-benar `0` dari kunci yang tidak ada, pakai pola **comma-ok** (`jumlah, ok := stok["kopi"]`). Variabel `ok` bernilai `true` jika kuncinya memang ada.',
            codeExample: `stok := map[string]int{
    "kopi": 10,
    "teh":  5,
}
stok["susu"] = 8
delete(stok, "teh")

if jumlah, ok := stok["kopi"]; ok {
    fmt.Println("Stok kopi:", jumlah)
}`,
          },
        ],
        taskTitle: 'Cari harga menu di map',
        taskSteps: [
          'Map `menu` dan variabel input `pesanan` sudah tersedia.',
          'Gunakan pola comma-ok `harga, ok := menu[pesanan]` untuk mengecek apakah pesanan ada di `menu`.',
          'Jika `ok` bernilai `true`, cetak `Harga: <harga>`.',
          'Jika `ok` bernilai `false`, cetak persis `Menu tidak tersedia`.',
        ],
        defaultStdin: 'mie',
        starterCode: `package main

import "fmt"

func main() {
    menu := map[string]int{
        "nasi": 15000,
        "mie":  12000,
        "teh":  5000,
    }

    var pesanan string
    fmt.Scan(&pesanan)

    // Periksa apakah pesanan ada di map menu
    
}`,
        solutionCode: `package main

import "fmt"

func main() {
    menu := map[string]int{
        "nasi": 15000,
        "mie":  12000,
        "teh":  5000,
    }

    var pesanan string
    fmt.Scan(&pesanan)

    if harga, ok := menu[pesanan]; ok {
        fmt.Println("Harga:", harga)
    } else {
        fmt.Println("Menu tidak tersedia")
    }
}`,
        hints: [
          'Tulis `if harga, ok := menu[pesanan]; ok {`.',
          'Di dalam blok `if`, cetak `fmt.Println("Harga:", harga)`. Go otomatis memberi satu spasi antara `"Harga:"` dan angkanya.',
          'Tambahkan blok `else { fmt.Println("Menu tidak tersedia") }` untuk pesanan yang tidak ada di map.',
        ],
        testCases: [
          { id: 'tc-1', label: 'Menu tersedia (mie)', stdin: 'mie', expectedOutput: 'Harga: 12000' },
          { id: 'tc-2', label: 'Menu tersedia (nasi)', stdin: 'nasi', expectedOutput: 'Harga: 15000' },
          { id: 'tc-3', label: 'Menu tidak ada (bakso)', stdin: 'bakso', expectedOutput: 'Menu tidak tersedia' },
        ],
      },
      {
        id: 'go-q07-koleksi',
        number: 30,
        chapterId: 'bab-7',
        title: 'Kuis Cepat: Slice, Range & Map',
        summary: 'Uji pemahaman tentang append pada slice, for range, dan pengecekan comma-ok di map.',
        kind: 'quiz',
        xp: 20,
        estimatedMinutes: 3,
        intro: 'Review cepat koleksi data Go sebelum mengerjakan Tantangan Penghitung Frekuensi Kata.',
        questions: [
          {
            prompt: 'Fungsi bawaan apa yang digunakan untuk menambahkan elemen baru ke belakang sebuah slice?',
            options: ['push()', 'add()', 'append()', 'insert()'],
            correctIndex: 2,
            explanation: 'Di Go, menambah elemen ke slice dilakukan dengan s = append(s, nilaiBaru).',
          },
          {
            prompt: 'Pada perulangan for _, nilai := range daftar, apa fungsi tanda garis bawah (_)?',
            options: [
              'Membuat variabel bernama underscore yang dicetak otomatis',
              'Mengabaikan indeks yang tidak dibutuhkan agar Go tidak protes variabel tak terpakai',
              'Mengubah slice menjadi map',
              'Menghapus elemen pertama dari slice',
            ],
            correctIndex: 1,
            explanation: 'Blank identifier (_) dipakai untuk membuang nilai yang tidak kita perlukan, seperti indeks pada for range.',
          },
          {
            prompt: 'Bagaimana cara aman mengecek apakah key "kopi" benar-benar ada di dalam map harga?',
            options: [
              'nilai, ok := harga["kopi"] lalu cek if ok',
              'if harga["kopi"] != null',
              'harga.has("kopi")',
              'len(harga["kopi"]) > 0',
            ],
            correctIndex: 0,
            explanation: 'Pola comma-ok (nilai, ok := m[key]) membedakan antara key yang memang bernilai 0 dengan key yang belum pernah disimpan.',
          },
        ],
      },
      {
        id: 'go-26-tantangan-frekuensi',
        number: 26,
        chapterId: 'bab-7',
        title: 'Tantangan Bab 7: Penghitung Frekuensi Kata',
        summary: 'Gunakan slice dan map bersama untuk menghitung berapa kali setiap kata muncul.',
        kind: 'challenge',
        xp: 40,
        estimatedMinutes: 7,
        sections: [
          {
            heading: 'Menghitung kata seperti catatan turus',
            body: 'Bayangkan kamu menghitung suara di papan tulis. Setiap kali sebuah kata muncul lagi, kamu cukup menambah satu garis di samping kata tersebut.',
          },
          {
            heading: 'Mengapa hitung[kata]++ langsung bekerja?',
            body: 'Perintah `make(map[string]int)` menyiapkan map kosong yang siap diisi. Karena **zero value** (nilai bawaan saat kunci belum ada) untuk `int` adalah `0`, saat kata muncul pertama kali nilainya otomatis dianggap `0`.\n\nLalu `hitung[kata]++` langsung menaikkannya menjadi `1`, tanpa perlu menulis `if` untuk mengecek dulu apakah kata itu sudah ada.',
          },
        ],
        taskTitle: 'Hitung frekuensi kata dalam daftar',
        taskSteps: [
          'Slice `daftar` dan map kosong `hitung` sudah tersedia.',
          'Gunakan `for _, kata := range daftar` untuk menelusuri seluruh kata.',
          'Tambahkan hitungan tiap kata memakai `hitung[kata]++`.',
          'Baris cetak di bawah akan menampilkan `go: 3`, `code: 2`, dan `web: 1`.',
        ],
        starterCode: `package main

import "fmt"

func main() {
    daftar := []string{"go", "code", "go", "web", "go", "code"}
    hitung := make(map[string]int)

    // Hitung frekuensi setiap kata menggunakan for range
    

    fmt.Printf("go: %d\\ncode: %d\\nweb: %d\\n", hitung["go"], hitung["code"], hitung["web"])
}`,
        solutionCode: `package main

import "fmt"

func main() {
    daftar := []string{"go", "code", "go", "web", "go", "code"}
    hitung := make(map[string]int)

    for _, kata := range daftar {
        hitung[kata]++
    }

    fmt.Printf("go: %d\\ncode: %d\\nweb: %d\\n", hitung["go"], hitung["code"], hitung["web"])
}`,
        hints: [
          'Buat perulangan `for _, kata := range daftar {`.',
          'Di dalam loop, cukup tulis satu baris `hitung[kata]++`.',
          'Tutup kurung kurawal. Baris `fmt.Printf` di bawah akan otomatis mencetak `go: 3`, `code: 2`, dan `web: 1`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Frekuensi go, code, dan web akurat',
            expectedOutput: 'go: 3\ncode: 2\nweb: 1',
          },
        ],
      },
    ],
  },
  {
    id: 'bab-8',
    number: 8,
    title: 'Struct, Pointer & Method',
    subtitle: 'Kelompokkan data dengan struct, ubah data asli dengan pointer, dan tambahkan perilaku lewat method.',
    lessons: [
      {
        id: 'go-27-struct',
        number: 27,
        chapterId: 'bab-8',
        title: 'Mengenal Struct',
        summary: 'Satukan beberapa data yang saling berkaitan ke dalam satu bentuk kustom bernama struct.',
        kind: 'lesson',
        xp: 25,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Struct itu seperti kartu identitas',
            body: 'Bayangkan sebuah kartu identitas atau formulir. Di satu kartu, kamu menggabungkan beberapa data berbeda yang saling berhubungan, seperti judul buku (teks) dan jumlah halaman (angka).\n\nDi Go, cetakan formulir ini disebut **struct**, dan tiap kolom datanya disebut **field**. Go tidak memakai `class` seperti Java atau Python.',
          },
          {
            heading: 'Cara membuat dan membaca struct',
            body: 'Definisikan `type NamaStruct struct { ... }` di luar `func main()` supaya bisa dipakai oleh seluruh fungsi. Setelah itu, kamu bisa mengisi satu data baru (**instance**) dengan `Buku{Judul: "Belajar Go", Halaman: 240}`.\n\nUntuk membaca isi field, gunakan tanda titik `.`, misalnya `b.Judul`.',
            codeExample: `type Buku struct {
    Judul   string
    Halaman int
}

b := Buku{Judul: "Belajar Go", Halaman: 240}
fmt.Println(b.Judul) // Belajar Go`,
          },
        ],
        taskTitle: 'Buat struct Produk',
        taskSteps: [
          'Definisikan `type Produk struct` di luar `func main()` dengan field `Nama string` dan `Harga int`.',
          'Di dalam `main()`, buat instance `p := Produk{Nama: "Keyboard", Harga: 350000}`.',
          'Cetak persis `Keyboard - Rp350000` memakai `fmt.Printf`.',
        ],
        starterCode: `package main

import "fmt"

// Definisikan type Produk struct di sini


func main() {
    // Buat instance Produk dan cetak "Keyboard - Rp350000"
    
}`,
        solutionCode: `package main

import "fmt"

type Produk struct {
    Nama  string
    Harga int
}

func main() {
    p := Produk{Nama: "Keyboard", Harga: 350000}
    fmt.Printf("%s - Rp%d\\n", p.Nama, p.Harga)
}`,
        hints: [
          'Di atas `func main()`, tulis `type Produk struct` dengan field `Nama string` dan `Harga int`.',
          'Di dalam `main()`, buat variabel `p := Produk{Nama: "Keyboard", Harga: 350000}`.',
          'Cetak memakai `fmt.Printf("%s - Rp%d\\n", p.Nama, p.Harga)`. Pastikan ada spasi di kiri dan kanan tanda `-`, serta tidak ada spasi setelah `Rp`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Struct Produk tercetak sesuai format',
            expectedOutput: 'Keyboard - Rp350000',
            requiredCodeCheck: {
              ast: { kind: 'structDecl', name: 'Produk' },
              message: 'Pastikan kamu mendefinisikan type Produk struct.',
            },
          },
        ],
      },
      {
        id: 'go-28-pointer',
        number: 28,
        chapterId: 'bab-8',
        title: 'Pointer (& dan *) di Go',
        summary: 'Pahami perbedaan salinan nilai dan alamat memori agar fungsi bisa mengubah variabel asli.',
        kind: 'lesson',
        xp: 30,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Fotokopi vs dokumen asli dan alamat rumah',
            body: 'Secara bawaan, saat kamu mengirim variabel ke fungsi, Go membuat **fotokopi** dari nilainya. Cara ini disebut **pass by value**. Jika fungsi mengubah fotokopi tersebut, dokumen aslimu tidak ikut berubah.\n\nSupaya fungsi bisa mengubah dokumen asli, kamu perlu memberikan alamat rumah tempat dokumen itu disimpan. Dalam pemrograman, penunjuk alamat memori ini disebut **pointer**.',
          },
          {
            heading: 'Mengenal tanda & dan * di Go',
            body: 'Ada dua tanda penting saat memakai pointer:\n- `&x` mengambil **alamat memori** tempat `x` disimpan.\n- `*int` pada parameter fungsi artinya "alamat yang menunjuk ke sebuah angka `int`".\n- `*n` di dalam fungsi disebut **dereference**, yaitu membuka alamat itu untuk membaca atau mengubah isi aslinya.\n\nKesalahan pemula yang umum adalah menulis `n = n * 2`. Itu gagal karena `n` adalah alamat, bukan angkanya. Tulis `*n = *n * 2`.',
            codeExample: `func gandakan(n *int) {
    *n = *n * 2
}

func main() {
    x := 10
    gandakan(&x)
    fmt.Println(x) // 20 (berubah!)
}`,
          },
        ],
        taskTitle: 'Buat fungsi tukar (swap) dengan pointer',
        taskSteps: [
          'Lengkapi `func tukar(a, b *int)` agar menukar nilai asli yang ditunjuk oleh pointer `a` dan `b`.',
          'Di `main()`, variabel `x := 10` dan `y := 25` dikirim sebagai `&x` dan `&y`. Setelah ditukar, outputnya harus `25 10`.',
        ],
        starterCode: `package main

import "fmt"

func tukar(a, b *int) {
    // Tukar nilai *a dan *b di sini
    
}

func main() {
    x := 10
    y := 25
    tukar(&x, &y)
    fmt.Println(x, y)
}`,
        solutionCode: `package main

import "fmt"

func tukar(a, b *int) {
    *a, *b = *b, *a
}

func main() {
    x := 10
    y := 25
    tukar(&x, &y)
    fmt.Println(x, y)
}`,
        hints: [
          'Ingat bahwa `a` dan `b` menyimpan alamat, sedangkan `*a` dan `*b` adalah angkanya.',
          'Di Go, kamu bisa menukar kedua nilai dalam satu baris dengan `*a, *b = *b, *a`.',
          'Cara lain yang juga benar adalah memakai variabel sementara `temp := *a`, lalu `*a = *b`, lalu `*b = temp`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Nilai x dan y berhasil tertukar menjadi 25 10',
            expectedOutput: '25 10',
          },
        ],
      },
      {
        id: 'go-29-method',
        number: 29,
        chapterId: 'bab-8',
        title: 'Method pada Struct',
        summary: 'Tempelkan fungsi langsung ke sebuah struct menggunakan value receiver dan pointer receiver.',
        kind: 'lesson',
        xp: 30,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Method itu kemampuan yang menempel di struct',
            body: 'Jika `struct` adalah dompet atau kartu rekening, **method** adalah aksi yang menempel langsung pada benda itu, seperti menambah saldo atau melihat informasi.\n\nKamu memanggil method memakai tanda titik setelah nama variabelnya, misalnya `dompet.Tambah(50000)`.',
          },
          {
            heading: 'Value receiver vs pointer receiver',
            body: 'Method memiliki **receiver**, yaitu bagian di antara `func` dan nama method yang menentukan struct pemiliknya. Ada dua jenis receiver:\n- **Value receiver** `(d Dompet)` menerima salinan (fotokopi) struct. Cocok untuk method yang hanya membaca data, seperti melihat saldo.\n- **Pointer receiver** `(d *Dompet)` menerima alamat memori struct asli. Wajib dipakai jika method perlu mengubah field struct, seperti `Tambah`.\n\nJika kamu lupa tanda `*` saat ingin mengubah data, hanya fotokopinya yang berubah dan saldo asli tetap sama.',
            codeExample: `type Dompet struct {
    Saldo int
}

func (d *Dompet) Tambah(jumlah int) {
    d.Saldo += jumlah
}`,
          },
        ],
        taskTitle: 'Tambahkan method Setor & Info pada Rekening',
        taskSteps: [
          'Tambahkan method dengan pointer receiver `func (r *Rekening) Setor(jumlah int)` yang menambah `r.Saldo`.',
          'Tambahkan method dengan value receiver `func (r Rekening) Info() string` yang mengembalikan `fmt.Sprintf("%s: Rp%d", r.Pemilik, r.Saldo)`.',
          'Setelah `Setor(50000)` pada saldo awal `100000`, `fmt.Println(rek.Info())` harus mencetak `Rina: Rp150000`.',
        ],
        starterCode: `package main

import "fmt"

type Rekening struct {
    Pemilik string
    Saldo   int
}

// Tulis method Setor (pointer receiver) dan Info di sini


func main() {
    rek := Rekening{Pemilik: "Rina", Saldo: 100000}
    rek.Setor(50000)
    fmt.Println(rek.Info())
}`,
        solutionCode: `package main

import "fmt"

type Rekening struct {
    Pemilik string
    Saldo   int
}

func (r *Rekening) Setor(jumlah int) {
    r.Saldo += jumlah
}

func (r Rekening) Info() string {
    return fmt.Sprintf("%s: Rp%d", r.Pemilik, r.Saldo)
}

func main() {
    rek := Rekening{Pemilik: "Rina", Saldo: 100000}
    rek.Setor(50000)
    fmt.Println(rek.Info())
}`,
        hints: [
          'Tulis `func (r *Rekening) Setor(jumlah int) { r.Saldo += jumlah }`. Tanda `*` membuat saldo asli ikut bertambah.',
          'Tulis `func (r Rekening) Info() string { return fmt.Sprintf("%s: Rp%d", r.Pemilik, r.Saldo) }`.',
          'Pastikan formatnya memiliki titik dua dan satu spasi sebelum `Rp`, tanpa spasi setelah `Rp`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Saldo bertambah menjadi Rina: Rp150000',
            expectedOutput: 'Rina: Rp150000',
          },
        ],
      },
      {
        id: 'go-q08-struct-pointer',
        number: 35,
        chapterId: 'bab-8',
        title: 'Kuis Cepat: Struct, Pointer & Method',
        summary: 'Cek pemahaman tentang struct, operator & dan *, serta pointer receiver pada method.',
        kind: 'quiz',
        xp: 20,
        estimatedMinutes: 3,
        intro: 'Review konsep struct dan pointer sebelum mengerjakan Tantangan Sistem Inventaris Mini.',
        questions: [
          {
            prompt: 'Apa fungsi operator & dan * pada pointer di Go?',
            options: [
              '& mengambil alamat memori variabel, sedangkan * membaca atau mengubah nilai di alamat tersebut',
              '& untuk perkalian dan * untuk logika DAN',
              'Keduanya dipakai hanya untuk string',
              '& menghapus variabel dari memori',
            ],
            correctIndex: 0,
            explanation: 'Operator & menghasilkan pointer (alamat memori) sebuah variabel, sementara * (dereference) mengakses isi asli di alamat itu.',
          },
          {
            prompt: 'Kapan sebaiknya sebuah method pada struct memakai pointer receiver seperti func (d *Dompet) Tambah(n int)?',
            options: [
              'Saat method tersebut perlu mengubah nilai field pada struct aslinya',
              'Hanya ketika struct memiliki 1 field saja',
              'Hanya jika method mengembalikan bool',
              'Tidak pernah diperlukan di Go',
            ],
            correctIndex: 0,
            explanation: 'Value receiver hanya mengubah salinan sementara. Pointer receiver (*Dompet) memastikan perubahan field langsung berlaku pada objek Dompet aslinya.',
          },
          {
            prompt: 'Apa kegunaan utama struct di Go?',
            options: [
              'Mengelompokkan beberapa field dengan tipe data berbeda menjadi satu tipe data terstruktur',
              'Menggantikan perulangan for',
              'Menjalankan kode secara paralel di banyak CPU',
              'Menyimpan hanya daftar angka bulat sejenis',
            ],
            correctIndex: 0,
            explanation: 'Struct menyatukan berbagai data terkait (misalnya Nama string, Harga int, Stok int) ke dalam satu entitas yang rapi.',
          },
        ],
      },
      {
        id: 'go-30-tantangan-inventaris',
        number: 30,
        chapterId: 'bab-8',
        title: 'Tantangan Bab 8: Sistem Inventaris Mini',
        summary: 'Gabungkan slice berisi struct, method, dan loop untuk menghitung total nilai barang.',
        kind: 'challenge',
        xp: 45,
        estimatedMinutes: 8,
        sections: [
          {
            heading: 'Daftar struct untuk data nyata',
            body: 'Dalam aplikasi nyata, kamu jarang menyimpan satu barang saja. Biasanya data disimpan sebagai slice berisi banyak struct, seperti `[]Item`, mirip baris-baris pada tabel gudang.',
          },
          {
            heading: 'Memakai method di dalam perulangan',
            body: 'Menaruh hitungan `NilaiTotal()` sebagai method milik `Item` membuat `main()` lebih rapi dan mudah dibaca. Karena `NilaiTotal()` hanya membaca `Harga` dan `Stok` tanpa mengubahnya, cukup pakai value receiver `(it Item)`.',
          },
        ],
        taskTitle: 'Hitung total nilai gudang',
        taskSteps: [
          'Struct `Item` sudah disediakan dengan field `Nama string`, `Harga int`, dan `Stok int`.',
          'Tambahkan method `func (it Item) NilaiTotal() int` yang mengembalikan `it.Harga * it.Stok`.',
          'Di `main()`, telusuri slice `gudang` dengan `for range`, lalu jumlahkan hasil `item.NilaiTotal()` ke `totalAset`.',
          'Baris cetak di bawah akan menampilkan `Total Aset: Rp5100000`.',
        ],
        starterCode: `package main

import "fmt"

type Item struct {
    Nama  string
    Harga int
    Stok  int
}

// Buat method NilaiTotal() int untuk Item di sini


func main() {
    gudang := []Item{
        {Nama: "Mouse", Harga: 150000, Stok: 4},
        {Nama: "Monitor", Harga: 2000000, Stok: 2},
        {Nama: "Kabel USB", Harga: 50000, Stok: 10},
    }

    totalAset := 0
    // Jumlahkan NilaiTotal() setiap item menggunakan for range
    

    fmt.Printf("Total Aset: Rp%d\\n", totalAset)
}`,
        solutionCode: `package main

import "fmt"

type Item struct {
    Nama  string
    Harga int
    Stok  int
}

func (it Item) NilaiTotal() int {
    return it.Harga * it.Stok
}

func main() {
    gudang := []Item{
        {Nama: "Mouse", Harga: 150000, Stok: 4},
        {Nama: "Monitor", Harga: 2000000, Stok: 2},
        {Nama: "Kabel USB", Harga: 50000, Stok: 10},
    }

    totalAset := 0
    for _, item := range gudang {
        totalAset += item.NilaiTotal()
    }

    fmt.Printf("Total Aset: Rp%d\\n", totalAset)
}`,
        hints: [
          'Di atas `func main()`, tulis `func (it Item) NilaiTotal() int { return it.Harga * it.Stok }`.',
          'Di dalam `main()`, tulis `for _, item := range gudang { totalAset += item.NilaiTotal() }`.',
          'Cek hitungan manualnya. Mouse bernilai `600000`, Monitor `4000000`, dan Kabel USB `500000`, sehingga totalnya `5100000`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Total Aset: Rp5100000',
            expectedOutput: 'Total Aset: Rp5100000',
          },
        ],
      },
    ],
  },
  {
    id: 'bab-9',
    number: 9,
    title: 'Bonus: Interface & Konkurensi Go',
    subtitle: 'Kenali dua fitur utama Go yang dipakai untuk membangun layanan backend.',
    lessons: [
      {
        id: 'go-31-interface',
        number: 31,
        chapterId: 'bab-9',
        title: 'Interface & Polimorfisme Implisit',
        summary: 'Pahami cara struct memenuhi sebuah kontrak method secara otomatis di Go.',
        kind: 'lesson',
        xp: 35,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Interface itu seperti kontrak kemampuan',
            body: 'Bayangkan stopkontak listrik di dinding. Stopkontak tidak peduli apakah kamu mencolokkan lampu atau kipas angin, asalkan bentuk stekernya cocok.\n\nDi Go, **interface** adalah kontrak yang menyebutkan daftar method wajib. Saat beberapa struct berbeda punya method yang cocok dan bisa dipakai oleh satu fungsi yang sama, itulah yang disebut **polimorfisme implisit**.',
          },
          {
            heading: 'Cara Go mencocokkan interface secara otomatis',
            body: 'Go tidak memerlukan kata kunci `implements`. Pada contoh di bawah, interface `Bentuk` meminta satu method bernama `Luas() float64`. Karena `Persegi` memilikinya, Go otomatis menganggap `Persegi` sebagai `Bentuk`.\n\nFungsi seperti `func cetakLuas(b Bentuk)` mau menerima data dari struct apa pun asalkan struct itu memiliki semua method milik `Bentuk`. Nama method, parameter, dan tipe nilai kembali harus sama persis, termasuk huruf besar dan kecilnya.',
            codeExample: `type Bentuk interface {
    Luas() float64
}

type Persegi struct {
    Sisi float64
}

func (p Persegi) Luas() float64 {
    return p.Sisi * p.Sisi
}`,
          },
        ],
        taskTitle: 'Implementasikan interface Bentuk untuk Lingkaran',
        taskSteps: [
          'Interface `Bentuk`, struct `Persegi`, dan struct `Lingkaran` sudah tersedia.',
          'Tambahkan method `func (l Lingkaran) Luas() float64` dengan rumus `3.14 * l.Radius * l.Radius`.',
          'Fungsi `main()` memanggil `cetakLuas` untuk `Persegi{Sisi: 4}` dan `Lingkaran{Radius: 10}`, sehingga mencetak `Luas: 16.00` dan `Luas: 314.00`.',
        ],
        starterCode: `package main

import "fmt"

type Bentuk interface {
    Luas() float64
}

type Persegi struct {
    Sisi float64
}

func (p Persegi) Luas() float64 {
    return p.Sisi * p.Sisi
}

type Lingkaran struct {
    Radius float64
}

// Tambahkan method Luas() float64 untuk Lingkaran di sini


func cetakLuas(b Bentuk) {
    fmt.Printf("Luas: %.2f\\n", b.Luas())
}

func main() {
    cetakLuas(Persegi{Sisi: 4})
    cetakLuas(Lingkaran{Radius: 10})
}`,
        solutionCode: `package main

import "fmt"

type Bentuk interface {
    Luas() float64
}

type Persegi struct {
    Sisi float64
}

func (p Persegi) Luas() float64 {
    return p.Sisi * p.Sisi
}

type Lingkaran struct {
    Radius float64
}

func (l Lingkaran) Luas() float64 {
    return 3.14 * l.Radius * l.Radius
}

func cetakLuas(b Bentuk) {
    fmt.Printf("Luas: %.2f\\n", b.Luas())
}

func main() {
    cetakLuas(Persegi{Sisi: 4})
    cetakLuas(Lingkaran{Radius: 10})
}`,
        hints: [
          'Tulis `func (l Lingkaran) Luas() float64 {` tepat di bawah definisi `type Lingkaran struct`.',
          'Di dalam method, kembalikan `return 3.14 * l.Radius * l.Radius`.',
          'Kamu tidak perlu menulis kata kunci `implements`. Setelah method `Luas()` ada, `Lingkaran` otomatis diterima oleh `cetakLuas(b Bentuk)`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Kedua bentuk berhasil lewat interface Bentuk',
            expectedOutput: 'Luas: 16.00\nLuas: 314.00',
          },
        ],
      },
      {
        id: 'go-32-goroutine-channel',
        number: 32,
        chapterId: 'bab-9',
        title: 'Goroutine & Channel',
        summary: 'Jalankan tugas secara bersamaan dengan goroutine dan kirim hasilnya lewat channel.',
        kind: 'lesson',
        xp: 50,
        estimatedMinutes: 7,
        sections: [
          {
            heading: 'Pekerja paralel dan pipa pengirim hasil',
            body: 'Bayangkan sebuah kedai kopi yang ramai. Agar pesanan cepat selesai, beberapa barista bekerja bersamaan, bukan satu orang membuat semua pesanan satu per satu. Cara menjalankan banyak tugas sehingga bisa maju bersama ini disebut **konkurensi**.\n- **Goroutine** adalah pekerja ringan yang menjalankan fungsi secara terpisah, cukup dengan menulis kata kunci `go` sebelum pemanggilan fungsi.\n- **Channel** adalah pipa aman untuk mengirim hasil dari satu goroutine ke goroutine lain.',
          },
          {
            heading: 'Mengirim dan menerima lewat channel',
            body: 'Buat channel baru dengan `make(chan Tipe)`, misalnya `make(chan string)` atau `make(chan int)`. Perhatikan arah panah `<-`:\n- `ch <- nilai` artinya **mengirim** data masuk ke dalam `ch` (panah masuk ke `ch`).\n- `hasil := <-ch` artinya **menerima** data keluar dari `ch` (panah keluar dari `ch`).\n\nWaspadai jebakan pemula. Baris `<-ch` akan menunggu sampai ada data yang masuk. Jika goroutine lupa mengirim data, program akan diam menunggu selamanya (disebut **deadlock**).',
            codeExample: `pesan := make(chan string)

go func() {
    pesan <- "Halo dari goroutine!"
}()

terima := <-pesan
fmt.Println(terima)`,
          },
        ],
        taskTitle: 'Kirim hasil perhitungan melalui channel',
        taskSteps: [
          'Fungsi `main()` sudah membuat channel `ch := make(chan int)` dan menjalankan `go hitungKuadrat(9, ch)`.',
          'Di dalam `hitungKuadrat(n int, ch chan int)`, kirim `n * n` ke dalam channel `ch` memakai `<-`.',
          'Di dalam `main()`, terima nilai dari `ch` ke variabel `hasil` lalu cetak `Hasil kuadrat: 81`.',
        ],
        starterCode: `package main

import "fmt"

func hitungKuadrat(n int, ch chan int) {
    // Kirim n * n ke channel ch
    
}

func main() {
    ch := make(chan int)
    go hitungKuadrat(9, ch)

    // Terima nilai dari ch dan cetak "Hasil kuadrat: 81"
    
}`,
        solutionCode: `package main

import "fmt"

func hitungKuadrat(n int, ch chan int) {
    ch <- n * n
}

func main() {
    ch := make(chan int)
    go hitungKuadrat(9, ch)

    hasil := <-ch
    fmt.Printf("Hasil kuadrat: %d\\n", hasil)
}`,
        hints: [
          'Di dalam `hitungKuadrat`, tulis `ch <- n * n`. Arah panah masuk ke `ch` karena kita sedang mengirim data.',
          'Di dalam `main()`, tulis `hasil := <-ch`. Arah panah keluar dari `ch` karena kita sedang menerima data.',
          'Cetak hasilnya dengan `fmt.Printf("Hasil kuadrat: %d\\n", hasil)`. Nilai `9 * 9` akan tercetak sebagai `Hasil kuadrat: 81`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Data diterima dari goroutine melalui channel',
            expectedOutput: 'Hasil kuadrat: 81',
            requiredCodeCheck: {
              ast: { kind: 'channelOp' },
              message: 'Gunakan operator channel <- untuk mengirim dan menerima data.',
            },
          },
        ],
      },
      {
        id: 'go-q09-interface-konkurensi',
        number: 39,
        chapterId: 'bab-9',
        title: 'Kuis Cepat: Interface, Goroutine & Channel',
        summary: 'Uji pemahaman tentang implementasi interface implisit, kata kunci go, dan komunikasi channel.',
        kind: 'quiz',
        xp: 20,
        estimatedMinutes: 3,
        intro: 'Pastikan kamu paham interface dan dasar goroutine/channel sebelum lanjut ke Bab 10–12.',
        questions: [
          {
            prompt: 'Bagaimana sebuah struct memenuhi sebuah interface di Go?',
            options: [
              'Wajib menulis kata kunci implements NamaInterface',
              'Secara otomatis (implisit) selama struct memiliki semua method yang diminta interface',
              'Harus mewarisi dengan kata kunci extends',
              'Hanya lewat fungsi init()',
            ],
            correctIndex: 1,
            explanation: 'Interface di Go bersifat implisit: tipe apa pun yang mengimplementasikan seluruh method pada kontrak interface langsung dianggap memenuhi interface tersebut.',
          },
          {
            prompt: 'Kata kunci apa yang dipakai di depan pemanggilan fungsi untuk menjalankannya sebagai goroutine?',
            options: ['async', 'thread', 'go', 'spawn'],
            correctIndex: 2,
            explanation: 'Menulis kata kunci go sebelum pemanggilan fungsi (misalnya go hitungKuadrat(9, ch)) menjalankannya sebagai goroutine ringan.',
          },
          {
            prompt: 'Pada channel ch, apa perbedaan antara ch <- 10 dan x := <-ch?',
            options: [
              'ch <- 10 mengirim angka 10 ke channel, sedangkan x := <-ch menerima nilai dari channel',
              'ch <- 10 membandingkan ch lebih kecil dari -10',
              'Keduanya menerima nilai dari channel',
              'x := <-ch menutup channel secara permanen',
            ],
            correctIndex: 0,
            explanation: 'Arah panah <- selalu menunjukkan aliran data: masuk ke ch berarti mengirim, keluar dari ch berarti menerima.',
          },
        ],
      },
    ],
  },
];
