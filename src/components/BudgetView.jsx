import React, { useState } from 'react';
import { Plus, Trash2, AlertTriangle, Edit2, Check } from 'lucide-react';
import { BLOCKS_META, FREQUENCIES, TERM_OPTIONS } from '../data/initialState';
import {
  formatUSD,
  formatVES,
  convertAmount,
  calculateProration,
  evaluateBudget,
  round,
} from '../utils/financeEngine';

export default function BudgetView({
  frequency,
  onChangeFrequency,
  monthData,
  onUpdateMonth,
  rate,
  isReadOnly,
}) {
  const [selectedBlock, setSelectedBlock] = useState('fijos');
  const [concept, setConcept] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [termMonths, setTermMonths] = useState(12);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({ concept: '', amountUSD: '', termMonths: 12 });

  const evaluation = evaluateBudget(monthData.budgetItems, frequency, monthData.incomeUSD);
  const isProrated = BLOCKS_META[selectedBlock].hasProration;

  const numericAmount = parseFloat(amount) || 0;
  const amountInUSD = convertAmount(numericAmount, currency, 'USD', rate);
  const amountInVES = convertAmount(numericAmount, currency, 'VES', rate);
  const prorationPreview = isProrated
    ? calculateProration(amountInUSD, termMonths, frequency)
    : { periodicAmountUSD: amountInUSD, totalPeriods: 1, unitLabel: FREQUENCIES[frequency].shortUnit };

  const handleAddItem = (e) => {
    e.preventDefault();
    if (isReadOnly || !concept.trim() || amountInUSD <= 0) return;

    const newItem = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      block: selectedBlock,
      concept: concept.trim(),
      amountUSD: isProrated ? prorationPreview.periodicAmountUSD : amountInUSD,
      totalAmountUSD: isProrated ? amountInUSD : amountInUSD,
      termMonths: isProrated ? Number(termMonths) : 1,
    };

    onUpdateMonth({
      ...monthData,
      budgetItems: [newItem, ...monthData.budgetItems],
    });

    setConcept('');
    setAmount('');
  };

  const startEdit = (item) => {
    if (isReadOnly) return;
    setEditingId(item.id);
    setEditDraft({
      concept: item.concept,
      amountUSD: String(item.totalAmountUSD ?? item.amountUSD),
      termMonths: item.termMonths || 12,
    });
  };

  const saveEdit = (id) => {
    const parsedAmount = round(parseFloat(editDraft.amountUSD));
    if (!editDraft.concept.trim() || parsedAmount <= 0) return;

    const updatedItems = monthData.budgetItems.map((item) => {
      if (item.id !== id) return item;
      const prorated = calculateProration(parsedAmount, editDraft.termMonths, frequency);
      const needsProration = item.block === 'deudas' || item.block === 'ahorros';
      return {
        ...item,
        concept: editDraft.concept.trim(),
        totalAmountUSD: parsedAmount,
        termMonths: needsProration ? Number(editDraft.termMonths) : 1,
        amountUSD: needsProration ? prorated.periodicAmountUSD : parsedAmount,
      };
    });

    onUpdateMonth({ ...monthData, budgetItems: updatedItems });
    setEditingId(null);
  };

  const deleteItem = (id) => {
    if (isReadOnly) return;
    onUpdateMonth({
      ...monthData,
      budgetItems: monthData.budgetItems.filter((item) => item.id !== id),
    });
  };

  const blockItems = evaluation.enrichedItems.filter((item) => item.block === selectedBlock);

  return (
    <div className="p-4 space-y-4">
      <div className="bg-slate-200 p-1 rounded-xl grid grid-cols-3 gap-1">
        {Object.values(FREQUENCIES).map((freq) => (
          <button
            key={freq.id}
            disabled={isReadOnly}
            onClick={() => onChangeFrequency(freq.id)}
            className={`py-2 rounded-lg text-xs font-bold transition-colors ${
              frequency === freq.id
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {freq.label}
          </button>
        ))}
      </div>

      {evaluation.exceedsIncome && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-800">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <p className="font-bold">
              Presupuesto supera tu ingreso en {formatUSD(evaluation.excessUSD)}
            </p>
            <p className="text-rose-700 mt-0.5">
              Ajusta montos o amplía plazos en Deudas y Ahorros para equilibrar el período.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        {Object.values(BLOCKS_META).map((blk) => {
          const isSelected = selectedBlock === blk.id;
          const pct = evaluation.percentages[blk.id];
          const amountUSD = evaluation.totalsByBlock[blk.id];

          return (
            <button
              key={blk.id}
              onClick={() => setSelectedBlock(blk.id)}
              className={`p-3 rounded-2xl border-2 text-left transition-all ${
                isSelected ? `${blk.lightClass} ${blk.activeBorder}` : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold">{blk.shortLabel}</span>
                <span className="text-[11px] font-extrabold bg-white/90 text-slate-800 px-2 py-0.5 rounded-full border border-slate-200">
                  {pct.toFixed(1)}%
                </span>
              </div>
              <p className="text-sm font-extrabold text-slate-900 mt-1.5">{formatUSD(amountUSD)}</p>
              <p className="text-[11px] text-slate-500">
                {formatVES(convertAmount(amountUSD, 'USD', 'VES', rate))}
              </p>
            </button>
          );
        })}
      </div>

      {!isReadOnly && (
        <form onSubmit={handleAddItem} className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2.5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">
              Agregar a {BLOCKS_META[selectedBlock].label}
            </span>
            {isProrated && (
              <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">
                Prorrateo {FREQUENCIES[frequency].label}
              </span>
            )}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder={isProrated ? 'Ej. Préstamo / Meta' : 'Concepto'}
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              className="flex-1 min-w-0 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-500"
            />
            <div className="flex items-center bg-slate-50 border border-slate-300 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setCurrency((prev) => (prev === 'USD' ? 'VES' : 'USD'))}
                className="px-2.5 py-2 bg-slate-200 text-xs font-bold text-slate-800"
              >
                {currency === 'USD' ? '$' : 'Bs'}
              </button>
              <input
                type="number"
                step="0.01"
                placeholder={isProrated ? 'Total' : 'Monto'}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-24 px-2 py-2 text-xs font-semibold bg-transparent focus:outline-none"
              />
            </div>
          </div>

          {isProrated && (
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-slate-600">Plazo objetivo:</label>
              <select
                value={termMonths}
                onChange={(e) => setTermMonths(Number(e.target.value))}
                className="bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-semibold"
              >
                {TERM_OPTIONS.map((opt) => (
                  <option key={opt.months} value={opt.months}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <div className="text-[11px] text-slate-500">
              {numericAmount > 0 ? (
                isProrated ? (
                  <span>
                    Aporte: <strong className="text-slate-900">{formatUSD(prorationPreview.periodicAmountUSD)}</strong>/
                    {prorationPreview.unitLabel} ({prorationPreview.totalPeriods} períodos)
                  </span>
                ) : (
                  <span>
                    Equiv:{' '}
                    <strong className="text-slate-800">
                      {currency === 'USD' ? formatVES(amountInVES) : formatUSD(amountInUSD)}
                    </strong>
                  </span>
                )
              ) : (
                <span>Ingresa un monto para calcular</span>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl"
            >
              <Plus className="w-3.5 h-3.5" /> Añadir
            </button>
          </div>
        </form>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-xs font-bold text-slate-600 uppercase">
            Partidas ({blockItems.length})
          </h3>
          <span className="text-xs font-extrabold text-slate-900">
            {formatUSD(evaluation.totalsByBlock[selectedBlock])}
          </span>
        </div>

        {blockItems.length === 0 ? (
          <p className="text-center text-xs text-slate-400 py-6 bg-white rounded-2xl border border-dashed border-slate-200">
            No hay partidas registradas en este bloque.
          </p>
        ) : (
          blockItems.map((item) => {
            const isEditing = editingId === item.id;
            const proratedItem = item.block === 'deudas' || item.block === 'ahorros';

            return (
              <div
                key={item.id}
                className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs flex items-center justify-between gap-2"
              >
                {isEditing ? (
                  <div className="flex-1 space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editDraft.concept}
                        onChange={(e) => setEditDraft({ ...editDraft, concept: e.target.value })}
                        className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-xs"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={editDraft.amountUSD}
                        onChange={(e) => setEditDraft({ ...editDraft, amountUSD: e.target.value })}
                        className="w-24 bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-xs font-bold"
                      />
                    </div>
                    {proratedItem && (
                      <select
                        value={editDraft.termMonths}
                        onChange={(e) => setEditDraft({ ...editDraft, termMonths: Number(e.target.value) })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-xs"
                      >
                        {TERM_OPTIONS.map((opt) => (
                          <option key={opt.months} value={opt.months}>
                            Plazo: {opt.label}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      onClick={() => saveEdit(item.id)}
                      className="inline-flex items-center gap-1 bg-emerald-600 text-white text-xs font-bold px-3 py-1 rounded-lg"
                    >
                      <Check className="w-3 h-3" /> Guardar
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="min-w-0 flex-1" onClick={() => startEdit(item)}>
                      <p className="text-xs font-bold text-slate-900 truncate">{item.concept}</p>
                      {proratedItem ? (
                        <p className="text-[11px] text-slate-500">
                          Total: {formatUSD(item.totalAmountUSD)} • {item.totalPeriods} cuotas ({item.termMonths}m)
                        </p>
                      ) : (
                        <p className="text-[11px] text-slate-500">
                          {formatVES(convertAmount(item.effectiveAmountUSD, 'USD', 'VES', rate))}
                        </p>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-xs font-extrabold text-slate-900">
                        {formatUSD(item.effectiveAmountUSD)}
                        {proratedItem && (
                          <span className="text-[10px] font-normal text-slate-500">
                            /{FREQUENCIES[frequency].shortUnit}
                          </span>
                        )}
                      </p>
                      {!isReadOnly && (
                        <div className="flex items-center justify-end gap-2 mt-1">
                          <button onClick={() => startEdit(item)} className="text-slate-400 hover:text-indigo-600">
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button onClick={() => deleteItem(item.id)} className="text-slate-400 hover:text-rose-600">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
