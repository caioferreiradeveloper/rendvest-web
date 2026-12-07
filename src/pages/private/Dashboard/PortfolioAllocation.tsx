import { useState } from 'react';
import { Link } from 'react-router-dom';
import { privateModules } from '@config/privateModules';
import { formatCurrency } from '../../../utils/formatters';
import type { InvestmentPortfolio } from '../../../services/dashboard/dashboardService';

const colors = ['#27734f', '#387c89', '#5363a0', '#8a5797', '#a76b26', '#687862'];
const percent = new Intl.NumberFormat('pt-BR', { style: 'percent', maximumFractionDigits: 1 });
export default function PortfolioAllocation({ portfolio }: { portfolio: InvestmentPortfolio }) {
  const [selected, setSelected] = useState<string | null>(null);
  const total = Number(portfolio.balance);
  const share = (amount: string) => total > 0 ? Number(amount) / total : 0;
  let end = 0;
  const slices = portfolio.allocation.map((position, index) => {
    const start = end;
    end += share(position.amount) * 100;
    return { ...position, start, end, color: colors[index % colors.length] };
  });
  const position = slices.find(({ id }) => id === selected);
  const gradient = slices.map(({ id, color, start, end }) =>
    `${!position || position.id === id ? color : 'var(--color-divider)'} ${start}% ${end}%`,
  ).join(', ');

  return (
    <section className="dashboard-card dashboard-portfolio" aria-labelledby="dashboard-portfolio-title">
      <header className="dashboard-card__header">
        <div>
          <h2 id="dashboard-portfolio-title">Carteira por investimento</h2>
        </div>
        <Link to={privateModules.fixedIncome.path}>Ver renda fixa</Link>
      </header>
      <div className="dashboard-portfolio__chart" style={{ background: total > 0 ? `conic-gradient(${gradient})` : 'var(--color-surface-secondary)' }}>
        <div className="dashboard-portfolio__total" aria-live="polite">
          <span>{position ? percent.format(share(position.amount)) + ' da carteira' : 'Saldo da carteira'}</span>
          <strong>{formatCurrency(position?.amount ?? portfolio.balance)}</strong>
        </div>
      </div>
      <ul className="dashboard-portfolio__legend">
        {slices.map(({ id, category, amount, color }) => (
          <li key={id}>
            <button type="button" aria-pressed={selected === id}
              onClick={() => setSelected((current) => current === id ? null : id)}>
              <i style={{ backgroundColor: color }} aria-hidden="true" />
              <span>{category}</span>
              <strong>{formatCurrency(amount)}</strong>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
