import React, { useMemo } from 'react';
import { Athlete } from '../types';
import { Printer, X } from 'lucide-react';

interface PrintPreviewProps {
  printItem: Athlete | null;
  printList: Athlete[] | null;
  onClose: () => void;
}

export default function PrintPreview({ printItem, printList, onClose }: PrintPreviewProps) {
  const currentDate = useMemo(() => {
    return new Date().toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
  }, []);

  const handleTriggerPrint = () => {
    window.print();
  };

  if (!printItem && !printList) return null;

  return (
    <div id="print-overlay" className="fixed inset-0 bg-[#090D16]/80 backdrop-blur-md z-50 overflow-y-auto no-print p-4 flex flex-col items-center">
      
      {/* Printable Control bar */}
      <div className="w-full max-w-4xl bg-[#111827]/90 backdrop-blur-md rounded-2xl shadow-2xl border border-[#1E293B] p-4 mb-6 flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h3 className="font-display font-bold text-white text-sm md:text-base leading-none">
            Print Reviewer & Pratinjau Dokumen PopProv X
          </h3>
          <p className="text-xs text-[#94A3B8] mt-1.5 md:mt-1">
            Gunakan tombol cetak di samping untuk mengirim ke mesin cetak atau menyimpannya sebagai berkas PDF resmi.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto justify-end">
          <button
            id="print-action-trigger"
            onClick={handleTriggerPrint}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-[#00F2FF] hover:bg-[#00F2FF]/85 text-[#05070A] rounded-xl text-xs font-bold font-display shadow-[0_0_15px_rgba(0,242,255,0.25)] hover:shadow-[0_0_20px_rgba(0,242,255,0.4)] transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            Cetak Dokumen / Simpan PDF
          </button>
          
          <button
            id="print-close-trigger"
            onClick={onClose}
            className="p-2.5 hover:bg-[#1F2937] border border-[#334155] rounded-xl text-[#94A3B8] hover:text-white transition-all cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>

      {/* Actual paper simulation page container */}
      <div className="w-full max-w-4xl bg-white p-10 md:p-14 shadow-2xl rounded-2xl min-h-[700px] text-black font-sans print:shadow-none print:p-0" id="print-paper-content">
        
        {/* CASE 1: Single Athlete Pass ID Card */}
        {printItem && (
          <div className="space-y-8">
            {/* Kop Kelayakan Resmi */}
            <div className="border-b-4 border-double border-slate-800 pb-4 text-center">
              <h2 className="text-sm font-bold tracking-widest text-slate-600 uppercase ml-1 block leading-none">
                PANITIA REKLUTMEN & VERIFIKASI CABANG OLAHRAGA DAYUNG
              </h2>
              <h1 className="text-xl font-display font-extrabold text-slate-900 tracking-tight uppercase mt-1">
                PEKAN OLAHRAGA PROVINSI X SULAWESI TENGAH TAHUN 2026
              </h1>
              <p className="text-[11px] font-mono text-slate-500 mt-1 uppercase">
                Sekretariat Utama: Kompleks Gedung Olahraga Morowali Barat, Kabupaten Morowali
              </p>
            </div>

            {/* Certificate Header Title */}
            <div className="text-center space-y-1">
              <h3 className="text-lg font-bold underline uppercase tracking-tight">
                SURAT KETERANGAN VERIFIKASI LAYAK TANDING
              </h3>
              <p className="text-[11px] font-mono text-slate-500 text-center">
                Nomor Register: POPPROV-2026/SULTENG/DAYUNG/{printItem.id.toUpperCase().split('-')[2]}
              </p>
            </div>

            <p className="text-xs leading-relaxed text-slate-700">
              Menimbang kelengkapan administrasi, kelayakan berkas kependudukan, serta kecocokan data kependudukan dinas sosial kependudukan Sulawesi Tengah, Panitia Pekan Olahraga Provinsi X di Morowali menyatakan bahwa atlet berikut di bawah ini:
            </p>

            {/* Layout Detail Table Grid */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start py-4">
              {/* Athlete Photo - Official Frame left */}
              <div className="md:col-span-4 flex flex-col items-center">
                {printItem.fotoTerbaru ? (
                  <div className="w-40 h-52 overflow-hidden border-4 border-slate-850 rounded-xl shadow-md bg-white">
                    <img src={printItem.fotoTerbaru} alt={printItem.namaLengkap} className="w-full h-full object-cover" />
                  </div>
                ) : (
                  <div className="w-40 h-52 border-2 border-dashed border-slate-300 rounded-xl flex items-center justify-center text-slate-400 text-xs">No Photo</div>
                )}
                <span className="text-[9.5px] font-bold font-mono tracking-widest text-slate-400 mt-2.5">FOTO PROFILE RESMI</span>
              </div>

              {/* Data Table Right */}
              <div className="md:col-span-8 space-y-4">
                <table className="w-full text-xs text-left">
                  <tbody>
                    <tr className="border-b border-slate-100">
                      <td className="py-2.5 font-semibold text-slate-500 w-36">NAMA LENGKAP</td>
                      <td className="py-2.5 font-bold text-slate-900">: {printItem.namaLengkap.toUpperCase()}</td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="py-2.5 font-semibold text-slate-500">NOMOR INDUK (NIK)</td>
                      <td className="py-2.5 font-mono font-bold text-indigo-900">: {printItem.nik}</td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="py-2.5 font-semibold text-slate-500">JENIS KELAMIN</td>
                      <td className="py-2.5 text-slate-800">: {printItem.jenisKelamin}</td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="py-2.5 font-semibold text-slate-500">TEMPAT/TGL LAHIR</td>
                      <td className="py-2.5 text-slate-800">: {printItem.tempatLahir}, {printItem.tanggalLahir}</td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="py-2.5 font-semibold text-slate-500">CABANG OLAHRAGA</td>
                      <td className="py-2.5 text-slate-800 font-semibold">: DAYUNG ({printItem.nomorPertandingan.toUpperCase()})</td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="py-2.5 font-semibold text-slate-500">ASAL KONTINGEN</td>
                      <td className="py-2.5 font-bold text-indigo-700">: {printItem.asalKabupaten.toUpperCase()}</td>
                    </tr>
                    <tr className="border-b border-slate-100">
                      <td className="py-2.5 font-semibold text-slate-500">STATUS SELEKSI</td>
                      <td className="py-2.5">: 
                        <span className={`ml-1 px-3 py-1 text-[10px] font-bold rounded-full ${
                          printItem.statusVerifikasi === 'Disetujui' 
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' 
                            : 'bg-rose-50 text-rose-800 border border-rose-100'
                        }`}>
                          {printItem.statusVerifikasi.toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-slate-700">
              Dinyatakan sah memegang hak bertanding secara sah, tertib administrasi, jujur, serta menjunjung tinggi sportivitas olahragawan dayung Sulawesi Tengah. Surat keterangan ini dapat dipergunakan untuk pencetakan ID Card tanding resmi di Morowali.
            </p>

            {/* Signature official lines (Presisi Administrasi) */}
            <div className="pt-8 flex justify-between gap-8 items-start text-xs select-none">
              <div>
                <p className="text-slate-400">Verifikator Kependudukan,</p>
                <div className="h-16 flex items-end">
                  <div className="border-b border-slate-700 w-44"></div>
                </div>
                <p className="font-bold text-slate-800 mt-1">DINAS CAPIL SULTENG</p>
                <p className="text-[10px] text-slate-400">NIP. 19820516 200501 1002</p>
              </div>

              <div className="text-right">
                <p className="text-slate-700">Morowali, {currentDate}</p>
                <p className="font-semibold text-slate-700">Ketua Panitia Pelaksana POPPROV X,</p>
                
                {/* Simulated official stamp / barcode layout */}
                <div className="h-16 flex items-center justify-end relative">
                  <div className="border border-indigo-400/30 p-1 rounded font-mono text-[8px] text-indigo-400 rotate-6 shrink-0 z-10 mr-4">
                    APPROVED POPPROV X
                    <br />SULTENG 2026
                  </div>
                  <div className="border-b border-slate-700 w-44 absolute bottom-0"></div>
                </div>
                <p className="font-bold text-slate-800 mt-1">PANITIA DAYUNG MOROWALI</p>
                <p className="text-[10px] text-slate-400">REG: 72-MOR-2026</p>
              </div>
            </div>
          </div>
        )}

        {/* CASE 2: Full Registrants Master PDF list */}
        {printList && (
          <div className="space-y-8">
            {/* Header */}
            <div className="border-b-4 border-double border-slate-800 pb-4 text-center">
              <h2 className="text-sm font-bold tracking-widest text-slate-600 uppercase block leading-none">
                PANITIA PELAKSANA PEKAN OLAHRAGA PROVINSI X SULAWESI TENGAH
              </h2>
              <h1 className="text-lg font-display font-extrabold text-slate-900 tracking-tight uppercase mt-1">
                DAFTAR NOMINATIF RESMI ATLET CABANG OLAHRAGA DAYUNG
              </h1>
              <p className="text-xs text-slate-500 mt-1 font-mono uppercase">
                TAHUN ANGGARAN 2026 • KABUPATEN MOROWALI (TUAN RUMAH)
              </p>
            </div>

            <div className="flex md:flex-row justify-between text-xs font-sans text-slate-600">
              <p>Filter Laporan: <b>Aktif Terpilih ({printList.length} Atlet)</b></p>
              <p>Tanggal Cetak Dokumen: <b>{currentDate}</b></p>
            </div>

            {/* List Table */}
            <table className="w-full text-xs text-left border-collapse border border-slate-300">
              <thead className="bg-slate-100 select-none">
                <tr>
                  <th className="border border-slate-300 p-2 text-center w-10">No</th>
                  <th className="border border-slate-300 p-2">Nama Lengkap</th>
                  <th className="border border-slate-300 p-2">NIK</th>
                  <th className="border border-slate-300 p-2">L/P</th>
                  <th className="border border-slate-300 p-2">Nomor Tanding</th>
                  <th className="border border-slate-300 p-2">Asal Kontingen</th>
                  <th className="border border-slate-300 p-2 text-center">Verifikasi</th>
                </tr>
              </thead>
              <tbody>
                {printList.map((athlete, index) => (
                  <tr key={athlete.id} className="hover:bg-slate-50 font-sans">
                    <td className="border border-slate-300 p-2 text-center font-mono">{index + 1}</td>
                    <td className="border border-slate-300 p-2 font-bold">{athlete.namaLengkap.toUpperCase()}</td>
                    <td className="border border-slate-300 p-2 font-mono text-slate-700">{athlete.nik}</td>
                    <td className="border border-slate-300 p-2 text-center">{athlete.jenisKelamin === 'Laki-laki' ? 'L' : 'P'}</td>
                    <td className="border border-slate-300 p-2">{athlete.nomorPertandingan}</td>
                    <td className="border border-slate-300 p-2 font-semibold text-slate-800">{athlete.asalKabupaten}</td>
                    <td className="border border-slate-300 p-2 text-center">
                      <span className="font-semibold text-[10px]">
                        {athlete.statusVerifikasi.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Signature official lines (Presisi Administrasi) */}
            <div className="pt-10 flex justify-between gap-8 items-start text-xs select-none">
              <div>
                <p className="text-slate-400">Mengetahui Kontingen,</p>
                <div className="h-16 flex items-end">
                  <div className="border-b border-slate-700 w-44"></div>
                </div>
                <p className="font-bold text-slate-800 mt-1">OFFICIAL MANAGER KONTINGEN</p>
                <p className="text-[10px] text-slate-400">POPROV X SULTENG 2026</p>
              </div>

              <div className="text-right">
                <p className="font-semibold text-slate-700">Panitia Bidang Keabsahan Atlet,</p>
                <div className="h-16 flex items-end justify-end">
                  <div className="border-b border-slate-700 w-44"></div>
                </div>
                <p className="font-bold text-slate-800 mt-1">KONI SULAWESI TENGAH</p>
                <p className="text-[10px] text-slate-400">Sertifikasi & Keabsahan</p>
              </div>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
