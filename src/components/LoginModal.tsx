import React, { useState, useEffect } from 'react';
import { X, HardHat, Eye, EyeOff, User, Lock, LogIn } from 'lucide-react';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (username: string, password: string) => Promise<void>;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLogin,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isOpen) {
      setUsername('');
      setPassword('');
      setShowPassword(false);
      setErrorMsg('');
      setIsLoading(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUser = username.trim();
    if (!cleanUser) {
      setErrorMsg('User wajib diisi.');
      return;
    }
    if (!cleanUser.includes('@') && !/^[a-zA-Z0-9._\s-]+$/.test(cleanUser)) {
      setErrorMsg('User hanya boleh berisi huruf, angka, spasi, titik, garis bawah, atau tanda hubung.');
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password minimal 6 karakter.');
      return;
    }

    setIsLoading(true);
    setErrorMsg('');
    try {
      await onLogin(cleanUser, password);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code || '')
          : '';
      const msg = err instanceof Error ? err.message : '';
      const combined = `${code} ${msg}`;

      if (combined.includes('operation-not-allowed')) {
        setErrorMsg(
          'Akses User & Password belum diaktifkan di pengaturan Authentication Firebase Console.'
        );
      } else if (combined.includes('invalid-email')) {
        setErrorMsg('Format user tidak valid.');
      } else if (
        combined.includes('invalid-credential') ||
        combined.includes('wrong-password') ||
        combined.includes('user-not-found') ||
        combined.includes('invalid-login-credentials')
      ) {
        setErrorMsg('User atau password salah. Pastikan akun pengawas sudah terdaftar dan kata sandi benar.');
      } else if (combined.includes('too-many-requests')) {
        setErrorMsg('Terlalu banyak percobaan login. Tunggu sebentar lalu coba lagi.');
      } else if (combined.includes('network-request-failed')) {
        setErrorMsg('Koneksi internet bermasalah. Periksa jaringan lalu coba lagi.');
      } else {
        setErrorMsg(`Gagal masuk${code ? ` (${code})` : ''}. Silakan coba lagi.`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-[#282929] border border-[#444545] rounded-3xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 bg-[#202121] border-b border-[#3d3e3e] flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <HardHat className="w-5 h-5 text-[#f95700]" />
            <h3 className="text-sm font-bold text-white">Masuk Pengawas</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
          <p className="text-gray-300 leading-relaxed">
            Masuk dengan <strong className="text-white">User</strong> dan <strong className="text-white">Password</strong> pengawas untuk mengelola progres proyek dan unggah foto lapangan.
          </p>

          {errorMsg && (
            <div className="bg-red-500/10 border border-red-500/30 text-red-300 rounded-xl p-2.5 text-[11px] leading-relaxed">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-gray-300 font-semibold mb-1.5">
              User
            </label>
            <div className="relative flex items-center">
              <User className="w-4 h-4 text-gray-400 absolute left-3 pointer-events-none" />
              <input
                type="text"
                required
                autoFocus
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Contoh: hooniyan id"
                className="w-full bg-[#202121] border border-[#3d3e3e] focus:border-[#f95700] rounded-xl pl-9 pr-3 py-2.5 text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-gray-300 font-semibold mb-1.5">
              Password
            </label>
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-gray-400 absolute left-3 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password..."
                className="w-full bg-[#202121] border border-[#3d3e3e] focus:border-[#f95700] rounded-xl pl-9 pr-10 py-2.5 text-white outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 p-1 text-gray-400 hover:text-white"
                title={showPassword ? 'Sembunyikan password' : 'Lihat password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading || !username.trim() || !password}
            className="w-full flex items-center justify-center space-x-2 bg-[#f95700] hover:bg-[#e04e00] disabled:opacity-50 text-white font-bold py-3 px-4 rounded-xl shadow-md shadow-[#f95700]/25 transition-all active:scale-98"
          >
            <LogIn className="w-4 h-4" />
            <span>{isLoading ? 'Memverifikasi...' : 'Masuk'}</span>
          </button>

          <div className="pt-2 border-t border-[#3d3e3e] flex items-center justify-between text-[11px] text-gray-400">
            <span className="flex items-center space-x-1">
              <Eye className="w-3.5 h-3.5 text-[#f95700]" />
              <span>Konsumen tidak perlu login</span>
            </span>
            <button
              type="button"
              onClick={onClose}
              className="text-gray-300 hover:text-white font-semibold"
            >
              Tutup
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
