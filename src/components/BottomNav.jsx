import React from 'react';
import { PieChart, Receipt, Wallet, LayoutDashboard } from 'lucide-react';

const SECTIONS = [
  { id: 'budget', label: 'Presupuesto', icon: PieChart },
  { id: 'register', label: 'Registro', icon: Receipt },
  { id: 'cashflow', label: 'Flujo Caja', icon: Wallet },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
];

export default function BottomNav({ activeTab, onSelectTab }) {
  if (activeTab === 'home') return null;

  const quickTabs = SECTIONS.filter((tab) => tab.id !== activeTab);

  return (
    <nav className="sticky bottom-0 z-30 bg-white border-t border-slate-200 px-3 py-2 shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
      <div className="grid grid-cols-3 gap-2">
        {quickTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => onSelectTab(tab.id)}
              className="flex flex-col items-center justify-center py-1.5 px-2 rounded-xl bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 transition-colors"
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span className="text-[11px] font-bold">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
