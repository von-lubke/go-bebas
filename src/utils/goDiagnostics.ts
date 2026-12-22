export interface GoErrorHint {
  title: string;
  suggestion: string;
  example?: string;
}

const KNOWN_PACKAGES = ['fmt', 'strings', 'strconv', 'math', 'sort', 'errors', 'time'];

export function getGoErrorHint(error: string, code: string): GoErrorHint {
  const lower = error.toLowerCase();

  // Check missing import for known standard library packages
  for (const pkg of KNOWN_PACKAGES) {
    if (
      lower.includes(`'${pkg}'`) ||
      lower.includes(`"${pkg}"`) ||
      (lower.includes('belum dideklarasikan') && new RegExp(`\\b${pkg}\\.`).test(code) && !code.includes(`"${pkg}"`))
    ) {
      return {
        title: `Package "${pkg}" belum diimpor`,
        suggestion: `Tambahkan import "${pkg}" di bagian atas file setelah package main.`,
        example: `import "${pkg}"`,
      };
    }
  }

  if (lower.includes('infinite loop')) {
    return {
      title: 'Terdeteksi perulangan tanpa batas (infinite loop)',
      suggestion:
        'Pastikan kondisi loop eventually menjadi false — misalnya naikkan counter (i++) atau tambahkan break.',
      example: 'for i := 0; i < 10; i++ {\n    fmt.Println(i)\n}',
    };
  }

  if (lower.includes('belum dideklarasikan') || lower.includes('tidak dikenal') || lower.includes('undefined')) {
    return {
      title: 'Variabel atau fungsi belum dideklarasikan',
      suggestion:
        'Periksa ejaan nama variabel/fungsi (Go bersifat case-sensitive), atau gunakan := saat pertama kali membuat variabel.',
      example: 'nama := "GoBebas"\nfmt.Println(nama)',
    };
  }

  if (lower.includes('konstanta')) {
    return {
      title: 'Konstanta tidak dapat diubah nilainya',
      suggestion: 'Gunakan var atau := jika nilai variabel perlu diubah selama program berjalan.',
      example: 'count := 0\ncount++',
    };
  }

  if (lower.includes('string') || lower.includes('kutip') || lower.includes('unclosed') || lower.includes('tidak ditutup')) {
    return {
      title: 'Tanda kutip atau kurung belum ditutup',
      suggestion: 'Periksa baris yang disebutkan — pastikan setiap ", (, dan { memiliki pasangan penutup.',
      example: 'fmt.Println("Halo, Go!")',
    };
  }

  if (lower.includes('pembagian dengan nol') || lower.includes('division by zero') || lower.includes('bagi nol')) {
    return {
      title: 'Pembagian dengan angka nol',
      suggestion: 'Tambahkan pengecekan kondisi sebelum membagi agar penyebut tidak bernilai 0.',
      example: 'if b == 0 {\n    fmt.Println("Tidak bisa membagi dengan nol")\n    return\n}',
    };
  }

  if (lower.includes('main')) {
    return {
      title: 'Struktur dasar program Go belum lengkap',
      suggestion: 'Setiap program Go yang bisa dijalankan membutuhkan deklarasi package main dan fungsi func main().',
      example: 'package main\nimport "fmt"\nfunc main() {\n    fmt.Println("Halo, Go!")\n}',
    };
  }

  return {
    title: 'Periksa sintaks pada baris error',
    suggestion:
      'Cek nomor baris pada pesan error, pastikan kurung kurawal { } seimbang, dan tekan Ctrl+Space di editor untuk melihat saran kode Go.',
  };
}
