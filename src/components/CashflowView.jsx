import React, { useState } from 'react';
import { Landmark, Plus, Edit2, Check } from 'lucide-react';
import { formatUSD, formatVES, convertAmount, round } from '../utils/financeEngine';

export default function CashflowView({ accounts, onUpdateAccounts, rate }) {
  const [name, setName] = useState('');
  const [currency, setCurrency] = useState('VES');
  const [balance, setBalance] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [tempBalance, setTempBalance] = useState('');

  const totalLiquidityUSD = round(
    accounts.reduce((sum, acc) => sum + convertAmount(acc.balance, acc.currency, 'USD', rate), 0)
  );

  const handleAddAccount = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    const initialBal = parseFloat(balance) || 0;

    const newAcc = {
      id: `acc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: name.trim(),
      currency,
      balance: round(initialBal),
    };

    onUpdateAccounts([...accounts, newAcc]);
    setName('');
    setBalance('');
  };

  const handleSaveBalance = (id) => {
    const parsed = parseFloat(tempBalance);
    if (!Number.isNaN(parsed)) {
      onUpdateAccounts(
        accounts.map((acc) => (acc.id === id ? { ...acc, balance: round(parsed) } : acc))
      );
    }
    setEditingId(null);
  };

  return (
    <div className="p-4 space-y-4">
      <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-md">
        <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
          Liquidez Total Consolidada
        </p>
        <p className="text-2xl font-extrabold text-emerald-400 mt-1">{formatUSD(totalLiquidityUSD)}</p>
        <p className="text-xs text-slate-300 mt-0.5">
          {formatVES(convertAmount(totalLiquidityUSD, 'USD', 'VES', rate))}
        </p>
      </div>

      <div className="space-y-2.5">
        {accounts.map((acc) => {
          const isVES = acc.currency === 'VES';
          const convertedText = isVES
            ? formatUSD(convertAmount(acc.balance, 'VES', 'USD', rate))
            : formatVES(convertAmount(acc.balance, 'USD', 'VES', rate));

          return (
            <div
              key={acc.id}
              className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700 shrink-0">
                  <Landmark className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs font-bold text-slate-900 truncate">{acc.name}</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">Equiv: {convertedText}</p>
                </div>
              </div>

              <div className="text-right shrink-0">
                {editingId === acc.id ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="0.01"
                      value={tempBalance}
                      onChange={(e) => setTempBalance(e.target.value)}
                      className="w-24 bg-slate-50 border border-emerald-500 rounded-lg px-2 py-1 text-xs font-bold"
                      autoFocus
                    />
                    <button
                      onClick={() => handleSaveBalance(acc.id)}
                      className="p-1 bg-emerald-600 text-white rounded-lg"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="text-sm font-extrabold text-slate-900">
                      {isVES ? formatVES(acc.balance) : formatUSD(acc.balance)}
                    </p>
                    <button
                      onClick={() => {
                        setEditingId(acc.id);
                        setTempBalance(String(acc.balance));
                      }}
                      className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-emerald-600 mt-0.5"
                    >
                      <Edit2 className="w-3 h-3" /> Ajustar saldo
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={handleAddAccount} className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
        <p className="text-xs font-bold text-slate-800">Agregar Banco o Monedero</p>
        <input
          type="text"
          placeholder="Ej. Provincial (0108) o Binance"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs"
        />
        <div className="flex gap-2">
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold"
          >
            <option value="VES">Bolívares (Bs.)</option>
            <option value="USD">Dólares ($)</option>
          </select>
          <input
            type="number"
            step="0.01"
            placeholder="Saldo inicial"
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
            className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs"
          />
          <button type="submit" className="bg-slate-900 text-white px-3.5 py-2 rounded-xl text-xs font-bold">
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
