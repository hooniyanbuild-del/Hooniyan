import React from 'react';
import {
  Home,
  TrendingUp,
  Camera,
  MessageSquare,
} from 'lucide-react';
import { UserRole } from '../types/project';

export type MainTab = 'beranda' | 'progres' | 'galeri' | 'chat';

interface BottomNavProps {
  activeTab: MainTab;
  onChangeTab: (tab: MainTab) => void;
  unreadChatCount: number;
  currentRole: UserRole;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onChangeTab,
  unreadChatCount,
}) => {
  const tabs = [
    { id: 'beranda' as const, label: 'Beranda', icon: Home },
    { id: 'progres' as const, label: 'Progres', icon: TrendingUp },
    { id: 'galeri' as const, label: 'Foto', icon: Camera },
    { id: 'chat' as const, label: 'Chat', icon: MessageSquare, badge: unreadChatCount },
  ];

  return (
    <>
      {/* 1. Mobile Fixed Bottom Navigation Bar */}
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-[#202122]/95 backdrop-blur-lg border-t border-[#343536] px-2 py-1.5 sm:hidden no-print">
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => onChangeTab(tab.id)}
                className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-xl relative transition-all active:scale-95 ${
                  isActive
                    ? 'text-[#f95700] font-bold'
                    : 'text-gray-400 hover:text-gray-200'
                }`}
              >
                <div className="relative">
                  <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : 'stroke-2'}`} />
                  {tab.badge && tab.badge > 0 ? (
                    <span className="absolute -top-1 -right-2 bg-[#f95700] text-white text-[9px] font-black w-4 h-4 rounded-full flex items-center justify-center ring-2 ring-[#202122]">
                      {tab.badge}
                    </span>
                  ) : null}
                </div>
                <span className="text-[10px] mt-1 font-medium">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* 2. Small Tablet (sm only; md+ uses Header nav) */}
      <div className="hidden sm:flex md:hidden justify-center mb-5 no-print w-full max-w-[1440px] mx-auto">
        <div className="bg-[#252627] border border-[#353637] p-1 rounded-xl flex items-center gap-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;

            return (
              <button
                key={tab.id}
                onClick={() => onChangeTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-[#f95700] text-white font-bold'
                    : 'text-gray-400 hover:text-white hover:bg-[#303132]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
                {tab.badge && tab.badge > 0 ? (
                  <span className="bg-white text-[#f95700] text-[10px] font-black px-1.5 py-0.2 rounded-md">
                    {tab.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
};
