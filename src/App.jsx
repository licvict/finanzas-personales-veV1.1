import React, { useState, useEffect } from 'react';
import Header from './components/Header.jsx';
import BottomNav from './components/BottomNav.jsx';
import HomeView from './components/HomeView.jsx';
import BudgetView from './components/BudgetView.jsx';
import RegisterView from './components/RegisterView.jsx';
import CashflowView from './components/CashflowView.jsx';
import DashboardView from './components/DashboardView.jsx';
import RatesView from './components/RatesView.jsx';
import {
  INITIAL_ACCOUNTS,
  INITIAL_BUDGET_SEED,
  createEmptyMonthData,
} from './data/initialState.js';
import {
  convertAmount,
  evaluateBudget,
  computeExecutionSummary,
  reconcileAccounts,
  round,
} from './utils/financeEngine.js';

const STORAGE_KEY = 'finanzas_ve_vercel_v2';

const buildYearMonths = (seedItems = []) =>
  Array.from({ length: 12 }, () => {
    const base = createEmptyMonthData(seedItems);
    return {
      ...base,
      incomes: [
        {
          id: `inc_init_${Math.random().toString(36).slice(2, 7)}`,
          date: new Date().toLocaleDateString('es-VE'),
          concept: 'Ingreso base inicial',
          currency: 'USD',
          amountNative: base.incomeUSD,
          amountUSD: base.incomeUSD,
          rateAtEntry: 48.5,
          accountId: INITIAL_ACCOUNTS[3].id,
        },
      ],
    };
  });

export default function App() {
  const [state, setState] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && saved.years) return saved;
    } catch {
      // Ignorar datos corruptos de almacenamiento local
    }

    const initialRate = 48.5;
    return {
      activeYear: 2026,
      selectedYear: 2026,
      monthIndex: 0,
      frequency: 'quincenal',
      rate: initialRate,
      rateHistory: [
        {
          id: 'rate_initial',
          date: new Date().toISOString().slice(0, 10),
          value: initialRate,
          note: 'Tasa inicial de referencia',
        },
      ],
      accounts: INITIAL_ACCOUNTS,
      years: {
        2026: {
          closed: false,
          summary: null,
          months: buildYearMonths(INITIAL_BUDGET_SEED),
        },
      },
    };
  });

  const [activeTab, setActiveTab] = useState('home');
  const [showRateModal, setShowRateModal] = useState(false);
  const [tempRate, setTempRate] = useState(String(state.rate));

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const currentYearObj = state.years[state.selectedYear] || state.years[state.activeYear];
  const currentMonthData = currentYearObj.months[state.monthIndex] || currentYearObj.months[0];
  const isArchivedYear = Boolean(currentYearObj.closed) || state.selectedYear !== state.activeYear;

  const updateCurrentMonth = (updatedMonth) => {
    if (isArchivedYear) return;
    setState((prev) => {
      const yrObj = prev.years[prev.selectedYear];
      const nextMonths = yrObj.months.map((m, idx) => (idx === prev.monthIndex ? updatedMonth : m));
      return {
        ...prev,
        years: {
          ...prev.years,
          [prev.selectedYear]: { ...yrObj, months: nextMonths },
        },
      };
    });
  };

  const handleAdjustAccountBalance = (targetAccountId, amountNative, currency, amountUSD, sign) => {
    setState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((acc) => {
        if (acc.id !== targetAccountId) return acc;
        const delta =
          acc.currency === currency
            ? round(amountNative)
            : convertAmount(amountUSD, 'USD', acc.currency, prev.rate);
        return {
          ...acc,
          balance: round(acc.balance + sign * delta),
        };
      }),
    }));
  };

  const handleReconcileTransaction = (oldTx, newTx) => {
    setState((prev) => ({
      ...prev,
      accounts: reconcileAccounts(prev.accounts, oldTx, newTx, prev.rate),
    }));
  };

  const handleAddRateEntry = (entry) => {
    setState((prev) => ({
      ...prev,
      rate: entry.value,
      rateHistory: [entry, ...(prev.rateHistory || [])],
    }));
  };

  const handleSelectRateValue = (val) => {
    setState((prev) => ({
      ...prev,
      rate: round(val),
    }));
  };

  const handleDeleteRateEntry = (id) => {
    setState((prev) => {
      const filtered = (prev.rateHistory || []).filter((r) => r.id !== id);
      return {
        ...prev,
        rateHistory: filtered,
        rate: filtered[0]?.value ?? prev.rate,
      };
    });
  };

  const handleSyncRate = () => {
    setState((prev) => {
      const updated = round(Number(prev.rate) + 0.1);
      const entry = {
        id: `rate_${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        value: updated,
        note: 'Sincronización rápida',
      };
      setTempRate(String(updated));
      return {
        ...prev,
        rate: updated,
        rateHistory: [entry, ...(prev.rateHistory || [])],
      };
    });
  };

  const handleCloseYear = (copyBudget) => {
    const yearToClose = state.activeYear;
    const nextYear = yearToClose + 1;
    const activeYearObj = state.years[yearToClose];

    let totalIncomeUSD = 0;
    let totalSpentUSD = 0;
    let totalDebtPaidUSD = 0;
    let totalSavedUSD = 0;

    activeYearObj.months.forEach((m) => {
      totalIncomeUSD = round(totalIncomeUSD + (Number(m.incomeUSD) || 0));
      const exec = computeExecutionSummary(m.transactions);
      totalSpentUSD = round(totalSpentUSD + exec.totalExecutedUSD);
      totalDebtPaidUSD = round(totalDebtPaidUSD + exec.principalByBlock.deudas);
      totalSavedUSD = round(totalSavedUSD + exec.principalByBlock.ahorros);
    });

    const seedForNextYear = copyBudget ? activeYearObj.months[11]?.budgetItems || [] : [];

    setState((prev) => ({
      ...prev,
      activeYear: nextYear,
      selectedYear: nextYear,
      monthIndex: 0,
      years: {
        ...prev.years,
        [yearToClose]: {
          ...activeYearObj,
          closed: true,
          summary: {
            totalIncomeUSD,
            totalSpentUSD,
            totalDebtPaidUSD,
            totalSavedUSD,
          },
        },
        [nextYear]: {
          closed: false,
          summary: null,
          months: buildYearMonths(seedForNextYear),
        },
      },
    }));
    setActiveTab('home');
  };

  const budgetEvaluation = evaluateBudget(
    currentMonthData.budgetItems,
    state.frequency,
    currentMonthData.incomeUSD
  );

  return (
    <div className="min-h-screen bg-slate-950 flex justify-center">
      <div className="w-full max-w-[430px] min-h-screen bg-slate-50 flex flex-col shadow-2xl relative">
        <Header onSelectYear="{(yr)" selectedYear="{state.selectedYear}" year="{state.activeYear}"> setState((prev) => ({ ...prev, selectedYear: yr }))}
          availableYears={Object.keys(state.years).map(Number)}
          isArchivedYear={isArchivedYear}
          monthIndex={state.monthIndex}
          onSelectMonth={(idx) => setState((prev) => ({ ...prev, monthIndex: idx }))}
          rate={state.rate}
          onOpenRateModal={() => {
            setTempRate(String(state.rate));
            setShowRateModal(true);
          }}
          onSyncRate={handleSyncRate}
          onGoHome={() => setActiveTab('home')}
        />

        <main className="flex-1 overflow-y-auto pb-6">
          {activeTab === 'home' && (
            <HomeView archivedSummary="{currentYearObj.summary}" isArchivedYear="{isArchivedYear}" monthData="{currentMonthData}" monthIndex="{state.monthIndex}" onCloseYear="{handleCloseYear}" onSelectTab="{setActiveTab}" rate="{state.rate}" selectedYear="{state.selectedYear}" totalBudgetedUSD="{budgetEvaluation.totalBudgetedUSD}"/>
          )}

          {activeTab === 'budget' && (
            <BudgetView frequency="{state.frequency}" onChangeFrequency="{(freq)"> setState((prev) => ({ ...prev, frequency: freq }))}
              monthData={currentMonthData}
              onUpdateMonth={updateCurrentMonth}
              rate={state.rate}
              isReadOnly={isArchivedYear}
            />
          )}

          {activeTab === 'register' && (
            <RegisterView accounts="{state.accounts}" frequency="{state.frequency}" isReadOnly="{isArchivedYear}" monthData="{currentMonthData}" onAdjustAccountBalance="{handleAdjustAccountBalance}" onReconcileTransaction="{handleReconcileTransaction}" onUpdateMonth="{updateCurrentMonth}" rate="{state.rate}"/>
          )}

          {activeTab === 'cashflow' && (
            <CashflowView accounts="{state.accounts}" onUpdateAccounts="{(nextAccounts)">
                setState((prev) => ({ ...prev, accounts: nextAccounts }))
              }
              rate={state.rate}
            />
          )}

          {activeTab === 'dashboard' && (
            <DashboardView accounts="{state.accounts}" frequency="{state.frequency}" monthIndex="{state.monthIndex}" rate="{state.rate}" yearMonthsData="{currentYearObj.months}"/>
          )}

          {activeTab === 'rates' && (
            <RatesView []} currentRate="{state.rate}" onAddRate="{handleAddRateEntry}" onDeleteRate="{handleDeleteRateEntry}" onSelectRate="{handleSelectRateValue}" rateHistory="{state.rateHistory" ||/>
          )}
        </main>

        <BottomNav activeTab="{activeTab}" onSelectTab="{setActiveTab}"/>

        {showRateModal && (
          <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
            <div className="bg-white w-full max-w-xs rounded-2xl p-4 space-y-3 shadow-xl">
              <h3 className="text-sm font-bold text-slate-900">Tasa de Cambio BCV (Bs. / USD)</h3>
              <input
                type="number"
                step="0.01"
                value={tempRate}
                onChange={(e) => setTempRate(e.target.value)}
                className="w-full p-2.5 border border-slate-300 rounded-xl text-sm font-bold"
                autoFocus
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setShowRateModal(false)}
                  className="px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => {
                    const parsed = parseFloat(tempRate);
                    if (!Number.isNaN(parsed) && parsed > 0) {
                      const cleanVal = round(parsed);
                      setState((prev) => ({
                        ...prev,
                        rate: cleanVal,
                        rateHistory: [
                          {
                            id: `rate_${Date.now()}`,
                            date: new Date().toISOString().slice(0, 10),
                            value: cleanVal,
                            note: 'Ajuste manual',
                          },
                          ...(prev.rateHistory || []),
                        ],
                      }));
                    }
                    setShowRateModal(false);
                  }}
                  className="px-4 py-1.5 text-xs font-bold bg-emerald-600 text-white rounded-xl"
                >
                  Guardar Tasa
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
