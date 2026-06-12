import React, { useState, useEffect, useRef } from 'react';
import { 
  User, 
  CreditCard, 
  Calendar, 
  MapPin, 
  Award, 
  Upload, 
  CheckCircle2, 
  AlertTriangle, 
  FileImage,
  RefreshCw,
  Plus
} from 'lucide-react';
import { db, handleFirestoreError } from '../firebase';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Athlete, JenisKelamin, NomorPertandingan, SULTENG_KABUPATEN, ROWING_SUB_CATEGORIES, OperationType } from '../types';
import { compressImage, validateNIK } from '../utils';

interface RegistrationFormProps {
  userId: string;
  userEmail: string;
  onSuccess: () => void;
}

export default function RegistrationForm({ userId, userEmail, onSuccess }: RegistrationFormProps) {
  // Form State
  const [namaLengkap, setNamaLengkap] = useState('');
  const [jenisKelamin, setJenisKelamin] = useState<JenisKelamin>('Laki-laki');
  const [nik, setNik] = useState('');
  const [tempatLahir, setTempatLahir] = useState('');
  const [tanggalLahir, setTanggalLahir] = useState('');
  const [nomorPertandingan, setNomorPertandingan] = useState<NomorPertandingan>('Kayak');
  const [subKategori, setSubKategori] = useState('');
  const [asalKabupaten, setAsalKabupaten] = useState<string>('Kabupaten Morowali');

  // Binary/Base64 Image States
  const [fotoTerbaru, setFotoTerbaru] = useState<string | null>(null);
  const [fotoKTP, setFotoKTP] = useState<string | null>(null);

  // Image Compression Metrics
  const [fotoOriginalSize, setFotoOriginalSize] = useState<number | null>(null);
  const [fotoCompressedSize, setFotoCompressedSize] = useState<number | null>(null);
  const [ktpOriginalSize, setKtpOriginalSize] = useState<number | null>(null);
  const [ktpCompressedSize, setKtpCompressedSize] = useState<number | null>(null);

  // Loading & UI States
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [validationResult, setValidationResult] = useState<{ isValid: boolean; message: string; details?: string } | null>(null);

  // File Reference Inputs
  const fotoInputRef = useRef<HTMLInputElement>(null);
  const ktpInputRef = useRef<HTMLInputElement>(null);

  // Drag and Drop active states
  const [dragFotoActive, setDragFotoActive] = useState(false);
  const [dragKTPActive, setDragKTPActive] = useState(false);

  // Automatically pre-populate sub-category when sport changes
  useEffect(() => {
    if (nomorPertandingan) {
      setSubKategori(ROWING_SUB_CATEGORIES[nomorPertandingan][0]);
    }
  }, [nomorPertandingan]);

  // Real-time NIK Validation
  useEffect(() => {
    if (nik.trim().length >= 10 && tanggalLahir && jenisKelamin) {
      const result = validateNIK(nik, tanggalLahir, jenisKelamin);
      setValidationResult(result);
    } else {
      setValidationResult(null);
    }
  }, [nik, tanggalLahir, jenisKelamin]);

  // Format bytes helper for displaying dynamic compression savings results
  const formatBytes = (bytes: number | null, decimals = 1): string => {
    if (!bytes) return '0 B';
    if (bytes === 0) return '0 B';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  // Handle Foto Terbaru File Processing
  const handleFotoUpload = async (file: File) => {
    try {
      setFormError(null);
      setFotoOriginalSize(file.size);
      const base64 = await compressImage(file, 250, 300, 0.65); // optimize for athlete card info
      setFotoTerbaru(base64);
      setFotoCompressedSize(Math.round(base64.length * 0.75));
    } catch (err: any) {
      setFormError(`Gagal memproses Foto Terbaru: ${err.message}`);
    }
  };

  // Handle Foto KTP File Processing
  const handleKTPUpload = async (file: File) => {
    try {
      setFormError(null);
      setKtpOriginalSize(file.size);
      const base64 = await compressImage(file, 350, 250, 0.65); // optimize resolution
      setFotoKTP(base64);
      setKtpCompressedSize(Math.round(base64.length * 0.75));
    } catch (err: any) {
      setFormError(`Gagal memproses KTP: ${err.message}`);
    }
  };

  // Submit Registration Form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Initial Sanity Check
    if (!namaLengkap || !tempatLahir || !tanggalLahir || !nik) {
      setFormError('Semua kolom biodata bertanda bintang (*) wajib diisi.');
      return;
    }

    if (!fotoTerbaru) {
      setFormError('Foto Terbaru wajib diunggah.');
      return;
    }

    if (!fotoKTP) {
      setFormError('Foto KTP wajib diunggah.');
      return;
    }

    // Run official NIK verification checks
    const nikCheck = validateNIK(nik, tanggalLahir, jenisKelamin);
    if (!nikCheck.isValid) {
      setFormError(`Validasi NIK Gagal: ${nikCheck.message}. ${nikCheck.details || ''}`);
      return;
    }

    setIsSubmitting(true);
    const uniqueId = `atlet-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

    try {
      const parentRef = collection(db, 'athletes');
      const docRef = doc(parentRef, uniqueId);

      const athletePayload: Athlete = {
        id: uniqueId,
        namaLengkap: namaLengkap.trim(),
        jenisKelamin,
        nik: nik.trim().replace(/\D/g, ''),
        tempatLahir: tempatLahir.trim(),
        tanggalLahir,
        nomorPertandingan,
        asalKabupaten,
        fotoTerbaru: fotoTerbaru,
        fotoKTP: fotoKTP,
        statusVerifikasi: 'Pending',
        catatanAdmin: '',
        registeredBy: userId,
        registeredByEmail: userEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      await setDoc(docRef, athletePayload);

      // Create a duplicate safe document for tracking public status (no PII leaked)
      try {
        const publicDocRef = doc(db, 'public_athletes', uniqueId);
        await setDoc(publicDocRef, {
          id: uniqueId,
          namaLengkap: namaLengkap.trim(),
          nomorPertandingan,
          asalKabupaten,
          statusVerifikasi: 'Pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      } catch (publicErr) {
        console.warn('Gagal membuat salinan pelacakan publik:', publicErr);
      }

      // Successful Registration - Reset Form State
      setNamaLengkap('');
      setNik('');
      setTempatLahir('');
      setTanggalLahir('');
      setFotoTerbaru(null);
      setFotoKTP(null);
      setFormError(null);
      alert('Pendaftaran Atlet Berhasil Terkirim ke Database! Tim verifikator akan segera mengecek berkas Anda.');
      onSuccess();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.CREATE, `athletes/${uniqueId}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Drag Handlers for Foto Terbaru
  const handleDragFoto = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragFotoActive(true);
    } else if (e.type === "dragleave") {
      setDragFotoActive(false);
    }
  };

  const handleDropFoto = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragFotoActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFotoUpload(e.dataTransfer.files[0]);
    }
  };

  // Drag Handlers for KTP
  const handleDragKTP = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragKTPActive(true);
    } else if (e.type === "dragleave") {
      setDragKTPActive(false);
    }
  };

  const handleDropKTP = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragKTPActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleKTPUpload(e.dataTransfer.files[0]);
    }
  };

  return (
    <div id="registration-section" className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-6">
      
      {/* Registration Form (8-columns for details entry) */}
      <div className="lg:col-span-7 bg-[#0F172A]/50 backdrop-blur-md p-6 sm:p-8 rounded-2xl border border-[#1E293B] shadow-2xl">
        <div className="flex items-center gap-2 mb-6">
          <div className="bg-[#1A1F26] border border-[#334155] p-2 text-[#00F2FF] rounded-lg shadow-[0_0_15px_rgba(0,242,255,0.15)]">
            <Plus className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display font-bold text-white text-lg leading-none">
              Formulir Pendaftaran Atlet
            </h3>
            <p className="text-xs text-[#64748B] mt-1">
              Tambahkan data atlet dayung resmi perwakilan Kabupaten/Kota
            </p>
          </div>
        </div>

        {formError && (
          <div id="form-error-alert" className="mb-6 p-4 bg-rose-955/20 border border-rose-900/40 text-rose-400 text-xs rounded-xl flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Kesalahan Input Formulir</p>
              <p className="mt-0.5 leading-relaxed">{formError}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Section 1: Biodata Atlet */}
          <div>
            <span className="text-[10px] font-bold text-[#00F2FF] tracking-wider uppercase font-display select-none block mb-4">
              I. Biodata Atlet
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Nama Lengkap */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#94A3B8] mb-1.5">
                  Nama Lengkap Atlet <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-3 w-4 h-4 text-[#64748B]" />
                  <input
                    id="input-nama-lengkap"
                    type="text"
                    required
                    value={namaLengkap}
                    onChange={(e) => setNamaLengkap(e.target.value)}
                    placeholder="Contoh: Muhammad Ruslan Morowali"
                    className="w-full text-xs text-white pl-10 pr-3.5 py-3 bg-[#1A1F26] border border-[#334155] rounded-xl focus:border-[#00F2FF] outline-none transition-all placeholder:text-[#64748B] focus:bg-[#1A1F26] shadow-sm focus:shadow-[0_0_15px_rgba(0,242,255,0.08)]"
                  />
                </div>
              </div>

              {/* Jenis Kelamin */}
              <div>
                <label className="block text-xs font-semibold text-[#94A3B8] mb-1.5">
                  Jenis Kelamin <span className="text-rose-500">*</span>
                </label>
                <select
                  id="select-jenis-kelamin"
                  value={jenisKelamin}
                  onChange={(e) => setJenisKelamin(e.target.value as JenisKelamin)}
                  className="w-full text-xs text-white px-3.5 py-3 bg-[#1A1F26] border border-[#334155] rounded-xl focus:border-[#00F2FF] outline-none transition-all focus:bg-[#1A1F26]"
                >
                  <option value="Laki-laki" className="bg-[#1A1F26]">Laki-laki</option>
                  <option value="Perempuan" className="bg-[#1A1F26]">Perempuan</option>
                </select>
              </div>

              {/* NIK */}
              <div>
                <label className="block text-xs font-semibold text-[#94A3B8] mb-1.5 flex justify-between items-center">
                  <span>Nomor Induk Kependudukan (NIK) <span className="text-rose-500">*</span></span>
                  <span className="text-[9px] text-[#64748B]">Harus 16 Digit</span>
                </label>
                <div className="relative">
                  <CreditCard className="absolute left-3 top-3 w-4 h-4 text-[#64748B]" />
                  <input
                    id="input-nik"
                    type="text"
                    maxLength={16}
                    required
                    value={nik}
                    onChange={(e) => setNik(e.target.value.replace(/\D/g, ''))}
                    placeholder="Contoh: 7206131405980002"
                    className="w-full text-xs text-white pl-10 pr-3.5 py-3 bg-[#1A1F26] border border-[#334155] rounded-xl focus:border-[#00F2FF] outline-none transition-all placeholder:text-[#64748B] focus:bg-[#1A1F26] shadow-sm focus:shadow-[0_0_15px_rgba(0,242,255,0.08)]"
                  />
                </div>
              </div>

              {/* Tempat Lahir */}
              <div>
                <label className="block text-xs font-semibold text-[#94A3B8] mb-1.5">
                  Tempat Lahir <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 w-4 h-4 text-[#64748B]" />
                  <input
                    id="input-tempat-lahir"
                    type="text"
                    required
                    value={tempatLahir}
                    onChange={(e) => setTempatLahir(e.target.value)}
                    placeholder="Contoh: Bungku"
                    className="w-full text-xs text-white pl-10 pr-3.5 py-3 bg-[#1A1F26] border border-[#334155] rounded-xl focus:border-[#00F2FF] outline-none transition-all placeholder:text-[#64748B] focus:bg-[#1A1F26]"
                  />
                </div>
              </div>

              {/* Tanggal Lahir (Calendar) */}
              <div>
                <label className="block text-xs font-semibold text-[#94A3B8] mb-1.5">
                  Tanggal Lahir (Kalender) <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-3.5 w-4 h-4 text-[#64748B] z-10" />
                  <input
                    id="input-tanggal-lahir"
                    type="date"
                    required
                    value={tanggalLahir}
                    onChange={(e) => setTanggalLahir(e.target.value)}
                    className="w-full text-xs text-white pl-10 pr-3.5 py-3.5 bg-[#1A1F26] border border-[#334155] rounded-xl focus:border-[#00F2FF] outline-none transition-all relative focus:bg-[#1A1F26]"
                  />
                </div>
              </div>

              {/* SULTENG NIK Dynamic Validator Display */}
              {validationResult && (
                <div className="col-span-1 sm:col-span-2">
                  <div className={`p-3.5 rounded-xl text-[11px] leading-relaxed flex gap-2 ${
                    validationResult.isValid 
                      ? 'bg-emerald-950/20 text-emerald-400 border border-emerald-900/40' 
                      : 'bg-[#1A1F26] text-amber-400 border border-[#334155]'
                  }`}>
                    {validationResult.isValid ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400 mt-0.5" />
                    )}
                    <div>
                      <span className="font-semibold">{validationResult.message}</span>
                      {validationResult.details && <p className="text-[10px] text-[#64748B] font-mono mt-0.5">{validationResult.details}</p>}
                    </div>
                  </div>
                </div>
              )}

            </div>
          </div>

          <hr className="border-dashed border-[#1E293B]" />

          {/* Section 2: Administrasi Keolahragaan & Kontingen */}
          <div>
            <span className="text-[10px] font-bold text-[#00F2FF] tracking-wider uppercase font-display select-none block mb-4">
              II. Administrasi Cabang Olahraga
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Nomor Pertandingan */}
              <div>
                <label className="block text-xs font-semibold text-[#94A3B8] mb-1.5">
                  Nomor Pertandingan <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Award className="absolute left-3 top-3 w-4 h-4 text-[#00F2FF]" />
                  <select
                    id="select-nomor-pertandingan"
                    value={nomorPertandingan}
                    onChange={(e) => setNomorPertandingan(e.target.value as NomorPertandingan)}
                    className="w-full text-xs text-white pl-10 pr-3.5 py-3 bg-[#1A1F26] border border-[#334155] rounded-xl focus:border-[#00F2FF] outline-none transition-all focus:bg-[#1A1F26]"
                  >
                    <option value="Kayak" className="bg-[#1A1F26]">Kayak (K)</option>
                    <option value="Canoe" className="bg-[#1A1F26]">Canoe (C)</option>
                    <option value="Rowing" className="bg-[#1A1F26]">Rowing (M / W)</option>
                    <option value="Traditional Boat Race" className="bg-[#1A1F26]">Traditional Boat Race (TBR)</option>
                  </select>
                </div>
              </div>

              {/* Sub-Category / Nomor Spesifik */}
              <div>
                <label className="block text-xs font-semibold text-[#94A3B8] mb-1.5">
                  Nomor Detail / Kelas Perlombaan
                </label>
                <select
                  id="select-sub-kategori"
                  value={subKategori}
                  onChange={(e) => setSubKategori(e.target.value)}
                  className="w-full text-xs text-white px-3.5 py-3 bg-[#1A1F26] border border-[#334155] rounded-xl focus:border-[#00F2FF] outline-none transition-all focus:bg-[#1A1F26]"
                >
                  {ROWING_SUB_CATEGORIES[nomorPertandingan].map((item, idx) => (
                    <option key={idx} value={item} className="bg-[#1A1F26]">{item}</option>
                  ))}
                </select>
              </div>

              {/* Asal Kabupaten/Kota */}
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-[#94A3B8] mb-1.5">
                  Asal Kabupaten/Kota Kontingen (Sulawesi Tengah) <span className="text-rose-500">*</span>
                </label>
                <select
                  id="select-asal-kabupaten"
                  value={asalKabupaten}
                  onChange={(e) => setAsalKabupaten(e.target.value)}
                  className="w-full text-xs text-white px-3.5 py-3 bg-[#1A1F26] border border-[#334155] rounded-xl focus:border-[#00F2FF] outline-none transition-all focus:bg-[#1A1F26]"
                >
                  {SULTENG_KABUPATEN.map((k, idx) => (
                    <option key={idx} value={k} className="bg-[#1A1F26]">{k}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <hr className="border-dashed border-[#1E293B]" />

          {/* Section 3: Unggah Berkas & Identitas */}
          <div>
            <span className="text-[10px] font-bold text-[#00F2FF] tracking-wider uppercase font-display select-none block mb-4">
              III. Unggah Dokumen Pendukung (Maksimal 1.5MB)
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              
               {/* Profile Photo */}
              <div>
                <label className="block text-xs font-semibold text-[#94A3B8] mb-1.5 flex justify-between items-center">
                  <span>Foto Terbaru Resmi <span className="text-rose-500">*</span></span>
                  <span className="text-[10px] text-[#64748B]">Background Merah/Biru</span>
                </label>

                <div 
                  id="file-drop-foto"
                  onDragEnter={handleDragFoto}
                  onDragOver={handleDragFoto}
                  onDragLeave={handleDragFoto}
                  onDrop={handleDropFoto}
                  onClick={() => fotoInputRef.current?.click()}
                  className={`border-2 border-dashed ${
                    dragFotoActive ? 'border-[#00F2FF] bg-[#1E293B]/40 shadow-[0_0_15px_rgba(0,242,255,0.15)]' : 'border-[#334155] bg-[#1E293B]/10 hover:bg-[#1E293B]/30'
                  } rounded-2xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[140px]`}
                >
                  <input
                    type="file"
                    ref={fotoInputRef}
                    onChange={(e) => e.target.files?.[0] && handleFotoUpload(e.target.files[0])}
                    accept="image/*"
                    className="hidden"
                  />
                  {fotoTerbaru ? (
                    <div className="relative group/photo w-24 h-28 rounded-lg overflow-hidden border border-[#334155] shadow-sm leading-none">
                      <img src={fotoTerbaru} alt="Foto Terbaru" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/photo:opacity-100 flex items-center justify-center transition-all">
                        <p className="text-[10px] text-white font-semibold">Ganti Foto</p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <Upload className="w-8 h-8 text-[#00F2FF] mb-2" />
                      <p className="text-xs font-semibold text-[#94A3B8]">Pilih atau Seret Foto</p>
                      <p className="text-[10px] text-[#64748B] mt-1">PNG, JPG (Maks. 5MB)</p>
                    </>
                  )}
                </div>

                {fotoTerbaru && fotoOriginalSize && fotoCompressedSize && (
                  <div className="mt-2.5 p-3 bg-emerald-950/20 border border-emerald-900/40 rounded-xl text-[10px] text-emerald-400 font-mono text-left space-y-1">
                    <div className="flex justify-between font-bold text-xs select-none">
                      <span className="flex items-center gap-1">⚡ Kompresi Sukses</span>
                      <span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 rounded font-bold">
                        -{Math.round(((fotoOriginalSize - fotoCompressedSize) / fotoOriginalSize) * 100)}%
                      </span>
                    </div>
                    <div className="flex justify-between text-[#94A3B8] border-t border-[#1E293B] pt-1 mt-1">
                      <span>Ukuran Asli:</span>
                      <span className="line-through">{formatBytes(fotoOriginalSize)}</span>
                    </div>
                    <div className="flex justify-between font-semibold">
                      <span>Disimpan ke DB:</span>
                      <span className="text-white font-bold">{formatBytes(fotoCompressedSize)}</span>
                    </div>
                  </div>
                )}
              </div>

              {/* KTP Photo */}
              <div>
                <label className="block text-xs font-semibold text-[#94A3B8] mb-1.5 flex justify-between items-center">
                  <span>Foto Dokumen KTP <span className="text-rose-500">*</span></span>
                  <span className="text-[10px] text-rose-500">Mencantumkan Admin SULTENG</span>
                </label>

                <div 
                  id="file-drop-ktp"
                  onDragEnter={handleDragKTP}
                  onDragOver={handleDragKTP}
                  onDragLeave={handleDragKTP}
                  onDrop={handleDropKTP}
                  onClick={() => ktpInputRef.current?.click()}
                  className={`border-2 border-dashed ${
                    dragKTPActive ? 'border-[#00F2FF] bg-[#1E293B]/40 shadow-[0_0_15px_rgba(0,242,255,0.15)]' : 'border-[#334155] bg-[#1E293B]/10 hover:bg-[#1E293B]/30'
                  } rounded-2xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[140px]`}
                >
                  <input
                    type="file"
                    ref={ktpInputRef}
                    onChange={(e) => e.target.files?.[0] && handleKTPUpload(e.target.files[0])}
                    accept="image/*"
                    className="hidden"
                  />
                  {fotoKTP ? (
                    <div className="relative group/ktp w-40 h-24 rounded-lg overflow-hidden border border-[#334155] shadow-sm leading-none">
                      <img src={fotoKTP} alt="KTP" className="w-full h-full object-cover" />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover/ktp:opacity-100 flex items-center justify-center transition-all">
                        <p className="text-[10px] text-white font-semibold">Ganti KTP</p>
                      </div>
                    </div>
                  ) : (
                    <>
                      <FileImage className="w-8 h-8 text-[#00F2FF] mb-2" />
                      <p className="text-xs font-semibold text-[#94A3B8]">Pilih atau Seret Gambar KTP</p>
                      <p className="text-[10px] text-[#64748B] mt-1">Sulteng ID (Maks. 5MB)</p>
                    </>
                  )}
                </div>

                {fotoKTP && ktpOriginalSize && ktpCompressedSize && (
                  <div className="mt-2.5 p-3 bg-emerald-950/20 border border-emerald-900/40 rounded-xl text-[10px] text-emerald-400 font-mono text-left space-y-1">
                    <div className="flex justify-between font-bold text-xs select-none">
                      <span className="flex items-center gap-1">⚡ Kompresi Sukses</span>
                      <span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 rounded font-bold">
                        -{Math.round(((ktpOriginalSize - ktpCompressedSize) / ktpOriginalSize) * 100)}%
                      </span>
                    </div>
                    <div className="flex justify-between text-[#94A3B8] border-t border-[#1E293B] pt-1 mt-1">
                      <span>Ukuran Asli:</span>
                      <span className="line-through">{formatBytes(ktpOriginalSize)}</span>
                    </div>
                    <div className="flex justify-between font-semibold">
                      <span>Disimpan ke DB:</span>
                      <span className="text-white font-bold">{formatBytes(ktpCompressedSize)}</span>
                    </div>
                  </div>
                )}
              </div>

            </div>
          </div>

          {/* Action Trigger */}
          <button
            id="btn-register-athlete"
            type="submit"
            disabled={isSubmitting}
            className="w-full flex items-center justify-center gap-2 py-3 bg-[#00F2FF] hover:bg-[#00F2FF]/85 text-black rounded-xl text-xs font-bold font-display shadow-lg shadow-[#00F2FF]/20 hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                Mendaftarkan Atlet ke Server...
              </>
            ) : (
              'Kirim Formulir Pendaftaran'
            )}
          </button>
        </form>
      </div>

      {/* Live Preview Id Card Side Layout (5-columns widget layout) */}
      <div className="lg:col-span-5 flex flex-col gap-6">
        
        {/* Card Header Widget */}
        <div className="bg-gradient-to-br from-[#0F172A] to-[#05070A] border border-[#1E293B] rounded-3xl p-6 text-white shadow-2xl flex flex-col justify-between relative overflow-hidden min-h-[380px]">
          {/* Subtle Background Art */}
          <div className="absolute right-0 bottom-0 opacity-5 pointer-events-none transform translate-y-10 translate-x-12">
            <svg className="w-72 h-72 text-white" viewBox="0 0 100 100" fill="currentColor">
              <polygon points="50,15 90,85 10,85" />
            </svg>
          </div>

          <div className="flex justify-between items-start">
            <div>
              <span className="text-[9px] font-bold tracking-widest text-[#00F2FF] uppercase">
                ID ATLET PELEPASAN RESMI
              </span>
              <h4 className="text-base font-display font-bold font-semibold tracking-tight mt-1">
                KONTINGEN SULTENG 2026
              </h4>
            </div>
            <div className="px-2 py-1 bg-[#1A1F26] text-white font-mono text-[8.5px] rounded border border-[#334155]">
              MOROWALI X
            </div>
          </div>

          {/* Profile block */}
          <div className="flex gap-4 items-center my-6 relative z-10">
            {fotoTerbaru ? (
              <img 
                src={fotoTerbaru} 
                alt="Profile Preview" 
                className="w-20 h-24 object-cover rounded-xl border-2 border-white/20 shadow-md transform -rotate-1" 
              />
            ) : (
              <div className="w-20 h-24 bg-[#1A1F26] border border-[#334155] rounded-xl flex flex-col items-center justify-center text-[#64748B] text-[9.5px]">
                <User className="w-6 h-6 mb-1 text-[#64748B]" />
                No Photo
              </div>
            )}

            <div className="flex-1 min-w-0">
              <h5 className="font-display font-bold text-sm text-white truncate leading-tight">
                {namaLengkap || 'Nama Lengkap Atlet'}
              </h5>
              <p className="text-[10px] text-[#94A3B8] font-mono mt-1 leading-none truncate">
                NIK: {nik || '720xxxxxxxxxxxxx'}
              </p>
              
              <div className="flex flex-col gap-1.5 mt-3 select-none">
                <span className="inline-flex self-start px-2 py-0.5 bg-[#00F2FF]/10 text-[#00F2FF] text-[9px] rounded-full font-semibold border border-[#00F2FF]/20 shadow-[0_0_10px_rgba(0,242,255,0.15)]">
                  {nomorPertandingan ? `${nomorPertandingan} Option` : 'Kategori Dayung'}
                </span>
                <span className="text-[10px] text-[#94A3B8] italic truncate">
                  {subKategori || 'Pilih nomor detail'}
                </span>
              </div>
            </div>
          </div>

          <div className="border-t border-[#1E293B] pt-4 flex justify-between items-end">
            <div>
              <p className="text-[8.5px] text-[#64748B] leading-none">ASAL DAERAH</p>
              <p className="text-xs font-semibold text-white mt-1">
                {asalKabupaten || 'Kecamatan / Kab'}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[8.5px] text-[#64748B] leading-none">TEMPAT & TGL LAHIR</p>
              <p className="text-[10.5px] font-mono text-[#E2E8F0] mt-1 truncate max-w-[150px]">
                {tempatLahir || 'Morowali'}, {tanggalLahir || '1998-05-14'}
              </p>
            </div>
          </div>
        </div>



      </div>
    </div>
  );
}
