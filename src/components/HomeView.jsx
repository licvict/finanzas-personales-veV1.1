import React, { useState } from 'react';
import {
  PieChart,
  Receipt,
  Wallet,
  LayoutDashboard,
  TrendingUp,
  Archive,
  CheckCircle2,
} from 'lucide-react';
import { MONTHS } from '../data/initialState';
import { formatUSD, formatVES, convertAmount } from '../utils/financeEngine';

export default function HomeView({
  selectedYear,
  monthIndex,
  rate,
  monthData,
  totalBudgetedUSD,
  onSelectTab,
  onCloseYear,
  archivedSummary,
  isArchivedYear,
}) {
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [copyBudget, setCopyBudget] = useState(true);

  const cards = [
    {
      id: 'budget',
      title: 'Presupuesto',
      desc: '4 bloques, cuotas y metas prorrateadas',
      icon: PieChart,
      badge: 'bg-indigo-600 text-white',
    },
    {
      id: 'register',
      title: 'Registro',
      desc: 'Ingresos, gastos y comisiones VE',
      icon: Receipt,
      badge: 'bg-emerald-600 text-white',
    },
    {
      id: 'cashflow',
      title: 'Flujo de Caja',
      desc: 'Bancos y divisas en moneda nativa',
      icon: Wallet,
      badge: 'bg-amber-500 text-white',
    },
    {
      id: 'dashboard',
      title: 'Dashboard',
      desc: 'Disponible real, deudas y ahorros',
      icon: LayoutDashboard,
      badge: 'bg-slate-800 text-white',
    },
    {
      id: 'rates',
      title: 'Tasas BCV',
      desc: 'Historial de tasas por fecha',
      icon: TrendingUp,
      badge: 'bg-teal-600 text-white',
    },
  ];

  return (
    <div className="p-4 space-y-4">
      <div className="bg-slate-900 text-white rounded-2xl p-4 shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">Período Activo</p>
            <h1 className="text-lg font-extrabold">
              {MONTHS[monthIndex]} {selectedYear}
            </h1>
          </div>
          <span className="text-xs font-bold bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-full">
            {formatVES(rate)} / $
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
          <div>
            <p className="text-[11px] text-slate-400">Ingreso Mensual</p>
            <p className="text-sm font-extrabold text-emerald-400">{formatUSD(monthData.incomeUSD)}</p>
            <p className="text-[11px] text-slate-400">
              {formatVES(convertAmount(monthData.incomeUSD, 'USD', 'VES', rate))}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400">Presupuestado</p>
            <p className="text-sm font-extrabold text-white">{formatUSD(totalBudgetedUSD)}</p>
            <p className="text-[11px] text-slate-400">
              {formatVES(convertAmount(totalBudgetedUSD, 'USD', 'VES', rate))}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          const isLastOdd = cards.length % 2 === 1 && idx === cards.length - 1;
          return (
            <button
              key={card.id}
              onClick={() => onSelectTab(card.id)}
              className={`bg-white border border-slate-200 hover:border-emerald-500 rounded-2xl p-4 text-left shadow-xs transition-all ${
                isLastOdd ? 'col-span-2' : ''
              }`}
            >
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${card.badge}`}>
                <Icon className="w-4 h-4"/>
              </div>
              <h2 className="text-sm font-bold text-slate-900">{card.title}</h2>
              <p className="text-xs text-slate-500 mt-1 leading-snug">{card.desc}</p>
            </button>
          );
        })}
      </div>

      {isArchivedYear && archivedSummary && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-amber-800 font-bold text-xs">
            <CheckCircle2 className="w-4 h-4"/>
            <span>Resumen Histórico {selectedYear} (Modo Consulta)</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="bg-white p-2.5 rounded-xl border border-amber-100">
              <span className="text-slate-500 block">Ingresos Anuales</span>
              <strong className="text-slate-900">{formatUSD(archivedSummary.totalIncomeUSD)}</strong>
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-amber-100">
              <span className="text-slate-500 block">Ejecutado Anual</span>
              <strong className="text-slate-900">{formatUSD(archivedSummary.totalSpentUSD)}</strong>
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-amber-100">
              <span className="text-slate-500 block">Deudas Pagadas</span>
              <strong className="text-rose-600">{formatUSD(archivedSummary.totalDebtPaidUSD)}</strong>
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-amber-100">
              <span className="text-slate-500 block">Ahorro Acumulado</span>
              <strong className="text-emerald-600">{formatUSD(archivedSummary.totalSavedUSD)}</strong>
            </div>
          </div>
        </div>
      )}

      {!isArchivedYear && (
        <button
          onClick={() => setShowCloseModal(true)}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-bold"
        >
          <Archive className="w-4 h-4 text-slate-500"/>
          Cerrar Año {selectedYear} e Iniciar {selectedYear + 1}
        </button>
      )}

      {showCloseModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white w-full max-w-sm rounded-2xl p-5 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">Cerrar Ejercicio {selectedYear}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Se guardará el consolidado de {selectedYear} como consulta histórica y comenzará{' '}
              <strong>{selectedYear + 1}</strong> desde cero conservando tus saldos bancarios.
            </p>

            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={copyBudget}
                onChange={(e) => setCopyBudget(e.target.checked)}
                className="w-4 h-4 accent-emerald-600"
              />
              <span>Copiar estructura base de presupuesto al año {selectedYear + 1}</span>
            </label>

            <div className="flex gap-2">
              <button
                onClick={() => setShowCloseModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  onCloseYear(copyBudget);
                  setShowCloseModal(false);
                }}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                Confirmar Cierre
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
