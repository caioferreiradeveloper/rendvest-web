import { getDashboard } from '@services/dashboard/dashboardService';
import { listInvestments } from '@services/investments/investmentService';
import { listTransactions } from '@services/transactions/transactionService';
import { todayInBrazil, type Metric } from './goalModel';

const dividendCategory = /^(dividendos?|proventos?|rendimentos? de fiis?|juros sobre capital proprio|jcp)$/;
async function monthlyDividends(signal: AbortSignal) {
  const now = new Date();
  const today = todayInBrazil();
  const monthStart = new Date(`${today.slice(0, 7)}-01T00:00:00-03:00`);
  let total = 0;
  let page = 1;

  while (!signal.aborted) {
    const { results, hasNext } = await listTransactions({ page, pageSize: 100, type: 'income' }, signal);
    for (const row of results) {
      const date = new Date(row.occurred_at.length === 10 ? `${row.occurred_at}T00:00:00-03:00` : row.occurred_at);
      // The transactions endpoint orders by occurrence date, newest first.
      if (date < monthStart) return total / 100;
      const category = row.category.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
      if (!row.invoice && date <= now && dividendCategory.test(category)) {
        total += Math.round(Number(row.amount) * 100);
      }
    }
    if (!hasNext) return total / 100;
    page += 1;
  }

  signal.throwIfAborted();
  return total / 100;
}

export async function loadMetric(metric: Metric, signal: AbortSignal) {
  if (metric === 'dividends') return monthlyDividends(signal);
  if (metric === 'savings') return Math.max(0, Number((await getDashboard('', signal)).transactions.balance));

  const investments = await listInvestments(signal);
  const today = todayInBrazil();
  return investments.reduce((cents, item) => (
    item.invested_at <= today ? cents + Math.round(Number(item.amount) * 100) : cents
  ), 0) / 100;
}
