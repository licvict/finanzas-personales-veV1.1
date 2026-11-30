import React, { useState } from 'react';
import { Plus, Edit2, Trash2, Check, ArrowDownLeft } from 'lucide-react';
import { BLOCKS_META, PAYMENT_METHODS } from '../data/initialState';
import {
  formatUSD,
  formatVES,
  convertAmount,
  calculateFeeDetails,
  evaluateBudget,
  computeExecutionSummary,
  round,
} from '../utils/financeEngine';

export default function RegisterView({
  frequency,
  monthData,
  onUpdateMonth,
  accounts,
  onReconcileTransaction,
  rate,
  isReadOnly,
}) {
  const transactions = monthData.transactions || [];
  const incomeCount = transactions.filter((t) => t.kind === 'income').length;

  // Formulario de ingreso en el bloque oscuro superior
  const [incomeConcept, setIncomeConcept] = useState('');
  const [incomeAmount, setIncomeAmount] = useState('');
  const [incomeCurrency, setIncomeCurrency] = useState('USD');
  const [incomeAccountId, setIncomeAccountId] = useState(accounts[0]?.id || '');

  // Formulario de gasto / movimiento en bloques
  const [selectedBlock, setSelectedBlock] = useState('variables');
  const [concept, setConcept] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('VES');
  const [accountId, setAccountId] = useState(accounts[0]?.id || '');
  const [paymentMethod, setPaymentMethod] = useState('pago_movil');

  // Edición unificada en cascada para ingresos y gastos
  const [editingTxId, setEditingTxId] = useState(null);
  const [txDraft, setTxDraft] = useState({});

  const budgetEval = evaluateBudget(monthData.budgetItems, frequency, monthData.incomeUSD);
  const execSummary = computeExecutionSummary(transactions);

  const numericIncome = parseFloat(incomeAmount) || 0;
  const previewIncomeUSD = convertAmount(numericIncome, incomeCurrency, 'USD', rate);
  const previewIncomeVES = convertAmount(numericIncome, incomeCurrency, 'VES', rate);

  const numericAmount = parseFloat(amount) || 0;
  const feeInfo = calculateFeeDetails(numericAmount, paymentMethod);
  const previewTotalUSD = convertAmount(feeInfo.totalDebit, currency, 'USD', rate);

  const syncMonthTransactions = (nextTransactions) => {
    const recalculatedIncomeUSD = round(
      nextTransactions
        .filter((tx) => tx.kind === 'income')
        .reduce((sum, tx) => sum + (Number(tx.amountUSD) || 0), 0)
    );
    onUpdateMonth({
      ...monthData,
      incomeUSD: recalculatedIncomeUSD,
      transactions: nextTransactions,
    });
  };

  const handleAddIncome = (e) => {
    e.preventDefault();
    if (isReadOnly || numericIncome <= 0 || !incomeAccountId) return;

    const amountUSD = convertAmount(numericIncome, incomeCurrency, 'USD', rate);
    const newIncomeTx = {
      id: `inc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'income',
      date: new Date().toLocaleDateString('es-VE'),
      block: null,
      concept: incomeConcept.trim() || 'Ingreso del período',
      currency: incomeCurrency,
      amountNative: round(numericIncome),
      feeNative: 0,
      totalDebitNative: round(numericIncome),
      amountUSD,
      feeUSD: 0,
      totalDebitUSD: amountUSD,
      rateAtTx: round(rate),
      accountId: incomeAccountId,
      paymentMethod: 'ingreso_directo',
    };

    const nextTransactions = [newIncomeTx, ...transactions];
    syncMonthTransactions(nextTransactions);
    onReconcileTransaction(null, newIncomeTx);

    setIncomeConcept('');
    setIncomeAmount('');
  };

  const handleAddTransaction = (e) => {
    e.preventDefault();
    if (isReadOnly || !concept.trim() || numericAmount <= 0 || !accountId) return;

    const amountUSD = convertAmount(numericAmount, currency, 'USD', rate);
    const feeUSD = convertAmount(feeInfo.fee, currency, 'USD', rate);
    const totalDebitUSD = round(amountUSD + feeUSD);

    const newTx = {
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: 'expense',
      date: new Date().toLocaleDateString('es-VE'),
      block: selectedBlock,
      concept: concept.trim(),
      currency,
      amountNative: round(numericAmount),
      feeNative: feeInfo.fee,
      totalDebitNative: feeInfo.totalDebit,
      amountUSD,
      feeUSD,
      totalDebitUSD,
      rateAtTx: round(rate),
      accountId,
      paymentMethod,
    };

    const nextTransactions = [newTx, ...transactions];
    syncMonthTransactions(nextTransactions);
    onReconcileTransaction(null, newTx);

    setConcept('');
    setAmount('');
  };

  const startEditTx = (tx) => {
    if (isReadOnly) return;
    setEditingTxId(tx.id);
    setTxDraft({
      kind: tx.kind || 'expense',
      concept: tx.concept,
      amountNative: String(tx.amountNative),
      currency: tx.currency,
      accountId: tx.accountId,
      paymentMethod: tx.paymentMethod || 'pago_movil',
      block: tx.block || 'variables',
    });
  };

  const saveEditTx = (oldTx) => {
    const num = parseFloat(txDraft.amountNative);
    if (!txDraft.concept.trim() || Number.isNaN(num) || num <= 0) return;

    const txRate = oldTx.rateAtTx || rate;
    const isIncome = (oldTx.kind || 'expense') === 'income';

    let updatedTx;
    if (isIncome) {
      const amountUSD = convertAmount(num, txDraft.currency, 'USD', txRate);
      updatedTx = {
        ...oldTx,
        concept: txDraft.concept.trim(),
        currency: txDraft.currency,
        amountNative: round(num),
        feeNative: 0,
        totalDebitNative: round(num),
        amountUSD,
        feeUSD: 0,
        totalDebitUSD: amountUSD,
        accountId: txDraft.accountId,
      };
    } else {
      const newFee = calculateFeeDetails(num, txDraft.paymentMethod);
      const amountUSD = convertAmount(num, txDraft.currency, 'USD', txRate);
      const feeUSD = convertAmount(newFee.fee, txDraft.currency, 'USD', txRate);
      updatedTx = {
        ...oldTx,
        concept: txDraft.concept.trim(),
        amountNative: round(num),
        feeNative: newFee.fee,
        totalDebitNative: newFee.totalDebit,
        currency: txDraft.currency,
        amountUSD,
        feeUSD,
        totalDebitUSD: round(amountUSD + feeUSD),
        accountId: txDraft.accountId,
        paymentMethod: txDraft.paymentMethod,
        block: txDraft.block,
      };
    }

    const nextTransactions = transactions.map((t) => (t.id === oldTx.id ? updatedTx : t));
    syncMonthTransactions(nextTransactions);
    onReconcileTransaction(oldTx, updatedTx);
    setEditingTxId(null);
  };

  const deleteTx = (tx) => {
    if (isReadOnly) return;
    const nextTransactions = transactions.filter((t) => t.id !== tx.id);
    syncMonthTransactions(nextTransactions);
    onReconcileTransaction(tx, null);
  };

  return (
    <div className="p-4 space-y-4">
      {/* Bloque Superior Oscuro: Total de Ingresos y Formulario de Carga */}
      <div className="bg-slate-900 text-white p-3.5 rounded-2xl shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] uppercase text-slate-400 font-semibold">
              Ingreso del Período
            </span>
            <div className="flex items-baseline gap-2 mt-0.5">
              <p className="text-lg font-extrabold text-emerald-400">{formatUSD(monthData.incomeUSD)}</p>
              <span className="text-xs text-slate-400">
                {formatVES(convertAmount(monthData.incomeUSD, 'USD', 'VES', rate))}
              </span>
            </div>
          </div>
          <span className="text-[11px] font-bold bg-slate-800 text-emerald-300 px-2.5 py-1 rounded-full">
            {incomeCount} {incomeCount === 1 ? 'ingreso' : 'ingresos'}
          </span>
        </div>

        {!isReadOnly && (
          <form onSubmit={handleAddIncome} className="space-y-2 pt-2 border-t border-slate-800">
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Concepto (Ej. Sueldo, Venta)"
                value={incomeConcept}
                onChange={(e) => setIncomeConcept(e.target.value)}
                className="flex-1 min-w-0 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white placeholder:text-slate-400 focus:outline-none focus:border-emerald-500"
              />
              <div className="flex items-center bg-slate-800 border border-slate-700 rounded-xl overflow-hidden">
                <button
                  type="button"
                  onClick={() => setIncomeCurrency((prev) => (prev === 'USD' ? 'VES' : 'USD'))}
                  className="px-2.5 py-2 bg-slate-700 text-xs font-bold text-emerald-300"
                >
                  {incomeCurrency === 'USD' ? '$' : 'Bs'}
                </button>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={incomeAmount}
                  onChange={(e) => setIncomeAmount(e.target.value)}
                  className="w-24 px-2 py-2 text-xs font-semibold text-white bg-transparent focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <select
                value={incomeAccountId}
                onChange={(e) => setIncomeAccountId(e.target.value)}
                className="flex-1 min-w-0 bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2 text-xs text-white focus:outline-none"
              >
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    Banco: {acc.name} ({acc.currency})
                  </option>
                ))}
              </select>

              <button
                type="submit"
                className="inline-flex items-center gap-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold px-3 py-2 rounded-xl shrink-0"
              >
                <Plus className="w-3.5 h-3.5"/> Sumar
              </button>
            </div>

            {numericIncome > 0 && (
              <p className="text-[11px] text-slate-400">
                Equivalente a tasa actual (Bs. {Number(rate).toFixed(2)}):{' '}
                <strong className="text-slate-200">
                  {incomeCurrency === 'USD' ? formatVES(previewIncomeVES) : formatUSD(previewIncomeUSD)}
                </strong>
              </p>
            )}
          </form>
        )}
      </div>

      {/* Topes Asignados vs Ejecutado por Bloque */}
      <div className="grid grid-cols-2 gap-2.5">
        {Object.values(BLOCKS_META).map((blk) => {
          const cap = budgetEval.capsByBlock[blk.id];
          const spent = execSummary.executedByBlock[blk.id];
          const remaining = round(cap - spent);
          const isSelected = selectedBlock === blk.id;

          return (
            <button
              key={blk.id}
              onClick={() => setSelectedBlock(blk.id)}
              className={`p-3 rounded-2xl border-2 text-left transition-all ${
                isSelected ? `${blk.lightClass} ${blk.activeBorder}` : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold">{blk.shortLabel}</span>
                <span className="text-[10px] font-semibold text-slate-500">Tope {formatUSD(cap)}</span>
              </div>
              <p className={`text-xs font-extrabold mt-1 ${remaining < 0 ? 'text-rose-600' : 'text-slate-900'}`}>
                Disp: {formatUSD(remaining)}
              </p>
              <p className="text-[10px] text-slate-500">Ejecutado: {formatUSD(spent)}</p>
            </button>
          );
        })}
      </div>

      {/* Formulario de Registro de Gasto / Movimiento */}
      {!isReadOnly && (
        <form onSubmit={handleAddTransaction} className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2.5 shadow-xs">
          <p className="text-xs font-bold text-slate-800">
            Nuevo movimiento en {BLOCKS_META[selectedBlock].label}
          </p>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Concepto"
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              className="flex-1 min-w-0 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs"
            />
            <div className="flex items-center bg-slate-50 border border-slate-300 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setCurrency((prev) => (prev === 'VES' ? 'USD' : 'VES'))}
                className="px-2.5 py-2 bg-slate-200 text-xs font-bold"
              >
                {currency === 'USD' ? '$' : 'Bs'}
              </button>
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-24 px-2 py-2 text-xs font-semibold bg-transparent focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-medium"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({acc.currency})
                </option>
              ))}
            </select>

            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-medium"
            >
              {PAYMENT_METHODS.map((pm) => (
                <option key={pm.id} value={pm.id}>
                  {pm.label} ({(pm.feeRate * 100).toFixed(2)}%)
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <div className="text-[11px] text-slate-600">
              <span>
                Comisión ({feeInfo.ratePercent}%):{' '}
                <strong>{currency === 'VES' ? formatVES(feeInfo.fee) : formatUSD(feeInfo.fee)}</strong>
              </span>
              <span className="block text-slate-500">
                Total a descontar: <strong>{formatUSD(previewTotalUSD)}</strong>
              </span>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl"
            >
              <Plus className="w-3.5 h-3.5"/> Registrar
            </button>
          </div>
        </form>
      )}

      {/* Lista Unificada en Cascada (Ingresos resaltados en formato oscuro + Movimientos de bloques) */}
      <div className="space-y-2">
        <h3 className="text-xs font-bold text-slate-600 uppercase px-1">
          Movimientos ({transactions.length})
        </h3>

        {transactions.length === 0 ? (
          <p className="text-center text-xs text-slate-400 py-6 bg-white rounded-2xl border border-dashed border-slate-200">
            Sin movimientos registrados en este mes.
          </p>
        ) : (
          transactions.map((tx) => {
            const isIncome = (tx.kind || 'expense') === 'income';
            const acc = accounts.find((a) => a.id === tx.accountId);
            const isEditing = editingTxId === tx.id;
            const historicalRate = tx.rateAtTx || rate;

            const cardClasses = isIncome
              ? 'bg-slate-900 text-white p-3 rounded-2xl border border-slate-800 shadow-md'
              : 'bg-white p-3 rounded-xl border border-slate-200 shadow-2xs';

            return (
              <div key={tx.id} className={cardClasses}>
                {isEditing ? (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={txDraft.concept}
                        onChange={(e) => setTxDraft({ ...txDraft, concept: e.target.value })}
                        className={`flex-1 rounded-lg px-2 py-1 text-xs border ${
                          isIncome
                            ? 'bg-slate-800 border-slate-700 text-white'
                            : 'bg-slate-50 border-slate-300 text-slate-900'
                        }`}
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={txDraft.amountNative}
                        onChange={(e) => setTxDraft({ ...txDraft, amountNative: e.target.value })}
                        className={`w-24 rounded-lg px-2 py-1 text-xs font-bold border ${
                          isIncome
                            ? 'bg-slate-800 border-slate-700 text-white'
                            : 'bg-slate-50 border-slate-300 text-slate-900'
                        }`}
                      />
                    </div>

                    {!isIncome && (
                      <div className="grid grid-cols-2 gap-1.5">
                        <select
                          value={txDraft.block}
                          onChange={(e) => setTxDraft({ ...txDraft, block: e.target.value })}
                          className="bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-xs"
                        >
                          {Object.values(BLOCKS_META).map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.shortLabel}
                            </option>
                          ))}
                        </select>
                        <select
                          value={txDraft.accountId}
                          onChange={(e) => setTxDraft({ ...txDraft, accountId: e.target.value })}
                          className="bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-xs"
                        >
                          {accounts.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {isIncome ? (
                      <select
                        value={txDraft.accountId}
                        onChange={(e) => setTxDraft({ ...txDraft, accountId: e.target.value })}
                        className="w-full bg-slate-800 border border-slate-700 text-white rounded-lg px-2 py-1 text-xs"
                      >
                        {accounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <select
                        value={txDraft.paymentMethod}
                        onChange={(e) => setTxDraft({ ...txDraft, paymentMethod: e.target.value })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-xs"
                      >
                        {PAYMENT_METHODS.map((pm) => (
                          <option key={pm.id} value={pm.id}>
                            {pm.label}
                          </option>
                        ))}
                      </select>
                    )}

                    <button
                      onClick={() => saveEditTx(tx)}
                      className="inline-flex items-center gap-1 bg-emerald-500 text-slate-950 text-xs font-bold px-3 py-1 rounded-lg"
                    >
                      <Check className="w-3 h-3"/> Conciliar y Guardar
                    </button>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1" onClick={() => startEditTx(tx)}>
                      <div className="flex items-center gap-1.5">
                        {isIncome ? (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                            <ArrowDownLeft className="w-3 h-3"/> Ingreso
                          </span>
                        ) : (
                          <span
                            className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${
                              BLOCKS_META[tx.block]?.lightClass || ''
                            }`}
                          >
                            {BLOCKS_META[tx.block]?.shortLabel || 'Bloque'}
                          </span>
                        )}
                        <p className={`text-xs font-bold truncate ${isIncome ? 'text-white' : 'text-slate-900'}`}>
                          {tx.concept}
                        </p>
                      </div>

                      <p className={`text-[11px] mt-1 ${isIncome ? 'text-slate-400' : 'text-slate-500'}`}>
                        {acc?.name || 'Cuenta'}
                        {!isIncome &&
                          ` • ${PAYMENT_METHODS.find((m) => m.id === tx.paymentMethod)?.label || ''}`}
                      </p>

                      <p className={`text-[10px] ${isIncome ? 'text-slate-400' : 'text-slate-400'}`}>
                        {tx.date} • Tasa: Bs. {Number(historicalRate).toFixed(2)}
                      </p>

                      {!isIncome && tx.feeNative > 0 && (
                        <p className="text-[10px] text-amber-700 font-medium">
                          Comisión: {tx.currency === 'VES' ? formatVES(tx.feeNative) : formatUSD(tx.feeNative)}
                        </p>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className={`text-xs font-extrabold ${
                          isIncome ? 'text-emerald-400' : 'text-slate-900'
                        }`}
                      >
                        {isIncome ? `+${formatUSD(tx.amountUSD)}` : formatUSD(tx.totalDebitUSD)}
                      </p>
                      <p className={`text-[11px] ${isIncome ? 'text-slate-300' : 'text-slate-500'}`}>
                        {tx.currency === 'VES'
                          ? formatVES(tx.totalDebitNative)
                          : formatVES(convertAmount(tx.totalDebitUSD, 'USD', 'VES', historicalRate))}
                      </p>
                      {!isReadOnly && (
                        <div className="flex items-center justify-end gap-2 mt-1">
                          <button
                            onClick={() => startEditTx(tx)}
                            className={isIncome ? 'text-slate-400 hover:text-emerald-300' : 'text-slate-400 hover:text-indigo-600'}
                          >
                            <Edit2 className="w-3.5 h-3.5"/>
                          </button>
                          <button
                            onClick={() => deleteTx(tx)}
                            className={isIncome ? 'text-slate-400 hover:text-rose-400' : 'text-slate-400 hover:text-rose-600'}
                          >
                            <Trash2 className="w-3.5 h-3.5"/>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
