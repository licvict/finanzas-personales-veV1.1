export const MONTHS = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

export const FREQUENCIES = {
  semanal: { id: 'semanal', label: 'Semanal', periodsPerYear: 52, shortUnit: 'sem' },
  quincenal: { id: 'quincenal', label: 'Quincenal', periodsPerYear: 26, shortUnit: 'quinc' },
  mensual: { id: 'mensual', label: 'Mensual', periodsPerYear: 12, shortUnit: 'mes' },
};

export const TERM_OPTIONS = [
  { months: 3, label: '3 Meses' },
  { months: 6, label: '6 Meses' },
  { months: 12, label: '12 Meses (1 año)' },
  { months: 24, label: '24 Meses (2 años)' },
];

export const BLOCKS_META = {
  fijos: {
    id: 'fijos',
    label: 'Gastos Fijos',
    shortLabel: 'Fijos',
    barClass: 'bg-indigo-600',
    lightClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    activeBorder: 'border-indigo-600',
    hasProration: false,
  },
  variables: {
    id: 'variables',
    label: 'Gastos Variables',
    shortLabel: 'Variables',
    barClass: 'bg-amber-500',
    lightClass: 'bg-amber-50 text-amber-700 border-amber-200',
    activeBorder: 'border-amber-500',
    hasProration: false,
  },
  deudas: {
    id: 'deudas',
    label: 'Deudas',
    shortLabel: 'Deudas',
    barClass: 'bg-rose-600',
    lightClass: 'bg-rose-50 text-rose-700 border-rose-200',
    activeBorder: 'border-rose-600',
    hasProration: true,
  },
  ahorros: {
    id: 'ahorros',
    label: 'Metas de Ahorro',
    shortLabel: 'Ahorros',
    barClass: 'bg-emerald-600',
    lightClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    activeBorder: 'border-emerald-600',
    hasProration: true,
  },
};

export const PAYMENT_METHODS = [
  { id: 'pago_movil', label: 'Pago Móvil', feeRate: 0.003 },
  { id: 'transf_inter', label: 'Transf. Otros Bancos', feeRate: 0.003 },
  { id: 'transf_mismo', label: 'Transf. Mismo Banco', feeRate: 0.0 },
  { id: 'punto', label: 'Punto de Venta / Biopago', feeRate: 0.0 },
  { id: 'efectivo_zelle', label: 'Efectivo / Zelle / Divisas', feeRate: 0.0 },
];

export const INITIAL_ACCOUNTS = [
  { id: 'acc_bdv', name: 'Banco de Venezuela (0102)', currency: 'VES', balance: 28500.0 },
  { id: 'acc_banesco', name: 'Banesco (0134)', currency: 'VES', balance: 19200.0 },
  { id: 'acc_mercantil', name: 'Mercantil (0105)', currency: 'VES', balance: 12400.0 },
  { id: 'acc_usd_cash', name: 'Efectivo USD / Zelle', currency: 'USD', balance: 450.0 },
];

export const INITIAL_BUDGET_SEED = [
  { id: 'b1', block: 'fijos', concept: 'Alquiler / Condominio', amountUSD: 140, totalAmountUSD: 140, termMonths: 1 },
  { id: 'b2', block: 'fijos', concept: 'Internet Fibra y Telefonía', amountUSD: 35, totalAmountUSD: 35, termMonths: 1 },
  { id: 'b3', block: 'variables', concept: 'Supermercado y Alimentos', amountUSD: 160, totalAmountUSD: 160, termMonths: 1 },
  { id: 'b4', block: 'variables', concept: 'Gastos Hormiga', amountUSD: 40, totalAmountUSD: 40, termMonths: 1 },
  { id: 'b5', block: 'deudas', concept: 'Financiamiento Equipo', totalAmountUSD: 600, termMonths: 6, amountUSD: 46.15 },
  { id: 'b6', block: 'ahorros', concept: 'Fondo de Emergencia', totalAmountUSD: 850, termMonths: 12, amountUSD: 32.69 },
];

export const createEmptyMonthData = (carryOverItems = []) => ({
  incomeUSD: 600.0,
  budgetItems: carryOverItems.map((item, idx) => ({
    ...item,
    id: `${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
  })),
  transactions: [],
});
