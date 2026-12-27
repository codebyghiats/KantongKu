import React from 'react';
import { LayoutDashboard, Receipt, Scan, Target, PieChart } from 'lucide-react';

interface MobileNavProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const MobileNav: React.FC<MobileNavProps> = ({ activeTab, setActiveTab }) => {
  const navItems = [
    { id: 'dashboard', label: 'Beranda', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transaksi', icon: Receipt },
    { id: 'ocr', label: 'Pindai', icon: Scan },
    { id: 'budget', label: 'Anggaran', icon: Target },
    { id: 'reports', label: 'Laporan', icon: PieChart },
  ];

  return (
    <nav aria-label="Navigasi utama" className="xl:hidden fixed bottom-0 left-0 right-0 z-40 app-navigation border-t px-2 py-2 transition-colors duration-200">
      <div className="flex items-center justify-around max-w-md mx-auto">
        {navItems.map(item => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;


          return (
            <button
              aria-current={isActive ? 'page' : undefined}
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className="nav-tab flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 pb-1 transition-colors"
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="text-xs">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
