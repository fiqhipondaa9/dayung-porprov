import React, { useState, useEffect } from 'react';
import { 
  onAuthStateChanged, 
  User,
  signInWithPopup,
  GoogleAuthProvider
} from 'firebase/auth';
import { 
  collection, 
  onSnapshot, 
  query, 
  where, 
  doc, 
  getDoc,
  setDoc,
  serverTimestamp
} from 'firebase/firestore';
import { 
  Award, 
  Calendar, 
  CheckCircle, 
  FileText, 
  HelpCircle, 
  Info, 
  ListOrdered, 
  MapPin, 
  PlusCircle, 
  ShieldCheck, 
  Sparkles,
  Users,
  RefreshCw,
  Search,
  Filter
} from 'lucide-react';
import { auth, db, handleFirestoreError, firebaseConfig } from './firebase';
import { Athlete, OperationType, SULTENG_KABUPATEN } from './types';
import AuthBar from './components/AuthBar';
import RegistrationForm from './components/RegistrationForm';
import AdminDashboard from './components/AdminDashboard';
import PrintPreview from './components/PrintPreview';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [athletesLoading, setAthletesLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'register' | 'dashboard'>('register');
  
  // Admin permissions state
  const [isBackendAdmin, setIsBackendAdmin] = useState(false);
  const [isAdminMode, setIsAdminMode] = useState(false);

  // Print overlays
  const [printItem, setPrintItem] = useState<Athlete | null>(null);
  const [printList, setPrintList] = useState<Athlete[] | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);

  // Stats status listing for public tracking / guest checker
  const [publicAthletes, setPublicAthletes] = useState<any[]>([]);
  const [publicLoading, setPublicLoading] = useState(false);
  const [publicSearchTerm, setPublicSearchTerm] = useState('');
  const [publicFilterKabupaten, setPublicFilterKabupaten] = useState('');
  const [publicFilterCabor, setPublicFilterCabor] = useState('');

  // 1. Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);

      if (currentUser) {
        // Check if the user's email is an official admin (case-insensitive check)
        const emailLower = currentUser.email?.toLowerCase();
        if (emailLower === 'fiqhipondaag@gmail.com') {
          setIsBackendAdmin(true);
          setIsAdminMode(true); // Default to admin for official reviewer
        } else {
          // Alternatively, let's check the "/admins" collection
          try {
            const adminDocRef = doc(db, 'admins', currentUser.uid);
            const adminSnap = await getDoc(adminDocRef);
            if (adminSnap.exists()) {
              setIsBackendAdmin(true);
              setIsAdminMode(true);
            } else {
              setIsBackendAdmin(false);
              setIsAdminMode(false);
            }
          } catch (e) {
            console.warn('Failed admin role check, fallback to simulated manager mode', e);
            setIsBackendAdmin(false);
          }
        }
      } else {
        setIsBackendAdmin(false);
        setIsAdminMode(false);
      }
    });
    return unsub;
  }, []);

  // 2. Real-time Athletes sync from database
  useEffect(() => {
    if (!user) {
      setAthletes([]);
      return;
    }

    setAthletesLoading(true);
    const athletesPath = 'athletes';
    let q;

    // Admin mode gets ALL registrations across Sulawesi Tengah, standard user gets their own registered athletes
    // (Notice that both modes strictly conform to the secure list permission query boundaries defined in firestore.rules!)
    if (isAdminMode && isBackendAdmin) {
      q = query(collection(db, athletesPath));
    } else {
      q = query(collection(db, athletesPath), where('registeredBy', '==', user.uid));
    }

    const unsub = onSnapshot(q, (snapshot) => {
      const data: Athlete[] = [];
      snapshot.forEach((doc) => {
        data.push({ id: doc.id, ...doc.data() } as Athlete);
      });
      // Sort by latest registered
      data.sort((a, b) => {
        const timeA = a.updatedAt?.seconds || 0;
        const timeB = b.updatedAt?.seconds || 0;
        return timeB - timeA;
      });
      setAthletes(data);
      setAthletesLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, athletesPath);
    });

    return unsub;
  }, [user, isAdminMode]);

  // 3. Sync public tracking list for everyone (anonymous / landing page checker)
  useEffect(() => {
    setPublicLoading(true);
    const q = query(collection(db, 'public_athletes'));
    const unsub = onSnapshot(q, (snapshot) => {
      const data: any[] = [];
      snapshot.forEach((docSnap) => {
        data.push({ id: docSnap.id, ...docSnap.data() });
      });
      // Sort by creation time (latest first)
      data.sort((a, b) => {
        const timeA = a.createdAt?.seconds || 0;
        const timeB = b.createdAt?.seconds || 0;
        return timeB - timeA;
      });
      setPublicAthletes(data);
      setPublicLoading(false);
    }, (error) => {
      console.warn("Public athletes query restriction or database is starting up:", error);
      setPublicLoading(false);
    });
    return unsub;
  }, []);

  // 4. Self-Healing sync worker. Updates missing public tracking entries for older records.
  useEffect(() => {
    if (user && athletes.length > 0) {
      athletes.forEach(async (ath) => {
        try {
          const publicDocRef = doc(db, 'public_athletes', ath.id);
          const publicDocSnap = await getDoc(publicDocRef);
          if (!publicDocSnap.exists()) {
            await setDoc(publicDocRef, {
              id: ath.id,
              namaLengkap: ath.namaLengkap,
              nomorPertandingan: ath.nomorPertandingan,
              asalKabupaten: ath.asalKabupaten,
              statusVerifikasi: ath.statusVerifikasi,
              createdAt: ath.createdAt || serverTimestamp(),
              updatedAt: ath.updatedAt || serverTimestamp()
            });
          }
        } catch (e) {
          console.warn("Auto public sync failed for:", ath.id, e);
        }
      });
    }
  }, [athletes, user]);

  // Handle active stream updates
  const handleContentRefresh = () => {
    // onSnapshot is real-time, but lets support a mock delay or force-reload indicator for UX satisfying
    setAthletesLoading(true);
    setTimeout(() => setAthletesLoading(false), 500);
  };

  // Switch tabs safely
  const handleTabChange = (tab: 'register' | 'dashboard') => {
    setActiveTab(tab);
  };

  // Filtered public list for lookup tracker
  const filteredPublicAthletes = publicAthletes.filter(athlete => {
    const matchesSearch = athlete.namaLengkap?.toLowerCase().includes(publicSearchTerm.toLowerCase());
    const matchesKabupaten = publicFilterKabupaten ? athlete.asalKabupaten === publicFilterKabupaten : true;
    const matchesCabor = publicFilterCabor ? athlete.nomorPertandingan === publicFilterCabor : true;
    return matchesSearch && matchesKabupaten && matchesCabor;
  });

  return (
    <div className="min-h-screen bg-[#05070A] font-sans text-[#E2E8F0] antialiased leading-normal relative overflow-x-hidden pb-16">
      
      {/* Dynamic Print Preview Overlay (Hidden from normal view, printable paper standard) */}
      <PrintPreview 
        printItem={printItem} 
        printList={printList} 
        onClose={() => {
          setPrintItem(null);
          setPrintList(null);
        }} 
      />

      {/* Main UI view (Hides cleanly on print trigger to avoid double rendering) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 no-print">
        
        {/* TOP LEVEL LOGISTICS BRANDING BANNER CARD */}
        <div id="morowali-branding-banner" className="bg-[#0A0D12] border border-[#1E293B] text-[#E2E8F0] rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
          {/* Wave/Oar vector background */}
          <div className="absolute inset-0 opacity-5 pointer-events-none mix-blend-overlay">
            <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
              <path d="M0,50 Q25,30 50,50 T100,50 L100,100 L0,100 Z" fill="white" />
            </svg>
          </div>

          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#00F2FF]/10 text-[#00F2FF] text-xs font-bold font-display uppercase tracking-wider rounded-full border border-[#00F2FF]/20">
                <Sparkles className="w-3.5 h-3.5 animate-bounce text-[#00F2FF]" />
                Morowali 2026 • PORPROV SULTENG
              </div>
              <h1 style={{ fontFamily: 'Georgia, serif' }} className="text-2xl sm:text-3.5xl font-extrabold tracking-tight leading-tight uppercase font-serif text-white italic">
                Pendaftaran Atlet Cabang Olahraga Dayung
              </h1>
              <p className="text-xs sm:text-sm text-[#94A3B8] max-w-2xl font-sans leading-relaxed">
                Pekan Olahraga Provinsi X Sulawesi Tengah Tahun 2026.
              </p>
            </div>

            <div className="flex gap-4 items-center shrink-0">
              <div className="bg-[#1A1F26] border border-[#334155] px-4 py-3 rounded-2xl text-center shadow-inner select-none">
                <p className="text-[10px] text-[#94A3B8] font-bold uppercase tracking-wider leading-none">Morowali</p>
                <p className="text-xl font-bold font-display text-[#00F2FF] mt-1 leading-none shadow-[0_0_15px_rgba(0,242,255,0.2)]">HOST</p>
                <p className="text-[8.5px] text-[#64748B] mt-1 leading-none font-mono">POPPROV SULTENG</p>
              </div>
            </div>
          </div>
        </div>

        {/* SECURE AUTHENTICATION HEADER CONTROLS */}
        <AuthBar 
          user={user} 
          isAdminMode={isAdminMode} 
          setIsAdminMode={setIsAdminMode} 
          isBackendAdmin={isBackendAdmin} 
        />

        {/* ROUTE SCREEN BLOCKER FOR ANONYMOUS USERS */}
        {authLoading ? (
          <div className="p-16 text-center bg-[#0F172A]/50 backdrop-blur-md rounded-3xl border border-[#1E293B] flex flex-col items-center justify-center gap-3 shadow-2xl">
            <RefreshCw className="w-8 h-8 text-[#00F2FF] animate-spin" />
            <p className="text-sm text-[#94A3B8] font-sans font-medium">Memverifikasi keaslian sesi Anda...</p>
          </div>
        ) : !user ? (
          <div className="space-y-10 animate-fade-in">
            {/* The Welcome & Authenticated entry bridge */}
            <div id="anonymous-landing" className="bg-[#0F172A]/50 backdrop-blur-md rounded-3xl border border-[#1E293B] p-8 sm:p-12 text-center shadow-2xl max-w-3xl mx-auto space-y-6">
              <div className="w-16 h-16 bg-[#1A1F26] border border-[#334155] text-[#00F2FF] rounded-2xl flex items-center justify-center mx-auto shadow-[0_0_20px_rgba(0,242,255,0.15)]">
                <Award className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <h2 className="font-display font-bold text-xl sm:text-2xl text-white tracking-tight">
                  Selamat Datang di Portal Atlet Dayung POPPROV X
                </h2>
                <p className="text-sm text-[#94A3B8] max-w-md mx-auto leading-relaxed">
                  Untuk melakukan pendaftaran atlet atau melakukan verifikasi kelayakan kontingen Kabupaten/Kota se-Sulawesi Tengah, silakan masuk terlebih dahulu menggunakan Akun Google Resmi Anda.
                </p>
              </div>

              {/* Simulated Countdown POPPROV X */}
              <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto bg-[#1A1F26] p-4 border border-[#334155] rounded-xl font-display text-center">
                <div>
                  <p className="text-lg font-bold text-[#E2E8F0] leading-none">Morowali</p>
                  <p className="text-[9px] text-[#64748B] mt-1 uppercase font-semibold">Tuan Rumah</p>
                </div>
                <div className="border-x border-[#334155]/60">
                  <p className="text-lg font-bold text-[#00F2FF] leading-none">Dayung</p>
                  <p className="text-[9px] text-[#64748B] mt-1 uppercase font-semibold">Cabor Utama</p>
                </div>
                <div>
                  <p className="text-lg font-bold text-[#E2E8F0] leading-none">2026</p>
                  <p className="text-[9px] text-[#64748B] mt-1 uppercase font-semibold">Tahun Tanding</p>
                </div>
              </div>

              {authError && (
                authError.includes('configuration-not-found') || authError.includes('auth/configuration-not-found') ? (
                  <div className="max-w-xl mx-auto p-5 bg-rose-950/30 border border-rose-900/50 rounded-2xl text-left text-xs text-rose-300 space-y-3 animate-fade-in shadow-xl">
                    <div className="flex justify-between items-center pb-2 border-b border-rose-900/30">
                      <div className="flex items-center gap-2 text-rose-400 font-bold font-display">
                        <span className="text-sm">⚠️ Firebase Auth Belum Diaktifkan</span>
                      </div>
                      <button 
                        onClick={() => setAuthError(null)}
                        className="p-1.5 hover:bg-rose-900/30 rounded text-rose-400 hover:text-rose-300 transition-all cursor-pointer font-bold"
                      >
                        ✕
                      </button>
                    </div>
                    <p className="leading-relaxed">
                      Layanan <span className="font-bold text-white">Google Sign-In</span> atau <span className="font-bold text-white">Firebase Authentication</span> belum diaktifkan pada proyek <span className="font-bold text-white">{firebaseConfig.projectId}</span> di Firebase Console Anda.
                    </p>
                    <div className="p-3 bg-[#0F172A]/70 border border-rose-950 rounded-xl space-y-2 text-[#94A3B8] font-sans">
                      <p className="font-semibold text-rose-450 text-[11px] uppercase tracking-wider">Langkah-langkah Aktivasi:</p>
                      <ol className="list-decimal list-inside space-y-1 text-[11px] leading-relaxed">
                        <li>Buka tautan ini: <a href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication`} target="_blank" rel="noopener noreferrer" className="text-[#00F2FF] underline hover:text-[#00F2FF]/80">Firebase Console Authentication</a></li>
                        <li>Klik tombol <span className="text-white font-medium">Get Started</span> untuk mengaktifkan fitur autentikasi.</li>
                        <li>Pilih tab <span className="text-white font-medium">Sign-in method</span> di bagian atas.</li>
                        <li>Klik <span className="text-white font-medium">Add new provider</span> lalu pilih opsi <span className="text-[#00F2FF] font-medium">Google</span>.</li>
                        <li>Aktifkan saklar Google, masukkan <span className="text-white font-medium">Support email untuk proyek</span>, lalu klik <span className="text-emerald-400 font-bold">Save</span>.</li>
                      </ol>
                    </div>
                    <p className="text-[11px] text-[#64748B] italic">
                      Catatan: Setelah Google provider diaktifkan di konsol, silakan muat ulang halaman ini dan masuk kembali. Perubahan akan langsung aktif secara otomatis tanpa penulisan ulang kode.
                    </p>
                  </div>
                ) : authError === 'auth/unauthorized-domain' || authError.includes('unauthorized-domain') ? (
                  <div className="max-w-xl mx-auto p-5 bg-rose-950/30 border border-rose-900/50 rounded-2xl text-left text-xs text-rose-300 space-y-3 animate-fade-in shadow-xl">
                    <div className="flex justify-between items-center pb-2 border-b border-rose-900/30">
                      <div className="flex items-center gap-2 text-rose-400 font-bold font-display">
                        <span className="text-sm">⚠️ Domain Belum Diotorisasi</span>
                      </div>
                      <button 
                        onClick={() => setAuthError(null)}
                        className="p-1.5 hover:bg-rose-900/30 rounded text-rose-400 hover:text-rose-300 transition-all cursor-pointer font-bold"
                      >
                        ✕
                      </button>
                    </div>
                    <p className="leading-relaxed">
                      Domain saat ini (<span className="font-bold text-white font-mono bg-slate-900/50 px-1.5 py-0.5 rounded border border-slate-800">{window.location.hostname}</span>) belum diotorisasi untuk Autentikasi Google pada proyek Firebase <span className="font-bold text-white">{firebaseConfig.projectId}</span> Anda.
                    </p>
                    <div className="p-3 bg-[#0F172A]/70 border border-rose-950 rounded-xl space-y-2 text-[#94A3B8] font-sans">
                      <p className="font-semibold text-rose-450 text-[11px] uppercase tracking-wider">Langkah-langkah Otorisasi Domain:</p>
                      <ol className="list-decimal list-inside space-y-1 text-[11px] leading-relaxed">
                        <li>Buka tautan ini: <a href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`} target="_blank" rel="noopener noreferrer" className="text-[#00F2FF] underline hover:text-[#00F2FF]/80">Firebase Console Settings</a></li>
                        <li>Pada bagian <span className="text-white font-medium">Authorized domains</span> (Domain diotorisasi), klik tombol <span className="text-white font-medium">Add domain</span> (Tambahkan domain).</li>
                        <li>Masukkan nama domain persis seperti berikut: <span className="text-white font-mono bg-[#1E293B] border border-slate-700 px-1.5 py-0.5 rounded text-[11px] font-bold select-all">{window.location.hostname}</span></li>
                        <li>Klik tombol <span className="text-emerald-400 font-bold">Add</span> (Tambahkan).</li>
                      </ol>
                    </div>
                    <p className="text-[11px] text-[#64748B] italic">
                      Catatan: Setelah domain berhasil ditambahkan ke daftar Authorized Domains di konsol Firebase Anda, silakan muat ulang halaman ini dan coba masuk kembali.
                    </p>
                  </div>
                ) : (
                  <div className="max-w-md mx-auto p-3.5 bg-rose-950/20 border border-rose-900/30 rounded-xl text-rose-400 text-xs flex items-center justify-between gap-3 animate-fade-in">
                    <span className="text-left font-medium">{authError}</span>
                    <button 
                      onClick={() => setAuthError(null)}
                      className="p-1 hover:bg-rose-900/20 rounded text-rose-400 hover:text-rose-300 transition-all cursor-pointer font-bold"
                    >
                      ✕
                    </button>
                  </div>
                )
              )}

              <div className="pt-2">
                <button
                  id="btn-guest-login-trigger"
                  onClick={() => {
                    setAuthError(null);
                    const provider = new GoogleAuthProvider();
                    signInWithPopup(auth, provider).catch((err: any) => {
                      if (err?.code === 'auth/popup-closed-by-user') {
                        setAuthError('Jendela login ditutup sebelum selesai.');
                      } else if (err?.code === 'auth/configuration-not-found' || err?.message?.includes('configuration-not-found')) {
                        setAuthError('auth/configuration-not-found');
                      } else if (err?.code === 'auth/unauthorized-domain' || err?.message?.includes('unauthorized-domain')) {
                        setAuthError('auth/unauthorized-domain');
                      } else {
                        setAuthError(`Gagal masuk: ${err?.message || 'Terjadi kesalahan'}`);
                      }
                      console.error(err);
                    });
                  }}
                  className="px-6 py-3.5 bg-[#00F2FF] hover:bg-[#00F2FF]/85 text-black rounded-xl text-xs font-bold font-display shadow-lg shadow-[#00F2FF]/20 cursor-pointer transition-all text-center hover:scale-[1.02] active:scale-[0.98]"
                >
                  Masuk Dengan Google Sekarang
                </button>
              </div>
            </div>

            {/* PUBLIC TRACKER BOARD (PAPAN PENGUMUMAN MONITORING KEABSAHAN) */}
            <div className="bg-[#0F172A]/50 backdrop-blur-md rounded-3xl border border-[#1E293B] p-6 sm:p-8 space-y-6 shadow-2xl">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="bg-[#1A1F26] border border-[#334155] p-2.5 text-[#00F2FF] rounded-xl shadow-[0_0_15px_rgba(0,242,255,0.15)]">
                    <ListOrdered className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-white text-base sm:text-lg leading-none">
                      Papan Keabsahan & Status Pendaftaran Atlet
                    </h3>
                    <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">
                      Daftar publik real-time seluruh atlet yang didaftarkan oleh masing-masing Kabupaten/Kota Kontingen Sulawesi Tengah
                    </p>
                  </div>
                </div>

                {/* Registry quick count indicator */}
                <div className="flex gap-2 font-mono text-[10px] leading-none self-end sm:self-auto select-none">
                  <div className="px-3 py-1.5 bg-[#1F2937]/30 border border-[#334155] rounded-lg text-[#E2E8F0]">
                    Total: <span className="text-white font-bold">{publicAthletes.length}</span>
                  </div>
                  <div className="px-3 py-1.5 bg-emerald-950/20 border border-emerald-900/30 rounded-lg text-emerald-400 font-semibold">
                    Lolos: <span className="font-black text-white">{publicAthletes.filter(a => a.statusVerifikasi === 'Disetujui').length}</span>
                  </div>
                  <div className="px-3 py-1.5 bg-amber-950/20 border border-amber-900/30 rounded-lg text-amber-400 font-semibold">
                    Antre: <span className="font-black text-white">{publicAthletes.filter(a => a.statusVerifikasi === 'Pending').length}</span>
                  </div>
                </div>
              </div>

              {/* SEARCH & FILTERS GRID PANEL */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 bg-[#1A1F26]/30 p-4 border border-[#1E293B] rounded-2xl select-none">
                {/* Search query input */}
                <div className="sm:col-span-6 relative">
                  <Search className="absolute left-3 top-3 w-4 h-4 text-[#64748B]" />
                  <input
                    id="public-search-input"
                    type="text"
                    value={publicSearchTerm}
                    onChange={(e) => setPublicSearchTerm(e.target.value)}
                    placeholder="Masukkan nama atlet yang ingin dicari..."
                    className="w-full text-xs text-white pl-9 pr-4 py-2.5 bg-[#1A1F26] border border-[#334155] rounded-xl focus:border-[#00F2FF] outline-none transition-all placeholder:text-[#64748B]"
                  />
                  {publicSearchTerm && (
                    <button 
                      onClick={() => setPublicSearchTerm('')}
                      className="absolute right-3 top-2 px-1 py-0.5 hover:bg-[#334155] rounded text-[10px] text-[#94A3B8] transition-all cursor-pointer font-sans"
                    >
                      Batal
                    </button>
                  )}
                </div>

                {/* Kabupaten filter */}
                <div className="sm:col-span-3 relative">
                  <div className="absolute left-3 top-3 pointer-events-none">
                    <MapPin className="w-4 h-4 text-[#00F2FF]/80" />
                  </div>
                  <select
                    id="public-kabupaten-filter"
                    value={publicFilterKabupaten}
                    onChange={(e) => setPublicFilterKabupaten(e.target.value)}
                    className="w-full text-[11px] text-[#E2E8F0] pl-9 pr-3 py-2.5 bg-[#1A1F26] border border-[#334155] rounded-xl focus:border-[#00F2FF] outline-none transition-all appearance-none cursor-pointer"
                  >
                    <option value="">Semua Kontingen (13 Kab/Kota)</option>
                    {SULTENG_KABUPATEN.map((kab, idx) => (
                      <option key={idx} value={kab} className="bg-[#1A1F26]">{kab}</option>
                    ))}
                  </select>
                </div>

                {/* Cabor filter */}
                <div className="sm:col-span-3 relative">
                  <div className="absolute left-3 top-3 pointer-events-none">
                    <Award className="w-4 h-4 text-[#00F2FF]/80" />
                  </div>
                  <select
                    id="public-cabor-filter"
                    value={publicFilterCabor}
                    onChange={(e) => setPublicFilterCabor(e.target.value)}
                    className="w-full text-[11px] text-[#E2E8F0] pl-9 pr-3 py-2.5 bg-[#1A1F26] border border-[#334155] rounded-xl focus:border-[#00F2FF] outline-none transition-all appearance-none cursor-pointer"
                  >
                    <option value="">Semua Nomor Lomba</option>
                    <option value="Kayak" className="bg-[#1A1F26]">Kayak (K)</option>
                    <option value="Canoe" className="bg-[#1A1F26]">Canoe (C)</option>
                    <option value="Rowing" className="bg-[#1A1F26]">Rowing (M/W)</option>
                    <option value="Traditional Boat Race" className="bg-[#1A1F26]">Traditional Boat Race (TBR)</option>
                  </select>
                </div>
              </div>

              {/* LIST & RESULTS BODY */}
              {publicLoading ? (
                <div className="p-12 text-center bg-[#1A1F26]/10 border border-[#1E293B]/70 rounded-2xl flex flex-col items-center justify-center gap-2.5 font-sans">
                  <RefreshCw className="w-6 h-6 text-[#00F2FF] animate-spin" />
                  <p className="text-xs text-[#64748B]">Menghubungkan ke server keabsahan...</p>
                </div>
              ) : filteredPublicAthletes.length === 0 ? (
                <div className="p-12 text-center bg-[#1A1F26]/10 border border-[#1E293B]/70 rounded-2xl flex flex-col items-center justify-center gap-2 font-sans select-none">
                  <Info className="w-7 h-7 text-[#64748B]" />
                  <p className="text-xs text-[#94A3B8] font-semibold">Tidak Ada Atlet yang Ditemukan</p>
                  <p className="text-[11px] text-[#64748B] max-w-sm mt-0.5">
                    Silakan ganti kata kunci pencarian Anda atau kriteria filter untuk menemukan data kontingen atlet.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-[#1E293B]">
                  {/* Table for Desktop / Large displays */}
                  <table className="w-full text-left text-xs border-collapse hidden md:table select-none">
                    <thead>
                      <tr className="bg-[#1A1F26]/70 border-b border-[#1E293B] text-[#94A3B8] font-bold">
                        <th className="py-3.5 px-4 font-semibold uppercase tracking-wider text-[10px] w-1/12 text-center">No</th>
                        <th className="py-3.5 px-4 font-semibold uppercase tracking-wider text-[10px]">Nama Lengkap Atlet</th>
                        <th className="py-3.5 px-4 font-semibold uppercase tracking-wider text-[10px]">Kabupaten/Kota</th>
                        <th className="py-3.5 px-4 font-semibold uppercase tracking-wider text-[10px]">Cabor Utama</th>
                        <th className="py-3.5 px-4 font-semibold uppercase tracking-wider text-[10px] text-center">Status Verifikasi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1E293B]">
                      {filteredPublicAthletes.map((ath, idx) => (
                        <tr key={ath.id} className="hover:bg-[#1A1F26]/30 transition-all font-sans">
                          <td className="py-3.5 px-4 text-center font-mono text-[#64748B]">
                            {idx + 1}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="font-bold text-white font-display text-sm tracking-tight capitalize">
                              {ath.namaLengkap}
                            </span>
                            <span className="text-[10px] text-[#64748B] block mt-0.5 font-mono">
                              ID: {ath.id}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                              <span className="text-[#E2E8F0] font-medium leading-none">{ath.asalKabupaten}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="px-2 py-0.5 bg-[#00F2FF]/10 text-[#00F2FF] text-[9.5px] rounded-full font-bold border border-[#00F2FF]/20 shadow-sm">
                              {ath.nomorPertandingan}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <div className="flex justify-center">
                              {ath.statusVerifikasi === 'Disetujui' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-950/20 text-emerald-400 text-[10px] rounded-full font-bold border border-emerald-900/40">
                                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
                                  Lolos Verifikasi
                                </span>
                              ) : ath.statusVerifikasi === 'Ditolak' ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-rose-950/20 text-rose-400 text-[10px] rounded-full font-bold border border-rose-900/30">
                                  <span className="w-1.5 h-1.5 bg-rose-400 rounded-full" />
                                  Berkas Ditolak
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#1A1F26] text-amber-400 text-[10px] rounded-full font-bold border border-[#334155]">
                                  <span className="w-1.5 h-1.5 bg-amber-400 rounded-full animate-ping" />
                                  Pengecekan Berkas
                                </span>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* Mobile-Friendly Grid View */}
                  <div className="grid grid-cols-1 gap-3.5 p-3.5 md:hidden select-none">
                    {filteredPublicAthletes.map((ath, idx) => (
                      <div key={ath.id} className="bg-[#1A1F26]/40 p-4 border border-[#1E293B] rounded-2xl space-y-3 font-sans">
                        <div className="flex justify-between items-start gap-2">
                          <div className="min-w-0">
                            <p className="font-display font-bold text-sm text-white truncate capitalize">
                              {ath.namaLengkap}
                            </p>
                            <p className="text-[9px] font-mono text-[#64748B] mt-0.5 truncate leading-none">
                              No. {idx + 1} • ID: {ath.id}
                            </p>
                          </div>
                          <div className="shrink-0">
                            {ath.statusVerifikasi === 'Disetujui' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-950/20 text-emerald-400 text-[9px] rounded-full font-bold border border-emerald-900/40">
                                Lolos tanding
                              </span>
                            ) : ath.statusVerifikasi === 'Ditolak' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-rose-950/20 text-rose-400 text-[9px] rounded-full font-bold border border-rose-900/30">
                                Ditolak
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#1A1F26] text-amber-400 text-[9px] rounded-full font-bold border border-[#334155] animate-pulse">
                                Antrean
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex justify-between items-center text-[10px] border-t border-[#1E293B]/70 pt-2.5">
                          <div className="flex items-center gap-1 leading-none text-[#94A3B8]">
                            <MapPin className="w-3 h-3 text-[#64748B]" />
                            <span className="truncate max-w-[120px]">{ath.asalKabupaten}</span>
                          </div>
                          <div>
                            <span className="px-2 py-0.5 bg-[#00F2FF]/10 text-[#00F2FF] text-[9.5px] rounded-full font-bold border border-[#00F2FF]/20 shadow-sm leading-none">
                              {ath.nomorPertandingan}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* INTERNAL COMPONENT TAB VIEW (REGISTER AND REGISTRY) */
          <div className="space-y-6">
            
            {/* Nav tabs bar */}
            <div className="flex border-b border-[#1E293B] gap-4 select-none">
              <button
                id="tab-register-athlete"
                onClick={() => handleTabChange('register')}
                className={`py-3.5 px-1 font-display font-brand-cyan text-xs sm:text-sm tracking-tight border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'register' 
                    ? 'border-[#00F2FF] text-[#00F2FF] font-extrabold shadow-[0_4px_12px_-4px_rgba(0,242,255,0.3)]' 
                    : 'border-transparent text-[#64748B] hover:text-[#E2E8F0]'
                }`}
              >
                <PlusCircle className="w-4 h-4" />
                Daftarkan Atlet Baru
              </button>

              <button
                id="tab-dashboard-athletes"
                onClick={() => handleTabChange('dashboard')}
                className={`py-3.5 px-1 font-display font-bold text-xs sm:text-sm tracking-tight border-b-2 transition-all flex items-center gap-1.5 cursor-pointer ${
                  activeTab === 'dashboard' 
                    ? 'border-[#00F2FF] text-[#00F2FF] font-extrabold shadow-[0_4px_12px_-4px_rgba(0,242,255,0.3)]' 
                    : 'border-transparent text-[#64748B] hover:text-[#E2E8F0]'
                }`}
              >
                <Users className="w-4 h-4" />
                {isAdminMode ? 'Verifikasi & Keabsahan Atlet (Admin)' : 'Daftar Atlet Kabupaten Anda'}
                {athletes.length > 0 && (
                  <span className="px-1.5 py-0.5 bg-[#1A1F26] border border-[#334155] text-[#00F2FF] text-[10px] rounded-full font-bold ml-1">
                    {athletes.length}
                  </span>
                )}
              </button>
            </div>

            {/* TAB CONTENT MULTIPLEXER */}
            {activeTab === 'register' ? (
              <RegistrationForm 
                userId={user.uid} 
                userEmail={user.email || ''} 
                onSuccess={() => setActiveTab('dashboard')} 
              />
            ) : (
              <AdminDashboard
                athletes={athletes}
                loading={athletesLoading}
                isAdmin={isAdminMode}
                currentUserId={user.uid}
                onRefresh={handleContentRefresh}
                onPrintSingle={(athlete) => {
                  setPrintItem(athlete);
                  setPrintList(null);
                }}
                onPrintList={(filteredList) => {
                  setPrintList(filteredList);
                  setPrintItem(null);
                }}
              />
            )}

          </div>
        )}

      </div>
    </div>
  );
}
