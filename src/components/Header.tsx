import React from 'react';
import {
  Bell,
  Eye,
  HardHat,
  Share2,
  LogIn,
  LogOut,
  Home,
  TrendingUp,
  Camera,
  MessageSquare,
} from 'lucide-react';
import { Project, UserRole, ProjectNotification } from '../types/project';
import { formatSupervisorDisplayName } from '../firebase';
import hooniyanLogo from '../assets/Hooniyan_logo.png';
import type { MainTab } from './BottomNav';

interface HeaderProps {
  currentProject: Project;
  activeRole: UserRole;
  signedInEmail: string | null;
  showLoginButton: boolean;
  notifications: ProjectNotification[];
  activeTab: MainTab;
  onChangeTab: (tab: MainTab) => void;
  unreadChatCount: number;
  onOpenNotifications: () => void;
  onOpenLogin: () => void;
  onOpenShare: () => void;
  onSignOut: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeRole,
  signedInEmail,
  showLoginButton,
  notifications,
  activeTab,
  onChangeTab,
  unreadChatCount,
  onOpenNotifications,
  onOpenLogin,
  onOpenShare,
  onSignOut,
}) => {
  const unreadCount = notifications.filter((n) => !n.read).length;

  const navItems: { id: MainTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { id: 'beranda', label: 'Beranda', icon: Home },
    { id: 'progres', label: 'Progres', icon: TrendingUp },
    { id: 'galeri', label: 'Foto', icon: Camera },
    { id: 'chat', label: 'Chat', icon: MessageSquare, badge: unreadChatCount },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#202122]/95 backdrop-blur-md border-b border-[#343536] px-4 sm:px-6 lg:px-8 py-3">
      <div className="w-full max-w-[1440px] mx-auto flex items-center justify-between gap-6">
        {/* Zone 1: Brand Logo */}
        <button
          type="button"
          onClick={() => onChangeTab('beranda')}
          className="flex items-center shrink-0 cursor-pointer"
          title="Kembali ke Beranda"
        >
          <img
            src={hooniyanLogo}
            alt="Hooniyan Build"
            className="h-8 w-auto max-w-[130px] sm:max-w-[160px] object-contain"
          />
        </button>

        {/* Zone 2: Desktop Single-Row Navigation */}
        <nav className="hidden md:flex items-center gap-1 no-print">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                className={`relative flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? 'text-white bg-[#2c2d2e]'
                    : 'text-gray-400 hover:text-gray-100 hover:bg-[#272829]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#f95700]' : 'text-gray-400'}`} />
                <span>{item.label}</span>
                {item.badge && item.badge > 0 ? (
                  <span className="bg-[#f95700] text-white text-[10px] font-bold px-1.5 py-0.2 rounded-md tabular-nums">
                    {item.badge}
                  </span>
                ) : null}
                {isActive && (
                  <span className="absolute bottom-0 inset-x-3 h-0.5 bg-[#f95700] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <div
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-gray-300"
            title={
              signedInEmail
                ? `Masuk sebagai ${formatSupervisorDisplayName(signedInEmail)}`
                : 'Mode Lihat Saja'
            }
          >
            {activeRole === 'klien' ? (
              <>
                <Eye className="w-3.5 h-3.5 text-[#f95700]" />
                <span>Lihat Saja</span>
              </>
            ) : (
              <>
                <HardHat className="w-3.5 h-3.5 text-amber-400" />
                <span>Pengawas</span>
              </>
            )}
          </div>

          {activeRole === 'pengawas' && (
            <button
              type="button"
              onClick={onOpenShare}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#f95700] hover:bg-[#e04e00] text-white rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors active:scale-95"
              title="Bagikan link ke konsumen"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Bagikan</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative p-2 bg-[#28292a] hover:bg-[#323334] border border-[#3a3b3c] text-gray-200 rounded-xl transition-colors shrink-0"
            title="Pemberitahuan Proyek"
          >
            <Bell className="w-4 h-4 text-gray-300" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#f95700] text-[9px] font-black text-white ring-2 ring-[#202122] tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {activeRole === 'pengawas' ? (
            <button
              type="button"
              onClick={onSignOut}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-[#28292a] hover:bg-[#323334] border border-[#3a3b3c] text-gray-200 hover:text-white rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors active:scale-95"
              title="Keluar dari mode Pengawas"
            >
              <LogOut className="w-3.5 h-3.5 text-gray-400" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          ) : showLoginButton ? (
            <button
              type="button"
              onClick={onOpenLogin}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-[#f95700] hover:bg-[#e04e00] text-white rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors active:scale-95"
              title="Masuk Pengawas (User & Password)"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Masuk</span>
            </button>
          ) : null}
        </div>
      </div>
    </header>
  );
};
