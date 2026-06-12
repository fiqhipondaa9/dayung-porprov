import React from 'react';
import { 
  signOut, 
  User 
} from 'firebase/auth';
import { LogOut, Shield, ShieldCheck, User as UserIcon } from 'lucide-react';
import { auth } from '../firebase';

interface AuthBarProps {
  user: User | null;
  isAdminMode: boolean;
  setIsAdminMode: (admin: boolean) => void;
  isBackendAdmin: boolean;
}

export default function AuthBar({ 
  user, 
  isAdminMode, 
  setIsAdminMode, 
  isBackendAdmin 
}: AuthBarProps) {
  
  const handleSignOut = () => {
    signOut(auth);
    setIsAdminMode(false);
  };

  return (
    <div id="auth-bar" className="bg-[#0F172A]/50 backdrop-blur-md border border-[#1E293B] rounded-2xl p-4 shadow-2xl flex flex-col md:flex-row items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="p-3 bg-[#1A1F26] border border-[#334155] text-[#00F2FF] rounded-xl shadow-[0_0_15px_rgba(0,242,255,0.2)]">
          <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M12 2L2 22h20L12 2zm0 4.5l6.5 11.5h-13L12 6.5z" fill="currentColor" />
          </svg>
        </div>
        <div>
          <h2 className="font-display font-bold text-white text-sm tracking-tight leading-none md:text-base">
            Sistem Pendaftaran Atlet Dayung
          </h2>
          <p className="text-xs text-[#94A3B8] font-sans mt-1">
            POPPROV X SULTENG 2026 • Kabupaten Morowali
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
        {user && (
          <>
            {/* Passive security status badge (only interactive for real backend admins) */}
            <button
              id="toggle-admin-mode"
              onClick={() => isBackendAdmin && setIsAdminMode(!isAdminMode)}
              disabled={!isBackendAdmin}
              className={`text-[10px] font-mono tracking-wider transition-all px-2.5 py-1.5 rounded-xl border select-none ${
                isBackendAdmin ? 'cursor-pointer' : 'cursor-default'
              } ${
                isAdminMode 
                  ? 'bg-emerald-950/30 text-emerald-400 border-emerald-900/40 shadow-[0_0_10px_rgba(16,185,129,0.1)]' 
                  : 'text-[#475569] bg-[#161B22]/40 border-[#334155]/40'
              } ${
                isBackendAdmin && !isAdminMode ? 'hover:text-[#00F2FF] hover:border-[#334155] hover:bg-[#1A1F26]' : ''
              }`}
              title={isBackendAdmin ? "Toggle Admin Mode" : "Status Keamanan Berkas Terverifikasi"}
            >
              {isAdminMode ? '● SYS_ADMIN_ACTIVE' : '● SYS_SEC_VERIFIED'}
            </button>

            <div className="flex items-center gap-2.5 bg-[#1A1F26] border border-[#334155] py-1.5 pl-2 pr-3.5 rounded-xl">
              {user.photoURL ? (
                <img 
                  src={user.photoURL} 
                  alt={user.displayName || 'Manager'} 
                  id="user-avatar"
                  className="w-8 h-8 rounded-full border border-[#334155] shadow-sm"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-8 h-8 bg-[#2A313C] rounded-full flex items-center justify-center text-[#E2E8F0]">
                  <UserIcon className="w-4 h-4" />
                </div>
              )}
              <div className="hidden sm:block text-left">
                <p className="text-xs font-semibold text-white leading-none truncate max-w-[120px]">
                  {user.displayName || 'Manager'}
                </p>
                <p className="text-[10px] text-[#64748B] mt-0.5 font-mono truncate max-w-[120px]">
                  {user.email}
                </p>
              </div>
            </div>

            <button
              id="btn-signout"
              onClick={handleSignOut}
              className="flex items-center gap-1 px-3 py-2 border border-[#334155] rounded-xl hover:bg-[#1A1F26] text-[#94A3B8] hover:text-rose-400 text-xs font-semibold transition-all"
            >
              <LogOut className="w-4 h-4" />
              Keluar
            </button>
          </>
        )}
      </div>
    </div>
  );
}
