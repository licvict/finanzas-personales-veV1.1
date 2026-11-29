import React, { useState } from 'react';
import { Calendar, Plus, CheckCircle2, Trash2 } from 'lucide-react';
import { formatVES, round } from '../utils/financeEngine';

export default function RatesView({
  rateHistory = [],
  currentRate,
  onAddRate,
  onSelectRate,
  onDeleteRate,
}) {
  const todayISO = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(todayISO);
  const [value, setValue] = useState('');
  const [note, setNote] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    const parsed = parseFloat(value);
    if (!date || Number.isNaN(parsed) || parsed <= 0) return;

    const entry = {
      id: `rate_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      date,
      value: round(parsed),
      note: note.trim() || 'Tasa BCV registrada',
    };

    onAddRate(entry);
    setValue('');
    setNote('');
  };

  return (
    <div className="p-4 space-y-4">
      <div className="bg-slate-900 text-white p-4 rounded-2xl shadow-md">
        <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
          Tasa Activa para Nuevos Movimientos
        </p>
        <p className="text-2xl font-extrabold text-emerald-400 mt-1">
          {formatVES(currentRate)} / $
        </p>
        <p className="text-[11px] text-slate-400 mt-1">
          Los movimientos ya registrados conservan la tasa de su fecha y no cambian al agregar nuevas tasas.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2.5 shadow-xs">
        <p className="text-xs font-bold text-slate-800">Registrar Nueva Tasa BCV</p>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] font-semibold text-slate-500 block mb-1">Fecha</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-medium"
            />
          </div>
          <div>
            <label className="text-[10px] font-semibold text-slate-500 block mb-1">Tasa (Bs.)</label>
            <input
              type="number"
              step="0.01"
              placeholder="0.00"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-bold"
            />
          </div>
        </div>

        <input
          type="text"
          placeholder="Nota opcional (Ej. Cierre del día / Quincena)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs"
        />

        <button
          type="submit"
          className="w-full inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2.5 rounded-xl"
        >
          <Plus className="w-4 h-4"/> Guardar Tasa en Registro
        </button>
      </form>

      <div className="space-y-2">
        <h3 className="text-xs font-bold text-slate-600 uppercase px-1">
          Historial de Tasas ({rateHistory.length})
        </h3>

        {rateHistory.map((item) => {
          const isCurrent = round(item.value) === round(currentRate);
          return (
            <div
              key={item.id}
              className="bg-white p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-500 shrink-0"/>
                  <span className="text-xs font-bold text-slate-900">{item.date}</span>
                  {isCurrent && (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">
                      <CheckCircle2 className="w-2.5 h-2.5"/> Activa
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">{item.note}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onSelectRate(item.value)}
                  className="text-right"
                >
                  <span className="text-xs font-extrabold text-slate-900 block">
                    {formatVES(item.value)}
                  </span>
                  <span className="text-[10px] text-emerald-600 font-semibold">Usar tasa</span>
                </button>

                {rateHistory.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onDeleteRate(item.id)}
                    className="text-slate-400 hover:text-rose-600 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5"/>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
