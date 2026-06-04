/**
 * Type declarations for POPPROV X Sulteng 2026 Rowing Athlete Registration system
 */

export type JenisKelamin = 'Laki-laki' | 'Perempuan';

export type NomorPertandingan = 'Kayak' | 'Canoe' | 'Rowing';

export type StatusVerifikasi = 'Pending' | 'Disetujui' | 'Ditolak';

export interface PublicAthlete {
  id: string;
  namaLengkap: string;
  nomorPertandingan: NomorPertandingan;
  asalKabupaten: string;
  statusVerifikasi: StatusVerifikasi;
  createdAt: any;
  updatedAt: any;
}

export interface Athlete {
  id: string;
  namaLengkap: string;
  jenisKelamin: JenisKelamin;
  nik: string;
  tempatLahir: string;
  tanggalLahir: string; // YYYY-MM-DD
  nomorPertandingan: NomorPertandingan;
  asalKabupaten: string;
  fotoTerbaru?: string; // compressed Base64 Data URL
  fotoKTP?: string;     // compressed Base64 Data URL
  statusVerifikasi: StatusVerifikasi;
  catatanAdmin: string;
  registeredBy: string;
  registeredByEmail: string;
  createdAt: any; // Firebase Timestamp or ISO Date
  updatedAt: any; // Firebase Timestamp or ISO Date
}

export interface AdminUser {
  email: string;
  createdAt: any;
}

// Allowed competition sub-categories for realistic athletic administration
export const ROWING_SUB_CATEGORIES: Record<NomorPertandingan, string[]> = {
  'Kayak': [
    'K1 - Kayak Single Klasik 1000m',
    'K2 - Kayak Double Klasik 1000m',
    'K4 - Kayak Four Klasik 500m',
    'K1 - Kayak Putri Sprint 200m'
  ],
  'Canoe': [
    'C1 - Canoe Single 1000m',
    'C2 - Canoe Double 1000m',
    'C1 - Canoe Putri Sprint 200m',
    'C2 - Canoe Putri Klasik 500m'
  ],
  'Rowing': [
    'Single Sculls (M1X) Putra',
    'Double Sculls (W2X) Putri',
    'Coxless Fours (M4-) Putra',
    'Lightweight Double Sculls (LM2X)'
  ]
};

// SULTENG municipalities list (exactly matching Sulawesi Tengah regional administration)
export const SULTENG_KABUPATEN = [
  'Kabupaten Morowali',
  'Kabupaten Morowali Utara',
  'Kabupaten Banggai',
  'Kabupaten Banggai Kepulauan',
  'Kabupaten Banggai Laut',
  'Kabupaten Tojo Una-Una',
  'Kabupaten Poso',
  'Kabupaten Sigi',
  'Kabupaten Donggala',
  'Kabupaten Parigi Moutong',
  'Kabupaten Buol',
  'Kabupaten Tolitoli',
  'Kota Palu'
] as const;

export type KabupatenSulteng = typeof SULTENG_KABUPATEN[number];

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}
