/**
 * Type declarations for POPPROV X Sulteng 2026 Rowing Athlete Registration system
 */

export type JenisKelamin = 'Laki-laki' | 'Perempuan';

export type NomorPertandingan = 'Kayak' | 'Canoe' | 'Rowing' | 'Traditional Boat Race';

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
    'K1 - Kayak Single Klasik (Pa) 1000m',
    'K1 - Kayak Single Klasik (Pa) 500m',
    'K1 - Kayak Single Klasik (Pa) 200m',
  ],
  'Canoe': [
    'C1 - Canoe Single (Pa) 1000m',
    'C1 - Canoe Single (Pa) 500m',
    'C1 - Canoe Single (Pa) 200m',
    'C1 - Canoe Single (Pi) 500m',
    'C1 - Canoe Single (Pi) 200m'
  ],
  'Rowing': [
    'Single Sculls (M1X) 2000m',
    'Single Sculls (M1X) 1000m',
    'Ergometer (Pa) 2000m',
    'Ergometer (Pa) 1000m'
  ],
  'Traditional Boat Race': [
    'TBR (Pa) 1000m',
    'TBR (Pa) 500m',
    'TBR (Pa) 200m'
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
