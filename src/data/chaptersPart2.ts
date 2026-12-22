import { Chapter } from './types';

export const CHAPTERS_PART_2: Chapter[] = [
  {
    id: 'bab-5',
    number: 5,
    title: 'Perulangan (Loops)',
    subtitle: 'Ulangi tugas secara efisien — di Go, hanya ada satu kata kunci: for.',
    lessons: [
      {
        id: 'go-16-for-klasik',
        number: 16,
        chapterId: 'bab-5',
        title: 'Perulangan for Klasik',
        summary: 'Pelajari sintaks for dengan inisialisasi, kondisi, dan post-statement.',
        kind: 'lesson',
        xp: 20,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Satu Kata Kunci untuk Semua Loop',
            body: 'Go tidak memiliki `while` atau `do-while` terpisah — semuanya ditulis dengan `for`! Bentuk paling umum terdiri dari 3 bagian: nilai awal, kondisi berhenti, dan pembaruan.',
            codeExample: `for i := 1; i <= 5; i++ {
    fmt.Println("Langkah ke-", i)
}`,
          },
        ],
        taskTitle: 'Jumlahkan angka 1 sampai N',
        taskSteps: [
          'Baca bilangan bulat `n` dari input (`fmt.Scan(&n)`).',
          'Gunakan perulangan `for` untuk menjumlahkan seluruh angka dari `1` sampai `n`.',
          'Cetak total penjumlahannya.',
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
          'Gunakan `for i := 1; i <= n; i++` dan tambahkan `total += i` di dalamnya.',
          'Jika `n = 5`, hasilnya `1+2+3+4+5 = 15`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'n = 5 -> 15',
            stdin: '5',
            expectedOutput: '15',
            requiredCodePattern: {
              regex: '\\bfor\\b',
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
        summary: 'Kendalikan alur loop dengan continue untuk melompati dan break untuk berhenti.',
        kind: 'lesson',
        xp: 25,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'For dengan Kondisi Saja (Gaya While)',
            body: 'Kamu bisa menulis `for kondisi { ... }` layaknya `while` di bahasa lain. Selain itu:\n- `continue` melompati iterasi saat ini dan lanjut ke putaran berikutnya.\n- `break` langsung keluar dari perulangan.',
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
          'Baca angka bulat `n` dari input.',
          'Lakukan loop dari `1` sampai `n`.',
          'Lewati semua bilangan genap (`if i%2 == 0 { continue }`).',
          'Cetak setiap bilangan ganjil di baris masing-masing.',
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
          'Di dalam `for i := 1; i <= n; i++`, cek `if i%2 == 0 { continue }`.',
          'Setelah blok `if`, cetak `fmt.Println(i)`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'n = 8 -> 1, 3, 5, 7',
            stdin: '8',
            expectedOutput: '1\n3\n5\n7',
            requiredCodePattern: {
              regex: '\\bcontinue\\b',
              message: 'Latih penggunaan kata kunci continue pada latihan ini.',
            },
          },
          { id: 'tc-2', label: 'n = 5 -> 1, 3, 5', stdin: '5', expectedOutput: '1\n3\n5' },
        ],
      },
      {
        id: 'go-18-tantangan-fizzbuzz',
        number: 18,
        chapterId: 'bab-5',
        title: 'Tantangan Bab 5: FizzBuzz Klasik',
        summary: 'Selesaikan soal wawancara pemrograman paling legendaris menggunakan Go.',
        kind: 'challenge',
        xp: 40,
        estimatedMinutes: 7,
        sections: [
          {
            heading: 'Aturan FizzBuzz',
            body: 'Untuk setiap angka `i` dari `1` sampai `n`:\n- Jika habis dibagi **3 dan 5**, cetak `FizzBuzz`\n- Jika hanya habis dibagi **3**, cetak `Fizz`\n- Jika hanya habis dibagi **5**, cetak `Buzz`\n- Selain itu, cetak angkanya sendiri',
          },
        ],
        taskTitle: 'Implementasikan FizzBuzz 1 sampai N',
        taskSteps: [
          'Baca `n` (`int`) dari input.',
          'Loop dari `1` hingga `n` dan cetak output FizzBuzz setiap baris.',
          'Tips: Periksa kondisi kelipatan 3 dan 5 (`i%15 == 0`) paling awal!',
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
          'Urutan pengecekan sangat penting: cek `i%3 == 0 && i%5 == 0` terlebih dahulu sebelum mengecek 3 atau 5 secara terpisah.',
          'Gunakan `fmt.Println("FizzBuzz")`, `"Fizz"`, `"Buzz"`, atau `fmt.Println(i)`.',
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
    subtitle: 'Pecah program menjadi fungsi modular, multiple return, variadik, dan defer.',
    lessons: [
      {
        id: 'go-19-fungsi-dasar',
        number: 19,
        chapterId: 'bab-6',
        title: 'Membuat Fungsi dengan Parameter & Return',
        summary: 'Tulis fungsi yang dapat digunakan ulang untuk menghitung dan mengembalikan nilai.',
        kind: 'lesson',
        xp: 25,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Anatomi Fungsi di Go',
            body: 'Di Go, tipe parameter ditulis **setelah** nama parameter, dan tipe nilai kembali (return type) ditulis setelah kurung parameter. Jika dua parameter berurutan bertipe sama, kamu boleh menyingkatnya menjadi `(a, b int)`.',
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
          'Buat fungsi `func luasPersegiPanjang(panjang, lebar int) int` yang mengembalikan `panjang * lebar`.',
          'Di dalam `main()`, baca dua bilangan `p` dan `l` dari input, lalu cetak `luasPersegiPanjang(p, l)`.',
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
          'Tulis di atas `func main()`: `func luasPersegiPanjang(panjang, lebar int) int { ... }`.',
          'Di dalam tubuh fungsi, kembalikan `return panjang * lebar`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: '7 x 4 = 28',
            stdin: '7 4',
            expectedOutput: '28',
            requiredCodePattern: {
              regex: 'func\\s+luasPersegiPanjang\\s*\\(',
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
        summary: 'Kuasai ciri khas Go: mengembalikan nilai sekaligus error dari sebuah fungsi.',
        kind: 'lesson',
        xp: 30,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Mengembalikan Lebih dari Satu Nilai',
            body: 'Fungsi di Go bisa mengembalikan 2 nilai atau lebih sekaligus! Pola paling terkenal di ekosistem Go adalah `(hasil, error)`. Jika berhasil, kembalikan `nil` untuk error; jika gagal, kembalikan `errors.New("pesan")`.',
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
          'Di `main()`, baca `a` dan `b`, panggil `bagi(a, b)`. Jika `err != nil`, cetak `Error: <pesan error>`, jika berhasil cetak hasilnya dengan `%.2f`.',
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
          'Di dalam `bagi`: `if b == 0 { return 0, errors.New("pembagi tidak boleh nol") }`.',
          'Jika tidak nol, kembalikan `return a / b, nil`.',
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
        summary: 'Terima jumlah argumen fleksibel dengan ... dan tunda eksekusi dengan defer.',
        kind: 'lesson',
        xp: 25,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Fungsi Variadik',
            body: 'Tambahkan `...` sebelum tipe parameter agar fungsi bisa menerima berapa pun argumen. Di dalam fungsi, parameter tersebut berperilaku seperti slice!',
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
            heading: 'Kata Kunci defer',
            body: '`defer` menunda eksekusi suatu fungsi hingga fungsi pembungkusnya selesai berjalan (urutan LIFO / terakhir masuk, pertama keluar). Sangat berguna untuk membersihkan resource.',
          },
        ],
        taskTitle: 'Buat fungsi cariMaks variadik',
        taskSteps: [
          'Lengkapi fungsi `cariMaks(angka ...int) int` yang mengembalikan angka terbesar dari seluruh argumen.',
          'Program `main()` akan mencetak hasil `cariMaks(3, 9, 2, 15, 7)` dan `cariMaks(-5, -2, -10)`.',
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
          'Mulai dengan `maks := angka[0]` (jangan 0, agar tetap benar untuk bilangan negatif!).',
          'Loop dengan `for _, n := range angka`, jika `n > maks`, ubah `maks = n`.',
          'Perhatikan `defer fmt.Println("Selesai")` akan otomatis tercetak di baris paling terakhir!',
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
        id: 'go-22-tantangan-statistik',
        number: 22,
        chapterId: 'bab-6',
        title: 'Tantangan Bab 6: Statistik Nilai',
        summary: 'Buat fungsi dengan multiple return untuk menghitung total dan rata-rata sekaligus.',
        kind: 'challenge',
        xp: 35,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Satu Fungsi, Dua Informasi',
            body: 'Manfaatkan kemampuan multiple return Go untuk menghitung `total` (`int`) sekaligus `rataRata` (`float64`) dari sebuah slice angka.',
          },
        ],
        taskTitle: 'Hitung total dan rata-rata slice',
        taskSteps: [
          'Buat fungsi `statistik(data []int) (int, float64)`.',
          'Kembalikan jumlah seluruh elemen (`total`) dan rata-ratanya (`float64(total) / float64(len(data))`).',
          'Cetak `Total: 300` dan `Rata-rata: 75.00` dari slice `[]int{80, 70, 90, 60}`.',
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
          'Jumlahkan semua elemen dalam loop `for _, v := range data { total += v }`.',
          'Konversi `total` dan `len(data)` ke `float64` sebelum dibagi agar hasil desimalnya akurat.',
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
    subtitle: 'Kelola kumpulan data dinamis dengan slice, for range, dan map key-value.',
    lessons: [
      {
        id: 'go-23-slice',
        number: 23,
        chapterId: 'bab-7',
        title: 'Slice, append, dan Slicing',
        summary: 'Pelajari struktur koleksi paling penting di Go: slice dinamis.',
        kind: 'lesson',
        xp: 25,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Kenapa Developer Go Lebih Suka Slice?',
            body: 'Array di Go memiliki ukuran tetap (`[3]int`), sedangkan **slice** (`[]int`) ukurannya bisa bertambah secara dinamis menggunakan `append(slice, itemBaru)`. Gunakan `len(slice)` untuk mengetahui jumlah elemennya.',
            codeExample: `buah := []string{"Apel", "Mangga"}
buah = append(buah, "Jeruk")
fmt.Println(len(buah)) // 3
fmt.Println(buah[1:3]) // [Mangga Jeruk]`,
          },
        ],
        taskTitle: 'Kelola daftar tugas dengan slice',
        taskSteps: [
          'Mulai dari `tugas := []string{"Belajar Go", "Latihan Kode"}`.',
          'Tambahkan `"Buat Proyek"` ke `tugas` menggunakan `append`.',
          'Cetak jumlah tugas (`len(tugas)`) di baris pertama.',
          'Cetak elemen terakhir (`tugas[len(tugas)-1]`) di baris kedua.',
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
          'Jangan lupa menyimpan hasil `append` kembali ke variabel: `tugas = append(tugas, "Buat Proyek")`.',
          'Indeks terakhir selalu `len(tugas) - 1`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Panjang 3 dan elemen terakhir Buat Proyek',
            expectedOutput: '3\nBuat Proyek',
            requiredCodePattern: {
              regex: '\\bappend\\s*\\(',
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
        summary: 'Jelajahi setiap elemen slice dengan indeks dan nilainya secara langsung.',
        kind: 'lesson',
        xp: 25,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Menelusuri Slice dengan range',
            body: '`for i, nilai := range slice` memberikan indeks `i` dan salinan elemen `nilai` pada tiap putaran. Jika tidak butuh indeksnya, ganti `i` dengan blank identifier `_`.',
            codeExample: `bahasa := []string{"Go", "Rust", "Python"}
for idx, b := range bahasa {
    fmt.Printf("%d. %s\\n", idx+1, b)
}`,
          },
        ],
        taskTitle: 'Saring angka genap dari slice',
        taskSteps: [
          'Diberikan `angka := []int{11, 20, 33, 42, 55, 68}`.',
          'Buat slice kosong `genap := []int{}`.',
          'Gunakan `for _, n := range angka` untuk menambahkan angka yang genap ke slice `genap`.',
          'Cetak `genap` dengan `fmt.Println(genap)`.',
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
          'Tulis `for _, n := range angka { if n%2 == 0 { genap = append(genap, n) } }`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Slice genap [20 42 68]',
            expectedOutput: '[20 42 68]',
            requiredCodePattern: {
              regex: '\\brange\\b',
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
        summary: 'Simpan, cari, periksa keberadaan key (comma-ok), dan hapus data dengan map.',
        kind: 'lesson',
        xp: 25,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Bekerja dengan Map',
            body: 'Map menyimpan pasangan kunci dan nilai (`map[TipeKey]TipeValue`). Untuk mengecek apakah sebuah key benar-benar ada di map, gunakan pola **comma-ok**: `nilai, ada := m[key]`.',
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
          'Diberikan map `menu` berisi `"nasi": 15000`, `"mie": 12000`, `"teh": 5000`.',
          'Baca string `pesanan` dari input (`fmt.Scan(&pesanan)`).',
          'Cek menggunakan `harga, ok := menu[pesanan]`.',
          'Jika `ok` benar, cetak `Harga: <harga>`. Jika tidak ada, cetak `Menu tidak tersedia`.',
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
          'Gunakan pola `harga, ok := menu[pesanan]` lalu `if ok { ... } else { ... }`.',
          'Jika ditemukan, cetak `fmt.Println("Harga:", harga)`.',
        ],
        testCases: [
          { id: 'tc-1', label: 'Menu tersedia (mie)', stdin: 'mie', expectedOutput: 'Harga: 12000' },
          { id: 'tc-2', label: 'Menu tersedia (nasi)', stdin: 'nasi', expectedOutput: 'Harga: 15000' },
          { id: 'tc-3', label: 'Menu tidak ada (bakso)', stdin: 'bakso', expectedOutput: 'Menu tidak tersedia' },
        ],
      },
      {
        id: 'go-26-tantangan-frekuensi',
        number: 26,
        chapterId: 'bab-7',
        title: 'Tantangan Bab 7: Penghitung Frekuensi Kata',
        summary: 'Gabungkan package strings, slice, dan map untuk menghitung kemunculan kata.',
        kind: 'challenge',
        xp: 40,
        estimatedMinutes: 7,
        sections: [
          {
            heading: 'Menghitung Frekuensi dengan Map',
            body: 'Karena zero value dari `int` di map adalah `0`, di Go kamu bisa langsung menulis `hitung[kata]++` tanpa perlu mengecek apakah key sudah ada sebelumnya!',
          },
        ],
        taskTitle: 'Hitung frekuensi kata dalam daftar',
        taskSteps: [
          'Diberikan slice `kata := []string{"go", "code", "go", "web", "go", "code"}`.',
          'Buat `hitung := make(map[string]int)` dan hitung kemunculan setiap kata.',
          'Cetak jumlah kemunculan kata `"go"`, `"code"`, dan `"web"` masing-masing satu baris:\n`go: 3`\n`code: 2`\n`web: 1`',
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
          'Cukup tulis 3 baris loop: `for _, kata := range daftar { hitung[kata]++ }`.',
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
    subtitle: 'Rancang tipe data kustom, pahami pointer memori, dan tambahkan perilaku lewat method.',
    lessons: [
      {
        id: 'go-27-struct',
        number: 27,
        chapterId: 'bab-8',
        title: 'Mengenal Struct',
        summary: 'Kelompokkan beberapa field data terkait menjadi satu tipe kustom yang rapi.',
        kind: 'lesson',
        xp: 25,
        estimatedMinutes: 5,
        sections: [
          {
            heading: 'Mendefinisikan Struct',
            body: 'Go tidak memakai `class` seperti Java/Python; Go memakai `struct` untuk menyusun struktur data. Kamu dapat mengakses field-nya memakai tanda titik `.`.',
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
          'Definisikan `type Produk struct` dengan field `Nama string` dan `Harga int`.',
          'Di `main()`, buat instance `p := Produk{Nama: "Keyboard", Harga: 350000}`.',
          'Cetak `Keyboard - Rp350000` menggunakan `fmt.Printf`.',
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
          'Tulis `type Produk struct { Nama string; Harga int }` di luar `func main()`.',
          'Buat variabel `p := Produk{Nama: "Keyboard", Harga: 350000}` lalu `fmt.Printf("%s - Rp%d\\n", p.Nama, p.Harga)`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Struct Produk tercetak sesuai format',
            expectedOutput: 'Keyboard - Rp350000',
            requiredCodePattern: {
              regex: 'type\\s+Produk\\s+struct',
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
        summary: 'Ubah nilai variabel asli dari dalam fungsi menggunakan pointer.',
        kind: 'lesson',
        xp: 30,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Alamat Memori & Dereference',
            body: 'Secara bawaan, Go menyalin nilai (*pass by value*) saat dikirim ke fungsi. Agar fungsi dapat mengubah variabel aslinya, kirim **pointer** (`&x` mengambil alamat, `*p` membaca/mengubah isi alamat).',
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
          'Lengkapi `func tukar(a, b *int)` agar menukar nilai yang ditunjuk oleh pointer `a` dan `b`.',
          'Di `main()`, variabel `x := 10` dan `y := 25` akan ditukar sehingga mencetak `25 10`.',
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
          'Di Go kamu bisa menukar dua nilai sekaligus dalam satu baris: `*a, *b = *b, *a`.',
          'Atau memakai variabel sementara: `temp := *a`, `*a = *b`, `*b = temp`.',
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
        summary: 'Pasangkan fungsi langsung ke struct menggunakan value receiver & pointer receiver.',
        kind: 'lesson',
        xp: 30,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Value Receiver vs Pointer Receiver',
            body: 'Method adalah fungsi yang memiliki **receiver** di antara `func` dan nama method. Gunakan **pointer receiver** `(a *Akun)` jika method perlu mengubah field struct tersebut!',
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
          'Tambahkan method pointer receiver `func (r *Rekening) Setor(jumlah int)` yang menambah `r.Saldo`.',
          'Tambahkan method `func (r Rekening) Info() string` yang mengembalikan format `fmt.Sprintf("%s: Rp%d", r.Pemilik, r.Saldo)`.',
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
          'Method `Setor` harus memakai pointer receiver `(r *Rekening)` agar perubahan `r.Saldo += jumlah` tersimpan!',
          'Method `Info` mengembalikan `fmt.Sprintf("%s: Rp%d", r.Pemilik, r.Saldo)`.',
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
        id: 'go-30-tantangan-inventaris',
        number: 30,
        chapterId: 'bab-8',
        title: 'Tantangan Bab 8: Sistem Inventaris Mini',
        summary: 'Gabungkan slice of struct, method, dan loop untuk menghitung total nilai aset.',
        kind: 'challenge',
        xp: 45,
        estimatedMinutes: 8,
        sections: [
          {
            heading: 'Proyek Mini Struktur Data',
            body: 'Di aplikasi dunia nyata, kamu sering menyimpan daftar item dalam bentuk `[]Item` dan menghitung subtotal tiap item menggunakan method pada struct.',
          },
        ],
        taskTitle: 'Hitung total nilai gudang',
        taskSteps: [
          'Struct `Item` sudah disediakan dengan `Nama string`, `Harga int`, dan `Stok int`.',
          'Tambahkan method `func (it Item) NilaiTotal() int` yang mengembalikan `it.Harga * it.Stok`.',
          'Di `main()`, jumlahkan `NilaiTotal()` dari seluruh item di `gudang`, lalu cetak `Total Aset: Rp<total>`.',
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
          'Method: `func (it Item) NilaiTotal() int { return it.Harga * it.Stok }`.',
          'Loop: `for _, item := range gudang { totalAset += item.NilaiTotal() }`. Total = 600.000 + 4.000.000 + 500.000 = 5.100.000.',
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
    subtitle: 'Kenali dua fitur superpower yang membuat Go legendaris di dunia backend.',
    lessons: [
      {
        id: 'go-31-interface',
        number: 31,
        chapterId: 'bab-9',
        title: 'Interface & Polimorfisme Implisit',
        summary: 'Tulis kode fleksibel di mana struct memenuhi interface secara otomatis.',
        kind: 'lesson',
        xp: 35,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Interface Tanpa Kata Kunci implements',
            body: 'Di Go, sebuah struct otomatis memenuhi sebuah `interface` cukup dengan memiliki semua method yang diminta interface tersebut. Inilah yang membuat kode Go sangat fleksibel dan mudah diuji!',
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
          'Interface `Bentuk` dan struct `Persegi` sudah tersedia.',
          'Tambahkan method `func (l Lingkaran) Luas() float64` menggunakan rumus `3.14 * l.Radius * l.Radius`.',
          'Fungsi `cetakLuas(b Bentuk)` akan dipanggil untuk `Persegi{Sisi: 4}` dan `Lingkaran{Radius: 10}`.',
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
          'Tulis: `func (l Lingkaran) Luas() float64 { return 3.14 * l.Radius * l.Radius }`.',
          'Persegi menghasilkan `16.00`, Lingkaran menghasilkan `314.00`.',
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
        summary: 'Jalankan tugas paralel dengan kata kunci go dan kirim data aman lewat channel.',
        kind: 'lesson',
        xp: 50,
        estimatedMinutes: 7,
        sections: [
          {
            heading: 'Konkurensi Khas Go',
            body: 'Cukup tambahkan kata kunci `go` di depan pemanggilan fungsi untuk menjalankannya sebagai **goroutine** ringan. Untuk berkomunikasi antar goroutine secara aman, gunakan **channel** (`make(chan Tipe)`):\n- `ch <- nilai` untuk mengirim data ke channel\n- `hasil := <-ch` untuk menerima data dari channel',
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
          'Buat channel `ch := make(chan int)`.',
          'Jalankan goroutine `go hitungKuadrat(9, ch)` yang mengirim `n * n` ke dalam channel `ch`.',
          'Terima hasilnya di `main()` (`hasil := <-ch`) lalu cetak `Hasil kuadrat: 81`.',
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
          'Di dalam `hitungKuadrat`: tulis `ch <- n * n`.',
          'Di dalam `main()`: tulis `hasil := <-ch` lalu `fmt.Printf("Hasil kuadrat: %d\\n", hasil)`.',
        ],
        testCases: [
          {
            id: 'tc-1',
            label: 'Data diterima dari goroutine melalui channel',
            expectedOutput: 'Hasil kuadrat: 81',
            requiredCodePattern: {
              regex: '<-',
              message: 'Gunakan operator channel <- untuk mengirim dan menerima data.',
            },
          },
        ],
      },
    ],
  },
];
