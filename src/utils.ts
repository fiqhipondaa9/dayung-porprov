import { Athlete } from './types';

/**
 * Canvas utility to resize and compress raw image files to eye-safe low-resolution JPEG Base64
 * This is crucial to bypass the 1MB Firestore document limits safely and securely.
 */
export function compressImage(file: File, maxWidth = 400, maxHeight = 400, quality = 0.7): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // Maintain Aspect Ratio scaling
        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Gagal mendapatkan konteks canvas 2D'));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        // Convert canvas image to optimized compressed JPEG string
        const base64 = canvas.toDataURL('image/jpeg', quality);
        resolve(base64);
      };
      img.onerror = () => reject(new Error('Gagal memuat gambar untuk kompresi'));
    };
    reader.onerror = () => reject(new Error('Gagal membaca file'));
  });
}

/**
 * Smart NIK validation specifically for Sulawesi Tengah (central code: 72)
 */
export function validateNIK(
  nik: string, 
  tanggalLahirStr: string, // YYYY-MM-DD
  jenisKelamin: 'Laki-laki' | 'Perempuan'
): { isValid: boolean; message: string; details?: string } {
  if (!nik) {
    return { isValid: false, message: 'NIK wajib diisi.' };
  }
  
  const cleanNIK = nik.trim().replace(/\D/g, '');
  if (cleanNIK.length !== 16) {
    return { isValid: false, message: 'NIK harus terdiri dari tepat 16 digit angka.' };
  }

  // Sulawesi Tengah Province prefix is '72'
  const provCode = cleanNIK.substring(0, 2);
  if (provCode !== '72') {
    return {
      isValid: false,
      message: 'Kode Provinsi NIK harus SULAWESI TENGAH (diawali angka 72).',
      details: `Provinsi terdeteksi: ${getProvinceName(provCode)}`
    };
  }

  // Parse Tanggal Lahir from YYYY-MM-DD
  const dateParts = tanggalLahirStr.split('-');
  if (dateParts.length !== 3) {
    return { isValid: true, message: 'NIK Terformat Sulawesi Tengah.', details: 'Validasi parsial (format tanggal salah).' };
  }

  const year = dateParts[0]; // YYYY
  const month = dateParts[1]; // MM
  const day = dateParts[2];   // DD

  const nikDayPart = parseInt(cleanNIK.substring(6, 8), 10);
  const nikMonthPart = cleanNIK.substring(8, 10);
  const nikYearPart = cleanNIK.substring(10, 12);

  // Day verification: Females get day in NIK added by 40
  let expectedDay = parseInt(day, 10);
  if (jenisKelamin === 'Perempuan') {
    expectedDay += 40;
  }

  const expectedYearDigit = year.substring(2, 4);

  const dayMatches = nikDayPart === expectedDay;
  const monthMatches = nikMonthPart === month;
  const yearMatches = nikYearPart === expectedYearDigit;

  if (!dayMatches || !monthMatches || !yearMatches) {
    const formattedExpectStr = `${expectedDay.toString().padStart(2, '0')}${month}${expectedYearDigit}`;
    return {
      isValid: false,
      message: 'Digit tanggal lahir di NIK tidak cocok dengan biodata.',
      details: `NIK mendeteksi: ${cleanNIK.substring(6, 12)}. Diperlukan: ${formattedExpectStr} (Format DDMMYY, perempuan ditambahkan 40)`
    };
  }

  return { 
    isValid: true, 
    message: 'NIK terverifikasi valid sesuai kode administrasi Sulawesi Tengah.',
    details: `Kabupaten/Kota ke-${cleanNIK.substring(2, 4)}, Kecamatan ke-${cleanNIK.substring(4, 6)}`
  };
}

function getProvinceName(code: string): string {
  if (code === '72') return 'Sulawesi Tengah';
  if (code === '73') return 'Sulawesi Selatan';
  if (code === '74') return 'Sulawesi Tenggara';
  if (code === '71') return 'Sulawesi Utara';
  if (code === '75') return 'Gorontalo';
  if (code === '76') return 'Sulawesi Barat';
  return `Luar Sulawesi (${code})`;
}

/**
 * Core utility to download registrations in clean CSV format
 */
export function exportToCSV(athletes: Athlete[], filename = 'pendaftaran_atlet_rowing_2026.csv') {
  const headers = [
    'No',
    'Nama Lengkap',
    'Jenis Kelamin',
    'NIK',
    'Tempat Lahir',
    'Tanggal Lahir',
    'Nomor Pertandingan',
    'Asal Kabupaten',
    'Status Verifikasi',
    'Catatan Admin',
    'Didaftarkan Oleh'
  ];

  const rows = athletes.map((athlete, index) => [
    index + 1,
    `"${athlete.namaLengkap.replace(/"/g, '""')}"`,
    `"${athlete.jenisKelamin}"`,
    `'${athlete.nik}`, // Single-quote to prevent Excel turning NIK into scientific notation
    `"${athlete.tempatLahir.replace(/"/g, '""')}"`,
    `"${athlete.tanggalLahir}"`,
    `"${athlete.nomorPertandingan}"`,
    `"${athlete.asalKabupaten}"`,
    `"${athlete.statusVerifikasi}"`,
    `"${athlete.catatanAdmin.replace(/"/g, '""')}"`,
    `"${athlete.registeredByEmail}"`
  ]);

  const csvContent = [
    '\uFEFF' + headers.join(','), // BOM for excel compatibility
    ...rows.map(row => row.join(','))
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
