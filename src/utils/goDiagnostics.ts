import { GoDiagnosticMeta, GoErrorCode } from '../engine/errors';

export interface GoErrorHint {
  title: string;
  suggestion: string;
  example?: string;
}

export interface GoErrorHintInput {
  error: string;
  errorCode?: GoErrorCode | null;
  errorMeta?: GoDiagnosticMeta;
}

export function getGoErrorHint(input: GoErrorHintInput): GoErrorHint {
  const code = input.errorCode ?? 'RUNTIME_ERROR';
  const pkg = input.errorMeta?.pkg;

  switch (code) {
    case 'MISSING_IMPORT':
      return {
        title: pkg ? `Package "${pkg}" belum diimpor` : 'Package belum diimpor',
        suggestion: pkg
          ? `Tambahkan import "${pkg}" di bagian atas file setelah package main.`
          : 'Tambahkan pernyataan import "..." di bagian atas file setelah package main.',
        example: pkg ? `import "${pkg}"` : 'import "fmt"',
      };

    case 'EXECUTION_LIMIT':
      return {
        title: 'Terdeteksi perulangan tanpa batas (infinite loop)',
        suggestion:
          'Pastikan kondisi loop eventually menjadi false — misalnya naikkan counter (i++) atau tambahkan break, serta hindari alokasi sangat besar.',
        example: 'for i := 0; i < 10; i++ {\n    fmt.Println(i)\n}',
      };

    case 'UNDEFINED_IDENT':
      return {
        title: 'Variabel atau fungsi belum dideklarasikan',
        suggestion:
          'Periksa ejaan nama variabel/fungsi (Go bersifat case-sensitive), atau gunakan := saat pertama kali membuat variabel.',
        example: 'nama := "GoBebas"\nfmt.Println(nama)',
      };

    case 'CONST_ASSIGN':
      return {
        title: 'Konstanta tidak dapat diubah nilainya',
        suggestion: 'Gunakan var atau := jika nilai variabel perlu diubah selama program berjalan.',
        example: 'count := 0\ncount++',
      };

    case 'UNCLOSED_LITERAL':
      return {
        title: 'Tanda kutip, komentar, atau literal belum ditutup',
        suggestion: 'Periksa baris yang disebutkan — pastikan setiap ", `, \', dan /* */ memiliki pasangan penutup.',
        example: 'fmt.Println("Halo, Go!")',
      };

    case 'DIVIDE_BY_ZERO':
      return {
        title: 'Pembagian dengan angka nol',
        suggestion: 'Tambahkan pengecekan kondisi sebelum membagi agar penyebut tidak bernilai 0.',
        example: 'if b == 0 {\n    fmt.Println("Tidak bisa membagi dengan nol")\n    return\n}',
      };

    case 'MISSING_MAIN':
      return {
        title: 'Struktur dasar program Go belum lengkap',
        suggestion: 'Setiap program Go yang bisa dijalankan membutuhkan deklarasi package main dan fungsi func main().',
        example: 'package main\nimport "fmt"\nfunc main() {\n    fmt.Println("Halo, Go!")\n}',
      };

    case 'DEADLOCK':
      return {
        title: 'Channel mengalami deadlock',
        suggestion: 'Pastikan ada goroutine yang mengirim nilai ke channel atau panggil close(ch) sebelum menerima dengan range.',
        example: 'ch := make(chan int)\ngo func() {\n    ch <- 42\n}()\nfmt.Println(<-ch)',
      };

    case 'TYPE_MISMATCH':
      return {
        title: 'Ketidakcocokan tipe data',
        suggestion:
          'Go memiliki sistem tipe statis. Pastikan nilai yang diberikan, dikembalikan, atau dioperasikan memiliki tipe yang sesuai.',
        example: 'angka := 10\nangka = 20',
      };

    case 'SYNTAX_UNEXPECTED':
    case 'RUNTIME_ERROR':
      return {
        title: 'Periksa sintaks pada baris error',
        suggestion:
          'Cek nomor baris pada pesan error, pastikan kurung kurawal { } seimbang, dan tekan Ctrl+Space di editor untuk melihat saran kode Go.',
      };

    default: {
      const _exhaustive: never = code;
      void _exhaustive;
      return {
        title: 'Periksa sintaks pada baris error',
        suggestion:
          'Cek nomor baris pada pesan error, pastikan kurung kurawal { } seimbang, dan tekan Ctrl+Space di editor untuk melihat saran kode Go.',
      };
    }
  }
}
