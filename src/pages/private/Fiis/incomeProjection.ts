import type { Investment } from '@services/investments/investmentService';
import { readAmount, type Payment } from './fundData';

const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' });
const monthLabel = new Intl.DateTimeFormat('pt-BR', { month: 'short', year: 'numeric', timeZone: 'UTC' });

export function currentFundDate() {
  return localDate.format(new Date());
}

export function shiftFundMonth(month: string, offset: number) {
  const [year, number] = month.split('-').map(Number);
  return new Date(Date.UTC(year, number - 1 + offset, 1)).toISOString().slice(0, 7);
}

export function formatFundMonth(month: string) {
  return monthLabel.format(new Date(`${month}-01T00:00:00Z`));
}

export interface IncomeProjection {
  amount: string;
  basis: 'announced' | 'estimated';
}

export function projectFundIncome(
  lots: readonly Investment[], payments: readonly Payment[], month: string, today: string,
): IncomeProjection | null {
  const pricedPayments = payments.flatMap((payment) => {
    const amount = readAmount(payment.value_per_share);
    if (!payment.payment_date || amount === null || amount <= 0) return [];
    return [{ amount, paymentDate: payment.payment_date.slice(0, 10), recordDate: payment.record_date?.slice(0, 10) }];
  });

  function eligibleShares(cutoff: string) {
    const eligible = lots.filter(({ invested_at }) => invested_at <= cutoff);
    if (eligible.some(({ quantity }) => quantity === null)) return null;
    return eligible.reduce((total, { quantity }) => total + (quantity ?? 0), 0);
  }

  const announced = pricedPayments.filter(({ paymentDate }) => paymentDate.startsWith(month));
  if (announced.length) {
    let total = 0;
    for (const payment of announced) {
      const quantity = eligibleShares(payment.recordDate ?? payment.paymentDate);
      if (quantity === null) return null;
      total += quantity * payment.amount;
    }
    return { amount: total.toFixed(2), basis: 'announced' };
  }

  const currentMonth = today.slice(0, 7);
  if (month < currentMonth) return null;

  const quantity = eligibleShares(today);
  if (!quantity) return null;
  const recentPayments = pricedPayments.filter(({ paymentDate }) =>
    paymentDate < `${currentMonth}-01` && paymentDate >= `${shiftFundMonth(currentMonth, -3)}-01`,
  );
  const referenceMonth = recentPayments.map(({ paymentDate }) => paymentDate.slice(0, 7)).sort().at(-1);
  if (!referenceMonth) return null;
  const perShare = recentPayments
    .filter(({ paymentDate }) => paymentDate.startsWith(referenceMonth))
    .reduce((total, payment) => total + payment.amount, 0);
  return { amount: (quantity * perShare).toFixed(2), basis: 'estimated' };
}
