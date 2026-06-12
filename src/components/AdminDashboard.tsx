import React, { useState, useMemo } from 'react';
import { 
  Search, 
  MapPin, 
  Award, 
  Check, 
  X, 
  FileSpreadsheet, 
  FileText, 
  Trash2, 
  RefreshCw, 
  ChevronDown, 
  Filter, 
  CheckCircle, 
  XCircle, 
  Clock,
  Printer
} from 'lucide-react';
import { db, handleFirestoreError } from '../firebase';
import { doc, updateDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { Athlete, StatusVerifikasi, NomorPertandingan, SULTENG_KABUPATEN, OperationType } from '../types';
import { exportToCSV } from '../utils';

interface AdminDashboardProps {
  athletes: Athlete[];
  loading: boolean;
  isAdmin: boolean;
  currentUserId: string;
  onRefresh: () => void;
  onPrintSingle: (athlete: Athlete) => void;
  onPrintList: (filteredAthletes: Athlete[]) => void;
}

export default function AdminDashboard({
  athletes,
  loading,
  isAdmin,
  currentUserId,
  onRefresh,
  onPrintSingle,
  onPrintList
}: AdminDashboardProps) {
  // Filters & Search
  const [searchTerm, setSearchTerm] = useState('');
  const [filterKabupaten, setFilterKabupaten] = useState<string>('Semua');
  const [filterCabor, setFilterCabor] = useState<string>('Semua');
  const [filterStatus, setFilterStatus] = useState<string>('Semua');

  // Admin Verification state
  const [activeVerifyId, setActiveVerifyId] = useState<string | null>(null);
  const [adminNoteInput, setAdminNoteInput] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Filter Logic
  const filteredAthletes = useMemo(() => {
    return athletes.filter(athlete => {
      // If not admin, regular users can ONLY see their own athletes!
      const isOwner = athlete.registeredBy === currentUserId;
      if (!isAdmin && !isOwner) return false;

      const matchesSearch = 
        athlete.namaLengkap.toLowerCase().includes(searchTerm.toLowerCase()) ||
        athlete.nik.includes(searchTerm);

      const matchesKabupaten = filterKabupaten === 'Semua' || athlete.asalKabupaten === filterKabupaten;
      const matchesCabor = filterCabor === 'Semua' || athlete.nomorPertandingan === filterCabor;
      const matchesStatus = filterStatus === 'Semua' || athlete.statusVerifikasi === filterStatus;

      return matchesSearch && matchesKabupaten && matchesCabor && matchesStatus;
    });
  }, [athletes, searchTerm, filterKabupaten, filterCabor, filterStatus, isAdmin, currentUserId]);

  // Statistics Computations
  const stats = useMemo(() => {
    const total = filteredAthletes.length;
    const pending = filteredAthletes.filter(a => a.statusVerifikasi === 'Pending').length;
    const approved = filteredAthletes.filter(a => a.statusVerifikasi === 'Disetujui').length;
    const rejected = filteredAthletes.filter(a => a.statusVerifikasi === 'Ditolak').length;

    // Athlete breakdowns per category
    const kayakCount = filteredAthletes.filter(a => a.nomorPertandingan === 'Kayak').length;
    const canoeCount = filteredAthletes.filter(a => a.nomorPertandingan === 'Canoe').length;
    const rowingCount = filteredAthletes.filter(a => a.nomorPertandingan === 'Rowing').length;
    const tbrCount = filteredAthletes.filter(a => a.nomorPertandingan === 'Traditional Boat Race').length;

    return { total, pending, approved, rejected, kayakCount, canoeCount, rowingCount, tbrCount };
  }, [filteredAthletes]);

  // Handle Admin Status update action
  const handleVerify = async (athleteId: string, status: StatusVerifikasi) => {
    setIsUpdatingStatus(true);
    try {
      const athleteRef = doc(db, 'athletes', athleteId);
      await updateDoc(athleteRef, {
        statusVerifikasi: status,
        catatanAdmin: adminNoteInput.trim(),
        updatedAt: serverTimestamp()
      });

      // Synchronize public tracker status
      try {
        const publicRef = doc(db, 'public_athletes', athleteId);
        await updateDoc(publicRef, {
          statusVerifikasi: status,
          updatedAt: serverTimestamp()
        });
      } catch (pubErr) {
        console.warn('Gagal menyinkronkan status verifikasi publik:', pubErr);
      }

      setActiveVerifyId(null);
      setAdminNoteInput('');
      onRefresh();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.UPDATE, `athletes/${athleteId}`);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  // Handle athlete deletion
  const handleDelete = async (athleteId: string) => {
    if (!window.confirm('Apakah Anda yakin ingin menghapus data atlet ini? Tindakan ini permanen.')) {
      return;
    }
    try {
      const athleteRef = doc(db, 'athletes', athleteId);
      await deleteDoc(athleteRef);

      // Synchronize public tracker deletion
      try {
        const publicRef = doc(db, 'public_athletes', athleteId);
        await deleteDoc(publicRef);
      } catch (pubErr) {
        console.warn('Gagal menghapus pelacakan publik:', pubErr);
      }

      onRefresh();
    } catch (err: any) {
      handleFirestoreError(err, OperationType.DELETE, `athletes/${athleteId}`);
    }
  };

  return (
    <div id="athletes-dashboard" className="space-y-6 mt-6">
      
      {/* 1. Bento Box Quick Stats Overview */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        
        {/* Total athletes */}
        <div className="bg-[#0F172A]/40 backdrop-blur-md p-4 rounded-2xl border border-[#1E293B] shadow-2xl">
          <p className="text-[10px] font-bold text-[#64748B] tracking-wider font-display uppercase">
            Total Atlet Terdaftar
          </p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-bold text-white font-display">
              {stats.total}
            </span>
            <span className="text-[10px] text-[#94A3B8] font-sans">atlet</span>
          </div>
          <div className="flex gap-2 items-center text-[10px] text-[#64748B] mt-2 font-mono">
            <span>K:{stats.kayakCount}</span> •
            <span>C:{stats.canoeCount}</span> •
            <span>R:{stats.rowingCount}</span> •
            <span>TBR:{stats.tbrCount}</span>
          </div>
        </div>

        {/* Setujui */}
        <div className="bg-emerald-950/20 p-4 rounded-2xl border border-emerald-900/30 shadow-2xl">
          <p className="text-[10px] font-bold text-emerald-400 tracking-wider font-display uppercase flex items-center gap-1">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
            Disetujui
          </p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-bold text-emerald-400 font-display">
              {stats.approved}
            </span>
            <span className="text-[10px] text-emerald-400/80 font-medium">lolos berkas</span>
          </div>
          <p className="text-[9px] text-emerald-500/60 mt-2">
            {stats.total > 0 ? `${Math.round((stats.approved / stats.total) * 100)}% dari kuota` : 'Belum ada data'}
          </p>
        </div>

        {/* Pending */}
        <div className="bg-amber-955/20 p-4 rounded-2xl border border-amber-900/30 shadow-2xl">
          <p className="text-[10px] font-bold text-amber-400 tracking-wider font-display uppercase flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            Menunggu Verifikasi
          </p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-bold text-amber-400 font-display">
              {stats.pending}
            </span>
            <span className="text-[10px] text-amber-400/80 font-medium">perlu dicek</span>
          </div>
          <p className="text-[9px] text-amber-500/60 mt-2">
            Segera selesaikan sebelum tanggal tanding
          </p>
        </div>

        {/* Ditolak */}
        <div className="bg-rose-955/20 p-4 rounded-2xl border border-rose-900/30 shadow-2xl">
          <p className="text-[10px] font-bold text-rose-400 tracking-wider font-display uppercase flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5 text-rose-400" />
            Ditolak
          </p>
          <div className="flex items-baseline gap-2 mt-1">
            <span className="text-2xl font-bold text-rose-400 font-display">
              {stats.rejected}
            </span>
            <span className="text-[10px] text-rose-400/80 font-medium">berkas ditolak</span>
          </div>
          <p className="text-[9px] text-rose-500/60 mt-2">
            Butuh perbaikan berkas manajer
          </p>
        </div>

      </div>

      {/* 2. Filters & Searches UI */}
      <div className="bg-[#0F172A]/40 backdrop-blur-md p-5 rounded-2xl border border-[#1E293B] shadow-2xl flex flex-col md:flex-row flex-wrap gap-4 items-center justify-between">
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          
          {/* Search Bar */}
          <div className="relative w-full md:w-[220px]">
            <Search className="absolute left-3 top-3 w-4 h-4 text-[#64748B]" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari Nama Atlet/NIK..."
              className="w-full text-xs text-white pl-9 pr-3.5 py-2.5 bg-[#1A1F26] border border-[#334155] rounded-xl focus:border-[#00F2FF] outline-none transition-all placeholder:text-[#64748B]"
            />
          </div>

          {/* Kabupaten filter */}
          <div className="relative">
            <select
              value={filterKabupaten}
              onChange={(e) => setFilterKabupaten(e.target.value)}
              className="text-xs text-white pl-3.5 pr-8 py-2.5 bg-[#1A1F26] border border-[#334155] rounded-xl outline-none appearance-none hover:bg-[#334155] transition-all cursor-pointer"
            >
              <option value="Semua" className="bg-[#1A1F26]">Asal Kabupaten (Semua)</option>
              {SULTENG_KABUPATEN.map((k, idx) => (
                <option key={idx} value={k} className="bg-[#1A1F26]">{k}</option>
              ))}
            </select>
            <ChevronDown className="absolute right-2.5 top-3.5 w-3.5 h-3.5 text-[#64748B] pointer-events-none" />
          </div>

          {/* Cabor filter */}
          <div className="relative">
            <select
              value={filterCabor}
              onChange={(e) => setFilterCabor(e.target.value)}
              className="text-xs text-white pl-3.5 pr-8 py-2.5 bg-[#1A1F26] border border-[#334155] rounded-xl outline-none appearance-none hover:bg-[#334155] transition-all cursor-pointer"
            >
              <option value="Semua" className="bg-[#1A1F26]">Cabang Dayung (Semua)</option>
              <option value="Kayak" className="bg-[#1A1F26]">Kayak</option>
              <option value="Canoe" className="bg-[#1A1F26]">Canoe</option>
              <option value="Rowing" className="bg-[#1A1F26]">Rowing</option>
              <option value="Traditional Boat Race" className="bg-[#1A1F26]">Traditional Boat Race</option>
            </select>
            <ChevronDown className="absolute right-2.5 top-3.5 w-3.5 h-3.5 text-[#64748B] pointer-events-none" />
          </div>

          {/* Verification filter */}
          <div className="relative">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="text-xs text-white pl-3.5 pr-8 py-2.5 bg-[#1A1F26] border border-[#334155] rounded-xl outline-none appearance-none hover:bg-[#334155] transition-all cursor-pointer"
            >
              <option value="Semua" className="bg-[#1A1F26]">Status Verifikasi (Semua)</option>
              <option value="Pending" className="bg-[#1A1F26]">Pending</option>
              <option value="Disetujui" className="bg-[#1A1F26]">Disetujui</option>
              <option value="Ditolak" className="bg-[#1A1F26]">Ditolak</option>
            </select>
            <ChevronDown className="absolute right-2.5 top-3.5 w-3.5 h-3.5 text-[#64748B] pointer-events-none" />
          </div>

        </div>

        {/* Prints and Exports */}
        <div className="flex items-center gap-2.5 w-full md:w-auto justify-end border-t border-[#1E293B] md:border-none pt-3 md:pt-0">
          <button
            id="btn-export-csv"
            onClick={() => exportToCSV(filteredAthletes)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-emerald-400 bg-emerald-950/20 hover:bg-emerald-950/40 rounded-xl transition-all border border-emerald-900/40 cursor-pointer"
            title="Download CSV for Excel"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Ekspor CSV</span>
          </button>

          <button
            id="btn-print-list"
            onClick={() => onPrintList(filteredAthletes)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-bold text-[#00F2FF] bg-[#00F2FF]/10 hover:bg-[#00F2FF]/20 rounded-xl transition-all border border-[#00F2FF]/20 cursor-pointer shadow-[0_0_15px_rgba(0,242,255,0.1)]"
            title="Print formal administrative report"
          >
            <Printer className="w-4 h-4" />
            <span>Cetak PDF Laporan</span>
          </button>

          <button
            id="btn-refresh-dashboard"
            onClick={onRefresh}
            className="p-2.5 hover:bg-[#1A1F26] border border-[#334155] rounded-xl text-[#94A3B8] hover:text-white transition-all cursor-pointer"
            title="Refresh database"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3. Main Athletes Registry Table List */}
      <div className="bg-[#0F172A]/40 backdrop-blur-md rounded-2xl border border-[#1E293B] shadow-2xl overflow-hidden">
        {loading ? (
          <div className="p-12 text-center flex flex-col items-center justify-center gap-2">
            <RefreshCw className="w-6 h-6 text-[#00F2FF] animate-spin" />
            <p className="text-xs text-[#94A3B8] font-sans">Menghubungkan ke data Firebase...</p>
          </div>
        ) : filteredAthletes.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center text-[#64748B]">
            <Filter className="w-8 h-8 text-[#1E293B] mb-2" />
            <p className="text-sm font-semibold text-white">Tidak ada atlet yang terdeteksi</p>
            <p className="text-xs text-[#64748B] max-w-sm mt-1">
              {isAdmin 
                ? 'Belum ada pendaftaran kontingen atau filters Anda terlalu ketat.' 
                : 'Anda belum mendaftarkan atlet untuk kontingen Kabupaten Anda hari ini.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#1A1F26]/60 text-[#94A3B8] text-[10px] font-bold tracking-wider uppercase border-b border-[#1E293B] select-none">
                  <th className="py-4 pl-6 pr-3">No</th>
                  <th className="py-4 px-3">Atlet</th>
                  <th className="py-4 px-3">Kategori</th>
                  <th className="py-4 px-3">Kontingen</th>
                  <th className="py-4 px-3">Identitas & Dokumen</th>
                  <th className="py-4 px-3 text-center">Status</th>
                  <th className="py-4 pl-3 pr-6 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E293B]/60 text-xs">
                {filteredAthletes.map((athlete, index) => {
                  const hasNote = athlete.catatanAdmin.trim().length > 0;
                  return (
                    <tr key={athlete.id} className="hover:bg-[#1A1F26]/30 transition-colors">
                      {/* Index */}
                      <td className="py-4 pl-6 pr-3 text-[#64748B] font-mono font-medium">{index + 1}</td>

                      {/* Photo & Name */}
                      <td className="py-4 px-3">
                        <div className="flex gap-3 items-center">
                          {athlete.fotoTerbaru ? (
                            <img 
                              src={athlete.fotoTerbaru} 
                              alt={athlete.namaLengkap} 
                              className="w-10 h-12 object-cover rounded shadow-sm border border-[#334155]" 
                            />
                          ) : (
                            <div className="w-10 h-12 bg-[#1A1F26] border border-[#334155] rounded flex items-center justify-center text-[#64748B] font-display text-[9px]">No Img</div>
                          )}
                          <div>
                            <p className="font-display font-medium text-white leading-tight">
                              {athlete.namaLengkap}
                            </p>
                            <p className="text-[10px] text-[#64748B] font-mono mt-1">
                              {athlete.jenisKelamin} • {athlete.tempatLahir}, {athlete.tanggalLahir}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-4 px-3">
                        <span className="px-2 py-0.5 bg-[#00F2FF]/10 text-[#00F2FF] text-[10px] rounded font-semibold border border-[#00F2FF]/20 font-display shadow-[0_0_10px_rgba(0,242,255,0.12)]">
                          {athlete.nomorPertandingan}
                        </span>
                      </td>

                      {/* origin Kabupaten */}
                      <td className="py-4 px-3">
                        <div className="flex items-center gap-1 text-[#94A3B8]">
                          <MapPin className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                          <span className="font-medium truncate max-w-[120px]">{athlete.asalKabupaten}</span>
                        </div>
                      </td>

                      {/* Documents / NIK */}
                      <td className="py-4 px-3">
                        <div>
                          <p className="font-mono text-[10.5px] text-[#E2E8F0] mt-1">NIK: {athlete.nik}</p>
                          <div className="flex gap-2.5 mt-1 text-[9.5px]">
                            {athlete.fotoKTP && (
                              <button 
                                onClick={() => {
                                  // Open a popup raw image view
                                  const win = window.open();
                                  if (win) {
                                    win.document.write(`<div style="display:flex;align-items:center;justify-content:center;height:100vh;background:#05070a;"><div style="text-align:center;"><p style="color:#00F2FF;font-family:sans-serif;font-size:14px;margin-bottom:12px;">DOKUMEN KTP - KONTINGEN SULTENG 2026</p><img src="${athlete.fotoKTP}" style="max-width:90%;max-height:80vh;border-radius:12px;border:1px solid #1e293b;box-shadow:0 10px 30px rgba(0,242,255,0.25);" /></div></div>`);
                                  }
                                }}
                                className="text-[#00F2FF] hover:underline leading-none font-medium shrink-0 cursor-pointer"
                              >
                                Lihat Berkas KTP
                              </button>
                            )}
                            <span className="text-[#1E293B]">|</span>
                            <span className="text-[#64748B] truncate max-w-[100px]">By: {athlete.registeredByEmail}</span>
                          </div>
                        </div>
                      </td>

                      {/* Verification Badge & Note */}
                      <td className="py-4 px-3">
                        <div className="flex flex-col items-center gap-1">
                          {athlete.statusVerifikasi === 'Disetujui' && (
                            <span className="px-2.5 py-1 bg-emerald-950/20 text-emerald-405 border border-emerald-900/40 rounded-full font-bold text-[9.5px] inline-flex items-center gap-1 select-none">
                              <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400">Disetujui</span>
                            </span>
                          )}
                          {athlete.statusVerifikasi === 'Ditolak' && (
                            <span className="px-2.5 py-1 bg-rose-955/20 text-rose-405 border border-rose-900/40 rounded-full font-bold text-[9.5px] inline-flex items-center gap-1 select-none" title={athlete.catatanAdmin}>
                              <XCircle className="w-3.5 h-3.5 text-rose-400" />
                              <span className="text-rose-400">Ditolak</span>
                            </span>
                          )}
                          {athlete.statusVerifikasi === 'Pending' && (
                            <span className="px-2.5 py-1 bg-amber-955/20 text-amber-405 border border-amber-900/30 rounded-full font-bold text-[9.5px] inline-flex items-center gap-1 select-none">
                              <Clock className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                              <span className="text-amber-400">Pending</span>
                            </span>
                          )}

                          {hasNote && (
                            <p className="text-[9px] text-[#64748B] italic text-center max-w-[150px] truncate" title={athlete.catatanAdmin}>
                              "{athlete.catatanAdmin}"
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Admin Controls */}
                      <td className="py-4 pl-3 pr-6 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {isAdmin ? (
                            <>
                              {activeVerifyId === athlete.id ? (
                                <div className="flex flex-col gap-1 text-left bg-[#1A1F26] border border-[#334155] rounded-xl p-2.5 min-w-[200px] absolute right-8 z-20 shadow-[0_4px_25px_rgba(0,0,0,0.5)] mt-1 bounce">
                                  <span className="text-[10px] font-bold text-[#94A3B8] uppercase">Input Catatan Verifikasi</span>
                                  <input
                                    type="text"
                                    value={adminNoteInput}
                                    onChange={(e) => setAdminNoteInput(e.target.value)}
                                    placeholder="Contoh: Berkas KTP Valid..."
                                    className="text-[9.5px] w-full p-2 bg-[#05070A] border border-[#334155] text-white rounded outline-none placeholder-[#64748B] focus:border-[#00F2FF]"
                                  />
                                  <div className="flex justify-end gap-1.5 mt-2">
                                    <button
                                      disabled={isUpdatingStatus}
                                      onClick={() => handleVerify(athlete.id, 'Disetujui')}
                                      className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[9px] font-semibold rounded transition-all flex items-center gap-0.5 cursor-pointer"
                                    >
                                      <Check className="w-3 h-3" /> Setujui
                                    </button>
                                    <button
                                      disabled={isUpdatingStatus}
                                      onClick={() => handleVerify(athlete.id, 'Ditolak')}
                                      className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white text-[9px] font-semibold rounded transition-all flex items-center gap-0.5 cursor-pointer"
                                    >
                                      <X className="w-3 h-3" /> Tolak
                                    </button>
                                    <button
                                      onClick={() => {
                                        setActiveVerifyId(null);
                                        setAdminNoteInput('');
                                      }}
                                      className="px-1.5 py-1 text-[#94A3B8] hover:text-white text-[9px] hover:bg-[#2A313C] rounded transition-all cursor-pointer"
                                    >
                                      Batal
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <button
                                  onClick={() => {
                                    setActiveVerifyId(athlete.id);
                                    setAdminNoteInput(athlete.catatanAdmin);
                                  }}
                                  className="text-[11px] font-bold font-display text-[#00F2FF] bg-[#00F2FF]/10 border border-[#00F2FF]/20 hover:bg-[#00F2FF]/25 px-3 py-1.5 rounded-lg transition-all cursor-pointer shadow-[0_0_12px_-4px_rgba(0,242,255,0.2)]"
                                >
                                  Verifikasi Berkas
                                </button>
                              )}
                            </>
                          ) : null}

                          {/* Print athlete pass and DELETE */}
                          <button
                            onClick={() => onPrintSingle(athlete)}
                            className="p-1.5 text-[#94A3B8] hover:text-[#00F2FF] hover:bg-[#00F2FF]/10 border border-[#334155] rounded-lg transition-all cursor-pointer"
                            title="Print Athlete Tanding Card"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>

                          {/* Delete capability if admin or still pending */}
                          {(isAdmin || athlete.statusVerifikasi === 'Pending' || athlete.statusVerifikasi === 'Ditolak') && (
                            <button
                              onClick={() => handleDelete(athlete.id)}
                              className="p-1.5 text-[#64748B] hover:text-rose-400 hover:bg-rose-950/20 border border-[#334155] rounded-lg transition-all cursor-pointer"
                              title="Delete athlete registration"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
