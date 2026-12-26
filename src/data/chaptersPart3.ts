import { Chapter } from './types';

export const CHAPTERS_PART_3: Chapter[] = [
  {
    id: 'bab-10',
    number: 10,
    title: 'String, Rune & Pemrosesan Teks',
    subtitle: 'Pahami perbedaan byte vs rune pada teks Unicode dan merangkai string secara efisien.',
    lessons: [
      {
        id: 'go-33-byte-rune',
        number: 40,
        chapterId: 'bab-10',
        title: 'Byte vs Rune pada Teks Unicode',
        summary: 'Hitung jumlah byte UTF-8 vs jumlah karakter asli (rune) pada teks berisi simbol atau emoji.',
        kind: 'lesson',
        xp: 30,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Kenapa len(teks) bisa lebih besar dari jumlah huruf?',
            body: 'Di Go, sebuah `string` menyimpan rangkaian **byte UTF-8**, bukan jumlah huruf. Huruf biasa seperti `A` hanya memakan 1 byte, tetapi simbol atau emoji seperti `✓` atau `🚀` bisa memakan 3 sampai 4 byte.\n\nKarena itu:\n- `len(teks)` menghitung jumlah **byte**.\n- `len([]rune(teks))` mengubah teks menjadi slice karakter Unicode (`rune`) sehingga menghitung jumlah **karakter asli**.',
            codeExample: `package main

import "fmt"

func main() {
    teks := "Go🚀"
    fmt.Println("Jumlah byte:", len(teks))
    fmt.Println("Jumlah karakter (rune):", len([]rune(teks)))
}`,
            codeCaption: 'Perbandingan panjang byte vs rune',
          },
          {
            heading: 'Membaca tiap karakter dengan for range',
            body: 'Saat kamu memakai `for i, r := range teks`, Go otomatis memecah teks per **rune** (bukan per byte), sementara `i` adalah posisi byte awalnya. Untuk menampilkan rune sebagai huruf, gunakan verb `%c` di `fmt.Printf` atau `string(r)`.',
          },
        ],
        taskTitle: 'Hitung Byte dan Jumlah Karakter',
        taskSteps: [
          'Di dalam `func main()`, baca satu kata `teks` dari `fmt.Scan(&teks)` yang sudah disiapkan.',
          'Hitung jumlah byte dengan `len(teks)` dan jumlah karakter asli dengan `len([]rune(teks))`.',
          'Cetak dalam format: `Byte: <byte>, Rune: <rune>` memakai `fmt.Printf`.',
        ],
        starterCode: `package main

import "fmt"

func main() {
    var teks string
    fmt.Scan(&teks)

    // Hitung jumlah byte dan jumlah rune, lalu cetak sesuai format
}`,
        solutionCode: `package main

import "fmt"

func main() {
    var teks string
    fmt.Scan(&teks)

    jumlahByte := len(teks)
    jumlahRune := len([]rune(teks))
    fmt.Printf("Byte: %d, Rune: %d\\n", jumlahByte, jumlahRune)
}`,
        defaultStdin: 'Go🚀',
        hints: [
          'Gunakan `len(teks)` untuk jumlah byte dan `len([]rune(teks))` untuk jumlah karakter Unicode.',
          'Format cetak: `fmt.Printf("Byte: %d, Rune: %d\\n", jumlahByte, jumlahRune)`.',
        ],
        testCases: [
          {
            id: 'tc-33-1',
            label: 'Teks dengan emoji (Go🚀)',
            stdin: 'Go🚀',
            expectedOutput: 'Byte: 6, Rune: 3',
          },
          {
            id: 'tc-33-2',
            label: 'Teks ASCII biasa (Halo)',
            stdin: 'Halo',
            expectedOutput: 'Byte: 4, Rune: 4',
          },
        ],
      },
      {
        id: 'go-34-strings-builder',
        number: 41,
        chapterId: 'bab-10',
        title: 'Merangkai Teks Cepat dengan strings.Builder',
        summary: 'Bangun string di dalam perulangan secara hemat memori memakai strings.Builder.',
        kind: 'lesson',
        xp: 30,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Kenapa tidak selalu memakai + di dalam loop?',
            body: 'Setiap kali kamu menggabungkan string dengan `s = s + ...` di dalam perulangan, Go harus membuat salinan string baru di memori. Untuk perulangan banyak, cara yang jauh lebih efisien adalah memakai `strings.Builder`.\n\nMethod utama `strings.Builder`:\n- `b.WriteString("teks")` untuk menambah teks.\n- `b.WriteRune(\'-\')` untuk menambah satu karakter.\n- `b.String()` untuk mengambil hasil akhir sebagai `string`.',
            codeExample: `package main

import (
    "fmt"
    "strings"
)

func main() {
    var b strings.Builder
    for i := 1; i <= 3; i++ {
        if i > 1 {
            b.WriteString("-")
        }
        b.WriteString(fmt.Sprintf("item%d", i))
    }
    fmt.Println(b.String())
}`,
            codeCaption: 'Merangkai teks dengan strings.Builder',
          },
        ],
        taskTitle: 'Buat Deret Label dengan strings.Builder',
        taskSteps: [
          'Baca angka `n` dari `fmt.Scan(&n)`.',
          'Deklarasikan `var b strings.Builder`.',
          'Gunakan perulangan dari `1` sampai `n` untuk menulis `#1`, `#2`, dst. dipisahkan spasi (`" "`) memakai `b.WriteString(...)`.',
          'Cetak hasil akhirnya dengan `fmt.Println(b.String())`.',
        ],
        starterCode: `package main

import (
    "fmt"
    "strings"
)

func main() {
    var n int
    fmt.Scan(&n)

    var b strings.Builder
    // Rangkai label #1 #2 ... #n menggunakan b.WriteString

    fmt.Println(b.String())
}`,
        solutionCode: `package main

import (
    "fmt"
    "strings"
)

func main() {
    var n int
    fmt.Scan(&n)

    var b strings.Builder
    for i := 1; i <= n; i++ {
        if i > 1 {
            b.WriteString(" ")
        }
        b.WriteString(fmt.Sprintf("#%d", i))
    }

    fmt.Println(b.String())
}`,
        defaultStdin: '4',
        hints: [
          'Tambahkan spasi hanya ketika `i > 1` agar tidak ada spasi ekstra di awal atau akhir.',
          'Gunakan `b.WriteString(fmt.Sprintf("#%d", i))` di dalam loop `for i := 1; i <= n; i++`.',
        ],
        testCases: [
          {
            id: 'tc-34-1',
            label: 'n = 4',
            stdin: '4',
            expectedOutput: '#1 #2 #3 #4',
            requiredCodeCheck: {
              ast: { kind: 'forLoop' },
              message: 'Gunakan perulangan for bersama strings.Builder untuk merangkai label.',
            },
          },
          {
            id: 'tc-34-2',
            label: 'n = 2',
            stdin: '2',
            expectedOutput: '#1 #2',
          },
        ],
      },
      {
        id: 'go-q10-string-rune',
        number: 42,
        chapterId: 'bab-10',
        title: 'Kuis Cepat: String & Rune',
        summary: 'Uji pemahaman tentang byte UTF-8, tipe rune, dan strings.Builder.',
        kind: 'quiz',
        xp: 20,
        estimatedMinutes: 3,
        intro: 'Pastikan kamu paham perbedaan byte vs rune sebelum mengerjakan tantangan pembuat slug teks.',
        questions: [
          {
            prompt: 'Apa yang dihitung oleh fungsi len("Go🚀") di Go?',
            options: [
              'Jumlah karakter (3)',
              'Jumlah byte UTF-8 (6)',
              'Jumlah kata (1)',
              'Error karena string tidak boleh berisi emoji',
            ],
            correctIndex: 1,
            explanation: 'len(s) pada string di Go selalu menghitung jumlah byte UTF-8. Huruf G dan o masing-masing 1 byte, sedangkan emoji roket 4 byte, sehingga totalnya 6 byte.',
          },
          {
            prompt: 'Cara mana yang paling tepat untuk menghitung jumlah karakter Unicode asli pada string s?',
            options: [
              'len(s)',
              'cap(s)',
              'len([]rune(s))',
              'strings.Count(s, " ")',
            ],
            correctIndex: 2,
            explanation: 'Konversi []rune(s) memecah string menjadi slice titik kode Unicode (rune), sehingga len([]rune(s)) menghasilkan jumlah karakter yang sebenarnya.',
          },
          {
            prompt: 'Mengapa strings.Builder lebih disarankan daripada operator + saat merangkai teks di dalam perulangan panjang?',
            options: [
              'Karena operator + tidak bisa menggabungkan string di Go',
              'Karena strings.Builder menghindari pembuatan salinan string berulang di memori',
              'Karena strings.Builder otomatis mengurutkan huruf',
              'Karena strings.Builder hanya bekerja di goroutine',
            ],
            correctIndex: 1,
            explanation: 'String di Go bersifat immutable, sehingga penggabungan dengan + di dalam loop membuat alokasi baru terus-menerus. strings.Builder menampung teks di buffer sebelum dipanggil .String().',
          },
        ],
      },
      {
        id: 'go-35-tantangan-slug',
        number: 43,
        chapterId: 'bab-10',
        title: 'Tantangan Bab: Pembuat Slug Artikel',
        summary: 'Gabungkan strings.ToLower, strings.Fields, dan strings.Builder untuk membuat URL slug rapi.',
        kind: 'challenge',
        xp: 40,
        estimatedMinutes: 8,
        sections: [
          {
            heading: 'Studi Kasus: URL Slug Berita & Blog',
            body: 'Website blog biasanya mengubah judul seperti `"Belajar Go Dasar"` menjadi URL ramah seperti `belajar-go-dasar`.\n\nKita juga memakai `slices.Contains` atau daftar kata yang diabaikan, dan merangkai hasilnya dengan `strings.Builder` atau `strings.Join`.',
          },
        ],
        taskTitle: 'Bangun Fungsi buatSlug(kata []string) string',
        taskSteps: [
          'Lengkapi fungsi `buatSlug(kata []string) string` yang mengubah semua kata ke huruf kecil (`strings.ToLower`) lalu menggabungkannya dengan tanda `-` menggunakan `strings.Builder`.',
          'Lewati kata kosong jika ada (setelah `strings.TrimSpace`).',
          'Di `main()`, baca jumlah kata `n` lalu `n` kata dari `stdin`, panggil `buatSlug`, dan cetak hasilnya.',
        ],
        starterCode: `package main

import (
    "fmt"
    "strings"
)

func buatSlug(kata []string) string {
    var b strings.Builder
    // Ubah setiap kata ke huruf kecil dan gabungkan dengan "-"
    return b.String()
}

func main() {
    var n int
    fmt.Scan(&n)
    kata := make([]string, n)
    for i := 0; i < n; i++ {
        fmt.Scan(&kata[i])
    }
    fmt.Println(buatSlug(kata))
}`,
        solutionCode: `package main

import (
    "fmt"
    "strings"
)

func buatSlug(kata []string) string {
    var b strings.Builder
    for _, k := range kata {
        bersih := strings.ToLower(strings.TrimSpace(k))
        if bersih == "" {
            continue
        }
        if b.Len() > 0 {
            b.WriteString("-")
        }
        b.WriteString(bersih)
    }
    return b.String()
}

func main() {
    var n int
    fmt.Scan(&n)
    kata := make([]string, n)
    for i := 0; i < n; i++ {
        fmt.Scan(&kata[i])
    }
    fmt.Println(buatSlug(kata))
}`,
        defaultStdin: '3 Belajar Go Modern',
        hints: [
          'Cek `if b.Len() > 0 { b.WriteString("-") }` sebelum menulis kata berikutnya agar tidak ada tanda `-` di depan.',
          'Gunakan `strings.ToLower(strings.TrimSpace(k))` pada tiap elemen slice.',
        ],
        testCases: [
          {
            id: 'tc-35-1',
            label: '3 kata judul artikel',
            stdin: '3 Belajar Go Modern',
            expectedOutput: 'belajar-go-modern',
            requiredCodeCheck: {
              ast: { kind: 'funcDecl', name: 'buatSlug' },
              message: 'Pertahankan fungsi buatSlug sesuai instruksi.',
            },
          },
          {
            id: 'tc-35-2',
            label: '4 kata campuran kapital',
            stdin: '4 Panduan API Backend Go',
            expectedOutput: 'panduan-api-backend-go',
          },
        ],
      },
    ],
  },
  {
    id: 'bab-11',
    number: 11,
    title: 'JSON & Struct Tag untuk API',
    subtitle: 'Serialisasi dan parsing data JSON dengan package bawaan encoding/json.',
    lessons: [
      {
        id: 'go-36-json-marshal',
        number: 44,
        chapterId: 'bab-11',
        title: 'Mengubah Struct ke JSON (json.Marshal)',
        summary: 'Konversi struct Go menjadi teks JSON rapi menggunakan struct tag json:"...".',
        kind: 'lesson',
        xp: 35,
        estimatedMinutes: 7,
        sections: [
          {
            heading: 'Mengirim Data API dengan encoding/json',
            body: 'Hampir semua layanan backend Go bertukar data dalam format **JSON**. Package bawaan `encoding/json` menyediakan `json.Marshal(nilai)` yang mengembalikan `([]byte, error)`.\n\nAda dua aturan penting saat mengubah struct ke JSON di Go:\n- **Hanya field berhuruf awal KAPITAL (exported)** yang masuk ke JSON. Field berhuruf kecil seperti `rahasia` akan otomatis dilewati.\n- **Struct tag** seperti `json:"nama"` (dibungkus tanda backtick) menentukan nama key di JSON. Tambahkan `,omitempty` agar field kosong tidak ikut dicetak, atau `json:"-"` untuk selalu menyembunyikannya.',
            codeExample: `package main

import (
    "encoding/json"
    "fmt"
)

type Produk struct {
    Nama   string \`json:"nama"\`
    Harga  int    \`json:"harga"\`
    Diskon int    \`json:"diskon,omitempty"\`
}

func main() {
    p := Produk{Nama: "Kopi", Harga: 18000}
    data, err := json.Marshal(p)
    if err != nil {
        fmt.Println("Error:", err)
        return
    }
    fmt.Println(string(data))
}`,
            codeCaption: 'Struct tag json dan omitempty',
          },
        ],
        taskTitle: 'Ubah Struct Pengguna ke JSON',
        taskSteps: [
          'Lengkapi struct `Pengguna` dengan field `Nama string` (tag `json:"nama"`), `Umur int` (tag `json:"umur"`), dan `Token string` (tag `json:"-"` agar tidak ikut tercetak).',
          'Baca `nama` dan `umur` dari `fmt.Scan(&nama, &umur)`, lalu buat `Pengguna{Nama: nama, Umur: umur, Token: "rahasia"}`.',
          'Konversi dengan `json.Marshal` dan cetak sebagai string (`fmt.Println(string(data))`).',
        ],
        starterCode: `package main

import (
    "encoding/json"
    "fmt"
)

type Pengguna struct {
    // Tambahkan field Nama, Umur, dan Token dengan struct tag json
}

func main() {
    var nama string
    var umur int
    fmt.Scan(&nama, &umur)

    // Buat struct Pengguna, marshal ke JSON, dan cetak string(data)
}`,
        solutionCode: `package main

import (
    "encoding/json"
    "fmt"
)

type Pengguna struct {
    Nama  string \`json:"nama"\`
    Umur  int    \`json:"umur"\`
    Token string \`json:"-"\`
}

func main() {
    var nama string
    var umur int
    fmt.Scan(&nama, &umur)

    u := Pengguna{Nama: nama, Umur: umur, Token: "rahasia"}
    data, err := json.Marshal(u)
    if err != nil {
        fmt.Println("Error:", err)
        return
    }
    fmt.Println(string(data))
}`,
        defaultStdin: 'Budi 24',
        hints: [
          'Tulis tag di sebelah tipe field memakai tanda backtick, contohnya seperti `Nama string` diikuti tag `json:"nama"`.',
          'Pasang tag `json:"-"` pada field `Token` supaya tidak ikut keluar di JSON.',
        ],
        testCases: [
          {
            id: 'tc-36-1',
            label: 'Pengguna Budi 24',
            stdin: 'Budi 24',
            expectedOutput: '{"nama":"Budi","umur":24}',
            requiredCodeCheck: {
              ast: { kind: 'call', pkg: 'json', name: 'Marshal' },
              message: 'Gunakan json.Marshal untuk mengubah struct menjadi JSON.',
            },
          },
          {
            id: 'tc-36-2',
            label: 'Pengguna Siti 19',
            stdin: 'Siti 19',
            expectedOutput: '{"nama":"Siti","umur":19}',
          },
        ],
      },
      {
        id: 'go-37-json-unmarshal',
        number: 45,
        chapterId: 'bab-11',
        title: 'Membaca JSON ke Struct (json.Unmarshal)',
        summary: 'Parse string JSON masuk menjadi struct Go menggunakan pointer &target.',
        kind: 'lesson',
        xp: 35,
        estimatedMinutes: 7,
        sections: [
          {
            heading: 'Parsing Request JSON dengan json.Unmarshal',
            body: 'Kebalikan dari `Marshal` adalah `json.Unmarshal([]byte(teksJSON), &target)`. Perhatikan dua hal wajib:\n- Argumen pertama bertipe `[]byte`, jadi ubah string dengan `[]byte(teksJSON)`.\n- Argumen kedua **wajib berupa pointer** (`&target`) agar `json.Unmarshal` bisa mengisi field struct aslinya.',
            codeExample: `package main

import (
    "encoding/json"
    "fmt"
)

type Pesanan struct {
    Menu   string \`json:"menu"\`
    Jumlah int    \`json:"jumlah"\`
}

func main() {
    mentah := \`{"menu":"Nasi Goreng","jumlah":2}\`
    var p Pesanan
    if err := json.Unmarshal([]byte(mentah), &p); err != nil {
        fmt.Println("Gagal parse:", err)
        return
    }
    fmt.Printf("%dx %s\\n", p.Jumlah, p.Menu)
}`,
            codeCaption: 'Parsing JSON ke struct memakai pointer &p',
          },
        ],
        taskTitle: 'Parse JSON Profil Produk',
        taskSteps: [
          'Definisikan struct `Item` dengan field `Kode string` (`json:"kode"`) dan `Stok int` (`json:"stok"`).',
          'Di `main()`, baca satu string JSON `raw` dari `fmt.Scan(&raw)` (tanpa spasi di dalam JSON).',
          'Parse ke variabel `var item Item` memakai `json.Unmarshal([]byte(raw), &item)`.',
          'Cetak format: `Kode <kode>: <stok> unit`.',
        ],
        starterCode: `package main

import (
    "encoding/json"
    "fmt"
)

type Item struct {
    Kode string \`json:"kode"\`
    Stok int    \`json:"stok"\`
}

func main() {
    var raw string
    fmt.Scan(&raw)

    // Parse raw JSON ke var item Item lalu cetak "Kode <kode>: <stok> unit"
}`,
        solutionCode: `package main

import (
    "encoding/json"
    "fmt"
)

type Item struct {
    Kode string \`json:"kode"\`
    Stok int    \`json:"stok"\`
}

func main() {
    var raw string
    fmt.Scan(&raw)

    var item Item
    if err := json.Unmarshal([]byte(raw), &item); err != nil {
        fmt.Println("Error:", err)
        return
    }
    fmt.Printf("Kode %s: %d unit\\n", item.Kode, item.Stok)
}`,
        defaultStdin: '{"kode":"KP-01","stok":12}',
        hints: [
          'Jangan lupa tanda `&` di depan variabel tujuan: `json.Unmarshal([]byte(raw), &item)`.',
          'Cetak hasil menggunakan `fmt.Printf("Kode %s: %d unit\\n", item.Kode, item.Stok)`.',
        ],
        testCases: [
          {
            id: 'tc-37-1',
            label: 'Item KP-01 stok 12',
            stdin: '{"kode":"KP-01","stok":12}',
            expectedOutput: 'Kode KP-01: 12 unit',
            requiredCodeCheck: {
              ast: { kind: 'call', pkg: 'json', name: 'Unmarshal' },
              message: 'Gunakan json.Unmarshal untuk mem-parsing input JSON.',
            },
          },
          {
            id: 'tc-37-2',
            label: 'Item TH-09 stok 5',
            stdin: '{"kode":"TH-09","stok":5}',
            expectedOutput: 'Kode TH-09: 5 unit',
          },
        ],
      },
      {
        id: 'go-q11-json',
        number: 46,
        chapterId: 'bab-11',
        title: 'Kuis Cepat: Serialisasi JSON di Go',
        summary: 'Cek pemahaman tentang exported field, struct tag, Marshal, dan Unmarshal.',
        kind: 'quiz',
        xp: 20,
        estimatedMinutes: 3,
        intro: 'Pastikan kamu paham aturan penting encoding/json sebelum mengerjakan tantangan kasir JSON.',
        questions: [
          {
            prompt: 'Mengapa field bernama "harga int" (huruf awal kecil) pada struct tidak muncul saat dipanggil json.Marshal?',
            options: [
              'Karena tipe int tidak didukung JSON',
              'Karena di Go hanya field exported (diawali huruf kapital) yang dibaca oleh encoding/json',
              'Karena nilainya terlalu kecil',
              'Karena belum dipanggil fmt.Println',
            ],
            correctIndex: 1,
            explanation: 'Package encoding/json berada di luar package main, sehingga hanya bisa membaca field exported yang diawali huruf besar seperti Harga.',
          },
          {
            prompt: 'Apa efek tag json:"-" pada sebuah field struct?',
            options: [
              'Mengubah nilai field menjadi negatif',
              'Selalu mengecualikan field tersebut dari proses Marshal dan Unmarshal JSON',
              'Menjadikan key JSON bernama tanda minus',
              'Menghapus field dari memori saat program selesai',
            ],
            correctIndex: 1,
            explanation: 'Tag json:"-" menandai field sensitif seperti password atau token agar tidak pernah disertakan dalam output JSON.',
          },
          {
            prompt: 'Mengapa kita harus mengirim &item (pointer) sebagai argumen kedua json.Unmarshal?',
            options: [
              'Supaya json.Unmarshal bisa memodifikasi nilai struct asli, bukan salinannya',
              'Supaya proses lebih lambat dan aman',
              'Karena Go tidak mendukung struct sebagai argumen fungsi',
              'Agar hasil JSON otomatis diurutkan',
            ],
            correctIndex: 0,
            explanation: 'Tanpa pointer (&), fungsi hanya menerima salinan struct sehingga data hasil parsing tidak pernah tersimpan ke variabel aslimu.',
          },
        ],
      },
      {
        id: 'go-38-tantangan-kasir-json',
        number: 47,
        chapterId: 'bab-11',
        title: 'Tantangan Bab: Rekap Transaksi Kasir JSON',
        summary: 'Parse daftar belanja JSON menjadi slice struct, hitung total bayar, lalu kembalikan ringkasan JSON.',
        kind: 'challenge',
        xp: 45,
        estimatedMinutes: 9,
        sections: [
          {
            heading: 'Alur Nyata Endpoint Backend Go',
            body: 'Sebuah API kasir menerima daftar item dalam bentuk JSON array (`[{"nama":"Kopi","harga":15000,"qty":2}]`), menghitung total item dan total rupiah, lalu mengembalikan respons JSON ringkasan `{"jumlah_item":2,"total":30000}`.',
          },
        ],
        taskTitle: 'Parsing Array JSON & Hasilkan Ringkasan JSON',
        taskSteps: [
          'Baca string JSON array `raw` dari `fmt.Scan(&raw)` lalu parse ke `var daftar []ItemBelanja` dengan `json.Unmarshal`.',
          'Hitung `totalQty` (jumlah semua `Qty`) dan `totalHarga` (jumlah semua `Harga * Qty`).',
          'Masukkan ke struct `Ringkasan{JumlahItem: totalQty, Total: totalHarga}` dengan tag `json:"jumlah_item"` dan `json:"total"`.',
          'Marshal struct `Ringkasan` ke JSON dan cetak hasilnya.',
        ],
        starterCode: `package main

import (
    "encoding/json"
    "fmt"
)

type ItemBelanja struct {
    Nama  string \`json:"nama"\`
    Harga int    \`json:"harga"\`
    Qty   int    \`json:"qty"\`
}

type Ringkasan struct {
    JumlahItem int \`json:"jumlah_item"\`
    Total      int \`json:"total"\`
}

func main() {
    var raw string
    fmt.Scan(&raw)

    // Unmarshal raw ke []ItemBelanja, hitung total, lalu Marshal Ringkasan ke JSON
}`,
        solutionCode: `package main

import (
    "encoding/json"
    "fmt"
)

type ItemBelanja struct {
    Nama  string \`json:"nama"\`
    Harga int    \`json:"harga"\`
    Qty   int    \`json:"qty"\`
}

type Ringkasan struct {
    JumlahItem int \`json:"jumlah_item"\`
    Total      int \`json:"total"\`
}

func main() {
    var raw string
    fmt.Scan(&raw)

    var daftar []ItemBelanja
    if err := json.Unmarshal([]byte(raw), &daftar); err != nil {
        fmt.Println("Error:", err)
        return
    }

    totalQty := 0
    totalHarga := 0
    for _, item := range daftar {
        totalQty += item.Qty
        totalHarga += item.Harga * item.Qty
    }

    out, err := json.Marshal(Ringkasan{JumlahItem: totalQty, Total: totalHarga})
    if err != nil {
        fmt.Println("Error:", err)
        return
    }
    fmt.Println(string(out))
}`,
        defaultStdin: '[{"nama":"Kopi","harga":15000,"qty":2},{"nama":"Roti","harga":10000,"qty":1}]',
        hints: [
          'Deklarasikan `var daftar []ItemBelanja` lalu panggil `json.Unmarshal([]byte(raw), &daftar)`.',
          'Loop dengan `for _, item := range daftar` untuk menjumlahkan `item.Qty` dan `item.Harga * item.Qty`.',
        ],
        testCases: [
          {
            id: 'tc-38-1',
            label: '2 item (Kopi + Roti)',
            stdin: '[{"nama":"Kopi","harga":15000,"qty":2},{"nama":"Roti","harga":10000,"qty":1}]',
            expectedOutput: '{"jumlah_item":3,"total":40000}',
            requiredCodeCheck: {
              ast: { kind: 'call', pkg: 'json', name: 'Marshal' },
              message: 'Gunakan json.Marshal untuk menghasilkan JSON ringkasan.',
            },
          },
          {
            id: 'tc-38-2',
            label: '1 item Teh 3 gelas',
            stdin: '[{"nama":"Teh","harga":8000,"qty":3}]',
            expectedOutput: '{"jumlah_item":3,"total":24000}',
          },
        ],
      },
    ],
  },
  {
    id: 'bab-12',
    number: 12,
    title: 'Select Channel & Mini-Project Backend',
    subtitle: 'Kelola banyak channel sekaligus dengan select dan bangun simulasi worker antrian.',
    lessons: [
      {
        id: 'go-39-select-channel',
        number: 48,
        chapterId: 'bab-12',
        title: 'Memantau Banyak Channel dengan select',
        summary: 'Gunakan statement select untuk menerima pesan dari channel mana saja yang sudah siap.',
        kind: 'lesson',
        xp: 35,
        estimatedMinutes: 7,
        sections: [
          {
            heading: 'Switch khusus untuk Channel',
            body: 'Saat program memiliki lebih dari satu channel, kita tidak ingin menunggu satu channel saja dan memblokir yang lain. Go menyediakan `select` — bentuknya mirip `switch`, tetapi setiap `case` berisi operasi kirim (`ch <- v`) atau terima (`v := <-ch`) pada channel.\n\nBegitu salah satu channel siap, `select` langsung mengeksekusi `case` tersebut.',
            codeExample: `package main

import "fmt"

func main() {
    chEmail := make(chan string, 1)
    chSMS := make(chan string, 1)

    chSMS <- "OTP: 4829"

    select {
    case msg := <-chEmail:
        fmt.Println("Dari Email:", msg)
    case msg := <-chSMS:
        fmt.Println("Dari SMS:", msg)
    }
}`,
            codeCaption: 'Memilih channel yang siap dengan select',
          },
        ],
        taskTitle: 'Pilih Jalur Notifikasi yang Siap',
        taskSteps: [
          'Program membaca pilihan jalur (`"email"` atau `"wa"`) dan pesan dari `stdin`.',
          'Jika jalur adalah `"email"`, kirim pesan ke `chEmail`; selain itu kirim ke `chWA`.',
          'Gunakan blok `select` untuk menerima dari `chEmail` (cetak `Email: <pesan>`) atau `chWA` (cetak `WA: <pesan>`).',
        ],
        starterCode: `package main

import "fmt"

func main() {
    var jalur, pesan string
    fmt.Scan(&jalur, &pesan)

    chEmail := make(chan string, 1)
    chWA := make(chan string, 1)

    if jalur == "email" {
        chEmail <- pesan
    } else {
        chWA <- pesan
    }

    // Gunakan select untuk mencetak dari chEmail atau chWA
}`,
        solutionCode: `package main

import "fmt"

func main() {
    var jalur, pesan string
    fmt.Scan(&jalur, &pesan)

    chEmail := make(chan string, 1)
    chWA := make(chan string, 1)

    if jalur == "email" {
        chEmail <- pesan
    } else {
        chWA <- pesan
    }

    select {
    case msg := <-chEmail:
        fmt.Println("Email:", msg)
    case msg := <-chWA:
        fmt.Println("WA:", msg)
    }
}`,
        defaultStdin: 'wa PesananDikirim',
        hints: [
          'Tulis dua case di dalam `select { ... }`: `case msg := <-chEmail:` dan `case msg := <-chWA:`.',
          'Di dalam masing-masing case, panggil `fmt.Println("Email:", msg)` atau `fmt.Println("WA:", msg)`.',
        ],
        testCases: [
          {
            id: 'tc-39-1',
            label: 'Jalur WA',
            stdin: 'wa PesananDikirim',
            expectedOutput: 'WA: PesananDikirim',
            requiredCodeCheck: {
              ast: { kind: 'selectStmt' },
              message: 'Gunakan statement select untuk memilih channel yang siap.',
            },
          },
          {
            id: 'tc-39-2',
            label: 'Jalur Email',
            stdin: 'email InvoiceTerbit',
            expectedOutput: 'Email: InvoiceTerbit',
          },
        ],
      },
      {
        id: 'go-40-select-default',
        number: 49,
        chapterId: 'bab-12',
        title: 'Operasi Non-Blocking dengan select + default',
        summary: 'Hindari program macet (deadlock) saat channel kosong atau penuh memakai cabang default.',
        kind: 'lesson',
        xp: 35,
        estimatedMinutes: 6,
        sections: [
          {
            heading: 'Menambahkan Fallback default pada select',
            body: 'Jika semua channel di dalam `select` sedang kosong (atau penuh saat mengirim) dan tidak ada cabang `default`, program akan menunggu dan bisa terkena **deadlock**.\n\nDengan menambahkan `default:`, `select` menjadi **non-blocking**: jika tidak ada channel yang siap saat itu juga, cabang `default` langsung dijalankan.',
            codeExample: `package main

import "fmt"

func main() {
    antrian := make(chan string, 1)

    select {
    case tugas := <-antrian:
        fmt.Println("Proses:", tugas)
    default:
        fmt.Println("Antrian kosong, lanjut kerja lain")
    }
}`,
            codeCaption: 'Non-blocking receive dengan select + default',
          },
        ],
        taskTitle: 'Cek Antrian Tanpa Memblokir',
        taskSteps: [
          'Program membaca status `isi` (`"ada"` atau `"kosong"`) dari `stdin`. Jika `"ada"`, satu tugas `"CetakResi"` dimasukkan ke channel `antrian`.',
          'Gunakan `select` dengan `case tugas := <-antrian:` untuk mencetak `Diproses: <tugas>` dan `default:` untuk mencetak `Tidak ada tugas`.',
        ],
        starterCode: `package main

import "fmt"

func main() {
    var status string
    fmt.Scan(&status)

    antrian := make(chan string, 1)
    if status == "ada" {
        antrian <- "CetakResi"
    }

    // Gunakan select + default agar tidak deadlock saat channel kosong
}`,
        solutionCode: `package main

import "fmt"

func main() {
    var status string
    fmt.Scan(&status)

    antrian := make(chan string, 1)
    if status == "ada" {
        antrian <- "CetakResi"
    }

    select {
    case tugas := <-antrian:
        fmt.Println("Diproses:", tugas)
    default:
        fmt.Println("Tidak ada tugas")
    }
}`,
        defaultStdin: 'kosong',
        hints: [
          'Tambahkan cabang `default:` di bagian bawah blok `select` untuk mencetak `"Tidak ada tugas"`.',
        ],
        testCases: [
          {
            id: 'tc-40-1',
            label: 'Channel kosong (non-blocking)',
            stdin: 'kosong',
            expectedOutput: 'Tidak ada tugas',
            requiredCodeCheck: {
              ast: { kind: 'selectStmt' },
              message: 'Gunakan select dengan cabang default.',
            },
          },
          {
            id: 'tc-40-2',
            label: 'Channel berisi tugas',
            stdin: 'ada',
            expectedOutput: 'Diproses: CetakResi',
          },
        ],
      },
      {
        id: 'go-q12-select',
        number: 50,
        chapterId: 'bab-12',
        title: 'Kuis Cepat: Pola Konkurensi Go',
        summary: 'Review singkat tentang select, cabang default, dan keamanan channel.',
        kind: 'quiz',
        xp: 20,
        estimatedMinutes: 3,
        intro: 'Selesaikan kuis akhir ini sebelum masuk ke Tantangan Akhir Mini-Project Backend Go!',
        questions: [
          {
            prompt: 'Apa fungsi utama statement select di Go?',
            options: [
              'Memilih elemen acak dari sebuah slice',
              'Menunggu dan mengeksekusi operasi kirim/terima dari beberapa channel sekaligus',
              'Mengambil data langsung dari database SQL',
              'Menggantikan semua fungsi if-else biasa',
            ],
            correctIndex: 1,
            explanation: 'select dirancang khusus untuk memantau beberapa operasi channel (kirim atau terima) secara bersamaan dan menjalankan case yang siap.',
          },
          {
            prompt: 'Apa yang terjadi jika semua channel di dalam select sedang kosong dan terdapat cabang default?',
            options: [
              'Program langsung terkena deadlock',
              'Program menunggu selamanya',
              'Cabang default langsung dijalankan tanpa menunggu (non-blocking)',
              'Channel otomatis dihapus',
            ],
            correctIndex: 2,
            explanation: 'Cabang default membuat select bersifat non-blocking sehingga program langsung menjalankan kode fallback bila belum ada channel yang siap.',
          },
          {
            prompt: 'Apa yang terjadi jika kita mengirim ke channel berkapasitas 1 yang sudah penuh di dalam select yang memiliki cabang default?',
            options: [
              'Cabang default dijalankan karena channel pengiriman belum siap menerima data baru',
              'Data lama otomatis tertimpa',
              'Kapasitas channel otomatis bertambah jadi 2',
              'Program crash dengan syntax error',
            ],
            correctIndex: 0,
            explanation: 'Saat buffer channel penuh, operasi kirim belum siap sehingga select langsung mengambil cabang default.',
          },
        ],
      },
      {
        id: 'go-41-tantangan-worker-pesanan',
        number: 51,
        chapterId: 'bab-12',
        title: 'Tantangan Akhir: Antrian Worker Pesanan Toko',
        summary: 'Gabungkan struct, JSON, goroutine, channel, dan select dalam simulasi mini-backend Go.',
        kind: 'challenge',
        xp: 50,
        estimatedMinutes: 10,
        sections: [
          {
            heading: 'Proyek Penutup: Mini-Backend Antrian Pesanan',
            body: 'Selamat! Kamu sudah sampai di tantangan terakhir **GoBebas**.\n\nDi sini kamu akan menggabungkan hampir seluruh ilmu dari Bab 1 sampai Bab 12: menerima `n` kode pesanan, memproses tiap pesanan lewat fungsi goroutine yang mengirim struct `LogPesanan` ke channel, lalu mengonversi rekapnya menjadi output **JSON** yang rapi.',
          },
        ],
        taskTitle: 'Proses Antrian Pesanan ke Log JSON',
        taskSteps: [
          'Lengkapi fungsi `prosesPesanan(kode string, ch chan LogPesanan)` agar mengirim `LogPesanan{Kode: kode, Status: "SELESAI"}` ke `ch`.',
          'Di `main()`, baca jumlah `n` lalu `n` kode pesanan. Untuk tiap kode, jalankan `go prosesPesanan(kode, ch)`.',
          'Kumpulkan `n` hasil dari channel `ch` memakai `select` di dalam loop ke slice `hasil []LogPesanan`.',
          'Marshal `hasil` dengan `json.Marshal` dan cetak hasilnya sebagai string.',
        ],
        starterCode: `package main

import (
    "encoding/json"
    "fmt"
)

type LogPesanan struct {
    Kode   string \`json:"kode"\`
    Status string \`json:"status"\`
}

func prosesPesanan(kode string, ch chan LogPesanan) {
    // Kirim LogPesanan{Kode: kode, Status: "SELESAI"} ke channel ch
}

func main() {
    var n int
    fmt.Scan(&n)

    kodes := make([]string, n)
    for i := 0; i < n; i++ {
        fmt.Scan(&kodes[i])
    }

    ch := make(chan LogPesanan, n)
    // Jalankan goroutine untuk tiap kode, kumpulkan lewat select, lalu cetak JSON
}`,
        solutionCode: `package main

import (
    "encoding/json"
    "fmt"
)

type LogPesanan struct {
    Kode   string \`json:"kode"\`
    Status string \`json:"status"\`
}

func prosesPesanan(kode string, ch chan LogPesanan) {
    ch <- LogPesanan{Kode: kode, Status: "SELESAI"}
}

func main() {
    var n int
    fmt.Scan(&n)

    kodes := make([]string, n)
    for i := 0; i < n; i++ {
        fmt.Scan(&kodes[i])
    }

    ch := make(chan LogPesanan, n)
    for _, kode := range kodes {
        go prosesPesanan(kode, ch)
    }

    hasil := make([]LogPesanan, 0, n)
    for i := 0; i < n; i++ {
        select {
        case log := <-ch:
            hasil = append(hasil, log)
        }
    }

    data, err := json.Marshal(hasil)
    if err != nil {
        fmt.Println("Error:", err)
        return
    }
    fmt.Println(string(data))
}`,
        defaultStdin: '2 ORD-1 ORD-2',
        hints: [
          'Kirim struct ke channel dengan `ch <- LogPesanan{Kode: kode, Status: "SELESAI"}`.',
          'Ambil `n` item di dalam loop `for i := 0; i < n; i++` menggunakan `select { case log := <-ch: hasil = append(hasil, log) }`.',
        ],
        testCases: [
          {
            id: 'tc-41-1',
            label: '1 pesanan (ORD-1)',
            stdin: '1 ORD-1',
            expectedOutput: '[{"kode":"ORD-1","status":"SELESAI"}]',
            requiredCodeCheck: {
              ast: { kind: 'selectStmt' },
              message: 'Gunakan select untuk membaca hasil dari channel worker.',
            },
          },
          {
            id: 'tc-41-2',
            label: '1 pesanan lainnya (ORD-99)',
            stdin: '1 ORD-99',
            expectedOutput: '[{"kode":"ORD-99","status":"SELESAI"}]',
          },
        ],
      },
    ],
  },
];
