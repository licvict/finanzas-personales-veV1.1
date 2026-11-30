import { FREQUENCIES, PAYMENT_METHODS } from '../data/initialState';

// Redondeo con precisión de céntimos usando enteros para evitar errores de punto flotante
export const round = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
};

const addCents = (a, b) => {
  const centsA = Math.round((Number(a) || 0) * 100);
  const centsB = Math.round((Number(b) || 0) * 100);
  return (centsA + centsB) / 100;
};

const subCents = (a, b) => {
  const centsA = Math.round((Number(a) || 0) * 100);
  const centsB = Math.round((Number(b) || 0) * 100);
  return (centsA - centsB) / 100;
};

export const formatUSD = (amount) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(round(amount));

export const formatVES = (amount) =>
  `Bs. ${new Intl.NumberFormat('es-VE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(round(amount))}`;

// Conversión bidireccional usando Tasa BCV (Bs. por $1)
export const convertAmount = (amount, fromCurrency, toCurrency, rate) => {
  const cleanAmount = Number(amount) || 0;
  const cleanRate = Number(rate) || 0;
  if (fromCurrency === toCurrency) return round(cleanAmount);
  if (cleanRate <= 0) return 0;

  if (fromCurrency === 'USD' && toCurrency === 'VES') {
    return round(cleanAmount * cleanRate);
  }
  if (fromCurrency === 'VES' && toCurrency === 'USD') {
    return round(cleanAmount / cleanRate);
  }
  return 0;
};

// Prorrateo automático de Deudas y Metas de Ahorro según plazo (meses) y frecuencia (52 / 26 / 12)
export const calculateProration = (totalAmountUSD, termMonths, frequencyKey) => {
  const freq = FREQUENCIES[frequencyKey] || FREQUENCIES.quincenal;
  const months = Math.max(1, Number(termMonths) || 1);
  const totalPeriods = Math.max(1, Math.round((months / 12) * freq.periodsPerYear));
  const periodicAmountUSD = round((Number(totalAmountUSD) || 0) / totalPeriods);

  return {
    totalPeriods,
    periodicAmountUSD,
    unitLabel: freq.shortUnit,
  };
};

// Cálculo de comisión bancaria venezolana
export const calculateFeeDetails = (amount, paymentMethodId) => {
  const method = PAYMENT_METHODS.find((m) => m.id === paymentMethodId) || PAYMENT_METHODS[3];
  const cleanAmount = Number(amount) || 0;
  const feeCents = Math.round(cleanAmount * 100 * method.feeRate);
  const baseCents = Math.round(cleanAmount * 100);
  const fee = feeCents / 100;
  const totalDebit = (baseCents + feeCents) / 100;

  return {
    ratePercent: round(method.feeRate * 100),
    fee,
    totalDebit,
    methodLabel: method.label,
  };
};

// Evalúa montos por bloque, ponderación porcentual (%) y alerta frente al ingreso
export const evaluateBudget = (budgetItems, frequencyKey, incomeUSD) => {
  const totalsByBlock = { fijos: 0, variables: 0, deudas: 0, ahorros: 0 };

  const enrichedItems = (budgetItems || []).map((item) => {
    if (item.block === 'deudas' || item.block === 'ahorros') {
      const totalGoal = Number(item.totalAmountUSD ?? item.amountUSD) || 0;
      const term = Number(item.termMonths) || 12;
      const proration = calculateProration(totalGoal, term, frequencyKey);
      totalsByBlock[item.block] = addCents(totalsByBlock[item.block], proration.periodicAmountUSD);

      return {
        ...item,
        totalAmountUSD: round(totalGoal),
        termMonths: term,
        effectiveAmountUSD: proration.periodicAmountUSD,
        totalPeriods: proration.totalPeriods,
      };
    }

    const baseUSD = round(item.amountUSD);
    totalsByBlock[item.block] = addCents(totalsByBlock[item.block], baseUSD);

    return {
      ...item,
      effectiveAmountUSD: baseUSD,
      totalPeriods: 1,
    };
  });

  const totalBudgetedUSD = round(
    totalsByBlock.fijos + totalsByBlock.variables + totalsByBlock.deudas + totalsByBlock.ahorros
  );

  const percentages = {
    fijos: totalBudgetedUSD > 0 ? round((totalsByBlock.fijos / totalBudgetedUSD) * 100) : 0,
    variables: totalBudgetedUSD > 0 ? round((totalsByBlock.variables / totalBudgetedUSD) * 100) : 0,
    deudas: totalBudgetedUSD > 0 ? round((totalsByBlock.deudas / totalBudgetedUSD) * 100) : 0,
    ahorros: totalBudgetedUSD > 0 ? round((totalsByBlock.ahorros / totalBudgetedUSD) * 100) : 0,
  };

  const cleanIncome = round(incomeUSD);
  const capsByBlock = {
    fijos: cleanIncome > 0 ? round((cleanIncome * percentages.fijos) / 100) : totalsByBlock.fijos,
    variables: cleanIncome > 0 ? round((cleanIncome * percentages.variables) / 100) : totalsByBlock.variables,
    deudas: cleanIncome > 0 ? round((cleanIncome * percentages.deudas) / 100) : totalsByBlock.deudas,
    ahorros: cleanIncome > 0 ? round((cleanIncome * percentages.ahorros) / 100) : totalsByBlock.ahorros,
  };

  const exceedsIncome = cleanIncome > 0 && totalBudgetedUSD > cleanIncome;
  const excessUSD = exceedsIncome ? subCents(totalBudgetedUSD, cleanIncome) : 0;

  return {
    enrichedItems,
    totalsByBlock,
    totalBudgetedUSD,
    percentages,
    capsByBlock,
    exceedsIncome,
    excessUSD,
  };
};

// Resumen ejecutado por bloque (excluyendo movimientos tipo ingreso)
export const computeExecutionSummary = (transactions = []) => {
  const executedByBlock = { fijos: 0, variables: 0, deudas: 0, ahorros: 0 };
  const principalByBlock = { fijos: 0, variables: 0, deudas: 0, ahorros: 0 };
  let totalFeesUSD = 0;

  transactions.forEach((tx) => {
    if (tx.kind === 'income') return;
    if (executedByBlock[tx.block] !== undefined) {
      executedByBlock[tx.block] = addCents(executedByBlock[tx.block], tx.totalDebitUSD);
      principalByBlock[tx.block] = addCents(principalByBlock[tx.block], tx.amountUSD);
    }
    totalFeesUSD = addCents(totalFeesUSD, tx.feeUSD || 0);
  });

  const totalExecutedUSD = round(
    executedByBlock.fijos + executedByBlock.variables + executedByBlock.deudas + executedByBlock.ahorros
  );

  return {
    executedByBlock,
    principalByBlock,
    totalExecutedUSD,
    totalFeesUSD,
  };
};

// Concilia saldos de cuentas bancarias al crear, editar o eliminar un movimiento (gasto o ingreso)
export const reconcileAccounts = (accounts, oldTx, newTx, rate) => {
  return accounts.map((acc) => {
    let updatedBalance = round(acc.balance);

    if (oldTx && oldTx.accountId === acc.id) {
      const oldAmount =
        acc.currency === oldTx.currency
          ? oldTx.totalDebitNative
          : convertAmount(oldTx.totalDebitUSD, 'USD', acc.currency, rate);
      updatedBalance = oldTx.kind === 'income'
        ? subCents(updatedBalance, oldAmount)
        : addCents(updatedBalance, oldAmount);
    }

    if (newTx && newTx.accountId === acc.id) {
      const newAmount =
        acc.currency === newTx.currency
          ? newTx.totalDebitNative
          : convertAmount(newTx.totalDebitUSD, 'USD', acc.currency, rate);
      updatedBalance = newTx.kind === 'income'
        ? addCents(updatedBalance, newAmount)
        : subCents(updatedBalance, newAmount);
    }

    return {
      ...acc,
      balance: updatedBalance,
    };
  });
};
