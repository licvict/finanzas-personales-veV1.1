import React from 'react';
import { BLOCKS_META } from '../data/initialState';
import {
  formatUSD,
  formatVES,
  convertAmount,
  evaluateBudget,
  computeExecutionSummary,
  round,
} from '../utils/financeEngine';

export default function DashboardView({
  yearMonthsData,
  monthIndex,
  frequency,
  accounts,
  rate,
}) {
  const currentMonth = yearMonthsData[monthIndex];
  const budgetEval = evaluateBudget(currentMonth.budgetItems, frequency, currentMonth.incomeUSD);
  const execSummary = computeExecutionSummary(currentMonth.transactions);

  const totalBankUSD = round(
    accounts.reduce((sum, acc) => sum + convertAmount(acc.balance, acc.currency, 'USD', rate), 0)
  );

  const pendingFijos = Math.max(0, round(budgetEval.capsByBlock.fijos - execSummary.executedByBlock.fijos));
  const pendingDeudas = Math.max(0, round(budgetEval.capsByBlock.deudas - execSummary.executedByBlock.deudas));
  const availableToSpendUSD = round(totalBankUSD - pendingFijos - pendingDeudas);

  // Acumulado anual de deudas pagadas y ahorros ejecutados
  let annualDebtPaidUSD = 0;
  let annualSavedUSD = 0;
  yearMonthsData.forEach((m) => {
    const summary = computeExecutionSummary(m.transactions);
    annualDebtPaidUSD = round(annualDebtPaidUSD + summary.principalByBlock.deudas);
    annualSavedUSD = round(annualSavedUSD + summary.principalByBlock.ahorros);
  });

  const totalDebtGoalUSD = round(
    currentMonth.budgetItems
      .filter((item) => item.block === 'deudas')
      .reduce((sum, item) => sum + Number(item.totalAmountUSD ?? item.amountUSD ?? 0), 0)
  );

  const totalSavingsGoalUSD = round(
    currentMonth.budgetItems
      .filter((item) => item.block === 'ahorros')
      .reduce((sum, item) => sum + Number(item.totalAmountUSD ?? item.amountUSD ?? 0), 0)
  );

  const debtPct = totalDebtGoalUSD > 0 ? Math.min(100, round((annualDebtPaidUSD / totalDebtGoalUSD) * 100)) : 0;
  const savingsPct = totalSavingsGoalUSD > 0 ? Math.min(100, round((annualSavedUSD / totalSavingsGoalUSD) * 100)) : 0;

  return (
    <div className="p-4 space-y-4">
      <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-4 rounded-2xl shadow-md">
        <p className="text-[11px] uppercase tracking-wider text-emerald-100 font-semibold">
          Disponible Real para Gastar
        </p>
        <p className="text-2xl font-extrabold mt-1">{formatUSD(availableToSpendUSD)}</p>
        <p className="text-xs text-emerald-100 mt-0.5">
          {formatVES(convertAmount(availableToSpendUSD, 'USD', 'VES', rate))}
        </p>
        <p className="text-[11px] text-emerald-100/90 mt-2 pt-2 border-t border-white/20">
          Bancos ({formatUSD(totalBankUSD)}) menos fijos y cuotas de deuda pendientes ({formatUSD(pendingFijos + pendingDeudas)}).
        </p>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
        <h3 className="text-xs font-bold text-slate-800 uppercase">Presupuesto vs. Ejecutado (Mes)</h3>
        {Object.values(BLOCKS_META).map((blk) => {
          const cap = budgetEval.capsByBlock[blk.id];
          const spent = execSummary.executedByBlock[blk.id];
          const ratio = cap > 0 ? Math.min(100, (spent / cap) * 100) : 0;
          const over = spent > cap && cap > 0;

          return (
            <div key={blk.id} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-bold text-slate-700">{blk.label}</span>
                <span className={over ? 'font-bold text-rose-600' : 'text-slate-600'}>
                  {formatUSD(spent)} / {formatUSD(cap)}
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${over ? 'bg-rose-600' : blk.barClass}`}
                  style={{ width: `${ratio}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2">
        <div className="flex justify-between items-center">
          <h3 className="text-xs font-bold text-rose-700 uppercase">Avance de Deudas Saldadas</h3>
          <span className="text-xs font-extrabold text-rose-700">{debtPct}%</span>
        </div>
        <div className="w-full h-3 bg-rose-100 rounded-full overflow-hidden">
          <div className="h-full bg-rose-600 rounded-full" style={{ width: `${debtPct}%` }} />
        </div>
        <p className="text-xs text-slate-600">
          Abonado: <strong>{formatUSD(annualDebtPaidUSD)}</strong> de{' '}
          <strong>{formatUSD(totalDebtGoalUSD)}</strong>
        </p>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2">
        <div className="flex justify-between items-center">
          <h3 className="text-xs font-bold text-emerald-700 uppercase">Ahorro Acumulado</h3>
          <span className="text-xs font-extrabold text-emerald-700">{savingsPct}%</span>
        </div>
        <div className="w-full h-3 bg-emerald-100 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${savingsPct}%` }} />
        </div>
        <p className="text-xs text-slate-600">
          Ahorrado: <strong>{formatUSD(annualSavedUSD)}</strong> de{' '}
          <strong>{formatUSD(totalSavingsGoalUSD)}</strong>
        </p>
      </div>
    </div>
  );
}
