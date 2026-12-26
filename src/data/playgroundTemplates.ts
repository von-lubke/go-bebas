import { CheatsheetEntry, PlaygroundTemplate } from './types';

export const PLAYGROUND_TEMPLATES: PlaygroundTemplate[] = [
  {
    id: 'tpl-hello',
    title: 'Halo Dunia & Printf',
    category: 'Dasar',
    description: 'Contoh dasar variabel, fmt.Println, dan format angka.',
    code: `package main

import "fmt"

func main() {
    nama := "Gopher"
    versi := 1.24
    fmt.Printf("Halo, %s! Selamat ngoding di Go %.2f tanpa batas.\\n", nama, versi)
}`,
  },
  {
    id: 'tpl-stdin',
    title: 'Input Interaktif (fmt.Scan)',
    category: 'Input',
    description: 'Membaca nama dan angka dari panel Input (Stdin) lalu memprosesnya.',
    stdin: 'Alya 22',
    code: `package main

import "fmt"

func main() {
    var nama string
    var umur int
    fmt.Scan(&nama, &umur)
    fmt.Printf("Halo %s! Tahun depan umurmu %d tahun.\\n", nama, umur+1)
}`,
  },
  {
    id: 'tpl-slice-sort',
    title: 'Slice, Filter & Sorting',
    category: 'Koleksi',
    description: 'Mengurutkan slice dengan package sort dan menghitung total.',
    code: `package main

import (
    "fmt"
    "sort"
)

func main() {
    skor := []int{88, 65, 95, 72, 100, 81}
    sort.Ints(skor)
    fmt.Println("Urut naik:", skor)

    total := 0
    for _, s := range skor {
        total += s
    }
    fmt.Printf("Rata-rata: %.2f\\n", float64(total)/float64(len(skor)))
}`,
  },
  {
    id: 'tpl-map-counter',
    title: 'Penghitung Kata (Map)',
    category: 'Koleksi',
    description: 'Memecah kalimat dengan strings.Fields dan menghitung frekuensi kata.',
    code: `package main

import (
    "fmt"
    "strings"
)

func main() {
    kalimat := "belajar go itu cepat go itu mudah dan go itu seru"
    kataList := strings.Fields(kalimat)

    frekuensi := make(map[string]int)
    for _, k := range kataList {
        frekuensi[k]++
    }

    fmt.Println("Frekuensi:", frekuensi)
    fmt.Println("Kata 'go' muncul:", frekuensi["go"], "kali")
}`,
  },
  {
    id: 'tpl-struct-method',
    title: 'Struct, Pointer & Method',
    category: 'OOP Go',
    description: 'Simulasi keranjang belanja memakai struct dan pointer receiver.',
    code: `package main

import "fmt"

type Keranjang struct {
    Pemilik string
    Total   int
    Jumlah  int
}

func (k *Keranjang) TambahItem(harga int) {
    k.Total += harga
    k.Jumlah++
}

func main() {
    cart := Keranjang{Pemilik: "Nadia"}
    cart.TambahItem(45000)
    cart.TambahItem(30000)
    cart.TambahItem(15000)

    fmt.Printf("Keranjang %s: %d item, Total Rp%d\\n", cart.Pemilik, cart.Jumlah, cart.Total)
}`,
  },
  {
    id: 'tpl-goroutine',
    title: 'Goroutine & Channel',
    category: 'Konkurensi',
    description: 'Menjalankan worker goroutine dan menerima hasilnya melalui channel.',
    code: `package main

import "fmt"

func kirimPesan(nama string, ch chan string) {
    ch <- fmt.Sprintf("Tugas %s selesai diproses!", nama)
}

func main() {
    hasil := make(chan string, 3)

    go kirimPesan("Auth", hasil)
    go kirimPesan("Database", hasil)
    go kirimPesan("API", hasil)

    for i := 0; i < 3; i++ {
        fmt.Println(<-hasil)
    }
}`,
  },
  {
    id: 'tpl-json-struct',
    title: 'JSON & Struct Tag',
    category: 'Backend & JSON',
    description: 'Serialisasi struct Go ke JSON rapi dengan struct tag dan parsing balik memakai json.Unmarshal.',
    code: `package main

import (
    "encoding/json"
    "fmt"
)

type Produk struct {
    Nama  string \`json:"nama"\`
    Harga int    \`json:"harga"\`
    Aktif bool   \`json:"aktif"\`
}

func main() {
    p := Produk{Nama: "Kopi Susu", Harga: 22000, Aktif: true}
    raw, err := json.MarshalIndent(p, "", "  ")
    if err != nil {
        fmt.Println("Error:", err)
        return
    }
    fmt.Println(string(raw))

    var hasil Produk
    _ = json.Unmarshal(raw, &hasil)
    fmt.Printf("Parsed: %s (Rp%d)\\n", hasil.Nama, hasil.Harga)
}`,
  },
  {
    id: 'tpl-select-channel',
    title: 'Select Multi-Channel',
    category: 'Konkurensi',
    description: 'Memantau beberapa channel sekaligus dengan select dan fallback default non-blocking.',
    code: `package main

import "fmt"

func main() {
    chFast := make(chan string, 1)
    chSlow := make(chan string, 1)

    chFast <- "Respon cepat dari cache"

    select {
    case msg := <-chFast:
        fmt.Println("Diterima:", msg)
    case msg := <-chSlow:
        fmt.Println("Diterima:", msg)
    default:
        fmt.Println("Belum ada pesan")
    }
}`,
  },
];

export const CHEATSHEET_ENTRIES: CheatsheetEntry[] = [
  {
    id: 'cs-vars',
    category: 'Dasar',
    title: 'Variabel & Konstanta',
    description: 'Deklarasi eksplisit dengan var, singkat dengan :=, dan nilai tetap dengan const.',
    code: `package main
import "fmt"

func main() {
    var nama string = "Budi"
    umur := 21
    const pi = 3.14
    fmt.Println(nama, umur, pi)
}`,
  },
  {
    id: 'cs-printf',
    category: 'Dasar',
    title: 'Format Verbs fmt.Printf',
    description: '%s (string), %d (int), %.2f (float 2 desimal), %t (bool), %v (otomatis), %T (tipe).',
    code: `package main
import "fmt"

func main() {
    fmt.Printf("Teks: %s | Bulat: %d | Desimal: %.2f | Tipe: %T\\n", "Go", 42, 3.14159, 42)
}`,
  },
  {
    id: 'cs-if-switch',
    category: 'Alur Kontrol',
    title: 'Percabangan if & switch',
    description: 'Tanpa tanda kurung pada kondisi if, dan switch otomatis berhenti tanpa break.',
    code: `package main
import "fmt"

func main() {
    nilai := 85
    switch {
    case nilai >= 90:
        fmt.Println("A")
    case nilai >= 80:
        fmt.Println("B")
    default:
        fmt.Println("C")
    }
}`,
  },
  {
    id: 'cs-loops',
    category: 'Perulangan',
    title: 'Tiga Gaya Perulangan for',
    description: 'Klasik 3 klausa, gaya while, dan iterasi koleksi dengan for range.',
    code: `package main
import "fmt"

func main() {
    for i := 1; i <= 3; i++ {
        fmt.Println("Klasik:", i)
    }
    buah := []string{"Apel", "Jeruk"}
    for idx, b := range buah {
        fmt.Printf("%d: %s\\n", idx, b)
    }
}`,
  },
  {
    id: 'cs-funcs',
    category: 'Fungsi',
    title: 'Multiple Return & Error',
    description: 'Mengembalikan hasil sekaligus error agar kegagalan ditangani secara eksplisit.',
    code: `package main
import (
    "errors"
    "fmt"
)

func bagi(a, b float64) (float64, error) {
    if b == 0 {
        return 0, errors.New("tidak boleh nol")
    }
    return a / b, nil
}

func main() {
    if res, err := bagi(10, 2); err == nil {
        fmt.Println("Hasil:", res)
    }
}`,
  },
  {
    id: 'cs-slices',
    category: 'Koleksi',
    title: 'Slice & append',
    description: 'Daftar dinamis yang bisa ditambah dengan append dan dipotong dengan [awal:akhir].',
    code: `package main
import "fmt"

func main() {
    angka := []int{10, 20, 30}
    angka = append(angka, 40, 50)
    fmt.Println("Semua:", angka)
    fmt.Println("Potongan [1:4]:", angka[1:4])
}`,
  },
  {
    id: 'cs-maps',
    category: 'Koleksi',
    title: 'Map & Cek Comma-Ok',
    description: 'Struktur key-value cepat dengan pengecekan keberadaan key yang aman.',
    code: `package main
import "fmt"

func main() {
    skor := map[string]int{"Andi": 90, "Siti": 95}
    if val, ok := skor["Siti"]; ok {
        fmt.Println("Skor Siti:", val)
    }
    delete(skor, "Andi")
    fmt.Println("Sisa:", skor)
}`,
  },
  {
    id: 'cs-struct-pointer',
    category: 'Struct & Pointer',
    title: 'Struct & Pointer Receiver',
    description: 'Gunakan *T pada receiver method agar perubahan field langsung berdampak ke objek asli.',
    code: `package main
import "fmt"

type Counter struct {
    Nilai int
}

func (c *Counter) Tambah() {
    c.Nilai++
}

func main() {
    c := Counter{Nilai: 0}
    c.Tambah()
    c.Tambah()
    fmt.Println("Counter:", c.Nilai)
}`,
  },
  {
    id: 'cs-goroutine',
    category: 'Konkurensi',
    title: 'Goroutine & Channel',
    description: 'Menjalankan fungsi konkuren dengan go dan berkomunikasi lewat chan.',
    code: `package main
import "fmt"

func main() {
    ch := make(chan string)
    go func() {
        ch <- "Selesai dari goroutine!"
    }()
    fmt.Println(<-ch)
}`,
  },
  {
    id: 'cs-json',
    category: 'JSON & Backend',
    title: 'JSON Marshal & Unmarshal',
    description: 'Mengubah struct bertag json:"..." ke teks JSON dan mem-parsing balik ke struct.',
    code: `package main
import (
    "encoding/json"
    "fmt"
)

type User struct {
    Nama string \`json:"nama"\`
    Umur int    \`json:"umur"\`
}

func main() {
    raw, _ := json.Marshal(User{Nama: "Ayu", Umur: 23})
    fmt.Println(string(raw))
    var u User
    _ = json.Unmarshal(raw, &u)
    fmt.Println(u.Nama, u.Umur)
}`,
  },
  {
    id: 'cs-select',
    category: 'Konkurensi',
    title: 'Select & Default Non-Blocking',
    description: 'Menerima dari channel yang siap atau langsung menjalankan default jika belum ada data.',
    code: `package main
import "fmt"

func main() {
    ch := make(chan string, 1)
    ch <- "siap"
    select {
    case v := <-ch:
        fmt.Println("Channel:", v)
    default:
        fmt.Println("Kosong")
    }
}`,
  },
];
