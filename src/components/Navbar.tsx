import React from 'react';
import {
  Wallet,
  Scan,
  LayoutDashboard,
  Receipt,
  PieChart,
  Target,
  Settings,
  Lock,
  Landmark,
  Sun,
  Moon,
  Eye,
  EyeOff
} from 'lucide-react';

interface NavbarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onLockApp: () => void;
  onOpenSettings: () => void;
  totalBalance: number;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  isPrivacyHide: boolean;
  onTogglePrivacyHide: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onLockApp,
  onOpenSettings,
  totalBalance,
  theme,
  onToggleTheme,
  isPrivacyHide,
  onTogglePrivacyHide,
}) => {
  const navItems = [
    { id: 'dashboard', label: 'Beranda', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transaksi', icon: Receipt },
    { id: 'ocr', label: 'Pindai', icon: Scan },
    { id: 'budget', label: 'Anggaran', icon: Target },
    { id: 'banks', label: 'Bank & Wallet', icon: Landmark },
    { id: 'reports', label: 'Laporan', icon: PieChart },
  ];

  return (
    <header className="sticky top-0 z-20 w-full app-navigation border-b transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand Logo & Title */}
        <button className="flex items-center gap-2 text-lg font-semibold" onClick={() => setActiveTab('dashboard')}>
          <Wallet size={24} strokeWidth={1.5} /> KantongKu
        </button>

        {/* Desktop Navigation Links */}
        <nav className="hidden xl:flex h-full items-stretch gap-1">
          {navItems.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className="nav-tab flex items-center gap-2 px-3 text-sm transition-colors"
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Action Icons */}
        <div className="flex items-center space-x-2 sm:space-x-3">
          <div className="hidden sm:flex flex-col items-end pr-2 border-r border-neutral-200 dark:border-neutral-800">
            <span className="text-xs text-neutral-400 font-semibold">Total Saldo</span>
            <span className="text-xs font-semibold text-neutral-600 dark:text-neutral-400">
              {isPrivacyHide ? 'Rp ••••••••' : `Rp ${totalBalance.toLocaleString('id-ID')}`}
            </span>
          </div>

          {/* Privacy Eye Hide/Show Button */}
          <button
            onClick={onTogglePrivacyHide}
            className={`p-2 rounded-xl border transition ${
              isPrivacyHide
                ? 'bg-neutral-500/10 border-neutral-500/30 text-neutral-600 dark:text-neutral-400'
                : 'bg-neutral-100 dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-400'
            }`}
            title={isPrivacyHide ? 'Tampilkan Nominal' : 'Sembunyikan Nominal (Mode Privasi)'}
          >
            {isPrivacyHide ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>

          {/* Theme Switcher Button */}
          <button
            onClick={onToggleTheme}
            className="p-2 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300 hover:text-neutral-600 dark:hover:text-neutral-400 transition"
            title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
          >
            {theme === 'dark' ? <Sun className="w-4 h-4 text-neutral-400" /> : <Moon className="w-4 h-4 text-neutral-700" />}
          </button>

          {/* Quick Lock Button */}
          <button
            onClick={onLockApp}
            className="p-2 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-400 transition"
            title="Kunci Aplikasi"
          >
            <Lock className="w-4 h-4" />
          </button>

          {/* Settings Button */}
          <button
            onClick={onOpenSettings}
            className="p-2 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white transition"
            title="Pengaturan & Data"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
