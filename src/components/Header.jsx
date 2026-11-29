import React from 'react';
import { RefreshCw, Edit3, Lock } from 'lucide-react';
import { MONTHS } from '../data/initialState';

export default function Header({
  year,
  selectedYear,
  onSelectYear,
  availableYears,
  isArchivedYear,
  monthIndex,
  onSelectMonth,
  rate,
  onOpenRateModal,
  onSyncRate,
  onGoHome,
}) {
  return (
    <header className="sticky top-0 z-30 bg-slate-950 text-white border-b border-slate-800">
      <div className="flex items-center justify-between px-3.5 py-2.5 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={onGoHome}
            className="text-xs font-extrabold tracking-wide text-emerald-400 hover:text-emerald-300 shrink-0"
          >
            FINANZAS VE
          </button>

          <select
            value={selectedYear}
            onChange={(e) => onSelectYear(Number(e.target.value))}
            className="bg-slate-800 text-white text-xs font-bold px-2 py-1 rounded-lg border border-slate-700 focus:outline-none"
          >
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>

          {isArchivedYear && (
            <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full shrink-0">
              <Lock className="w-2.5 h-2.5" /> Histórico
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-xl shrink-0">
          <span className="text-[11px] text-slate-400">BCV</span>
          <span className="text-xs font-extrabold text-emerald-400">
            Bs. {Number(rate).toFixed(2)}
          </span>
          <button
            onClick={onOpenRateModal}
            title="Editar tasa manualmente"
            className="p-1 text-slate-400 hover:text-white"
          >
            <Edit3 className="w-3 h-3" />
          </button>
          <button
            onClick={onSyncRate}
            title="Sincronizar tasa de referencia"
            className="p-1 text-emerald-400 hover:text-emerald-300"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-3 py-2 bg-slate-900">
        {MONTHS.map((monthName, idx) => {
          const active = idx === monthIndex;
          return (
            <button
              key={monthName}
              onClick={() => onSelectMonth(idx)}
              className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold transition-colors ${
                active
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {monthName.slice(0, 3)}
            </button>
          );
        })}
      </div>
    </header>
  );
}
