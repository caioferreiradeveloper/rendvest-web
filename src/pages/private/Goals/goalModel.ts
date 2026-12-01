export const goalTypes = {
  purchase: { label: 'Compra planejada', source: 'Valor separado para esta compra, informado por você.' },
  savings: { label: 'Dinheiro guardado', source: 'Saldo positivo em Ganhos e gastos, mais o valor que você guarda fora do sistema.' },
  emergency: { label: 'Reserva de emergência', source: 'Saldo da reserva informado por você.' },
  invested: { label: 'Total investido', source: 'Aportes em FIIs da carteira mais aplicações de outras classes informadas por você.' },
  dividends: { label: 'Dividendos no mês', source: 'Entradas do mês em Ganhos e gastos com a categoria Dividendos, Proventos ou Rendimentos de FIIs.' },
  stocks: { label: 'Ações', source: 'Valor aplicado em ações informado por você.' },
  fiis: { label: 'Fundos imobiliários', source: 'Aportes registrados em Meus investimentos, mais os aportes em FIIs feitos fora do sistema.' },
  fixedIncome: { label: 'Renda fixa', source: 'Valor aplicado em renda fixa informado por você.' },
  other: { label: 'Outro objetivo', source: 'Valor acumulado informado por você.' },
} as const;

export type GoalType = keyof typeof goalTypes;

export interface Goal {
  id: string;
  name: string;
  type: GoalType;
  target: number;
  manualAmount: number;
  deadline: string;
  budget: number | null;
}

export type Metric = 'savings' | 'fiis' | 'dividends';
export type MetricState = { status: 'loading' | 'error' } | { status: 'ready'; amount: number };

export function goalMetric(type: GoalType): Metric | null {
  if (type === 'invested') return 'fiis';
  if (type === 'savings' || type === 'fiis' || type === 'dividends') return type;
  return null;
}

export function hasManualAmount(type: GoalType) {
  return type !== 'dividends';
}

export function goalAmountLabel(type: GoalType) {
  if (type === 'invested') return 'Investido fora de FIIs (R$)';
  if (type === 'fiis') return 'Aportes em FIIs fora do sistema (R$)';
  if (type === 'savings') return 'Valor guardado fora do sistema (R$)';
  return 'Valor acumulado (R$)';
}

export function allowsPlan(type: GoalType) {
  return type !== 'dividends';
}

export function todayInBrazil() {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(new Date());
}

export function monthsUntil(today: string, deadline: string) {
  const [year, month, day] = today.split('-').map(Number);
  const [endYear, endMonth, endDay] = deadline.split('-').map(Number);
  const lastDay = new Date(Date.UTC(endYear, endMonth, 0)).getUTCDate();
  const months = (endYear - year) * 12 + endMonth - month;
  return Math.max(0, months - Number(endDay < Math.min(day, lastDay)));
}
