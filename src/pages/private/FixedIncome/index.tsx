import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChartNoAxesCombined, CirclePlus, Pencil, Wallet } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { privateModules } from '@config/privateModules';
import { useToast } from '@contexts/ToastContext';
import Skeleton from '@components/ui/Skeleton';
import MessageAlert from '@components/ui/MessageAlert';
import { Button, IconButton } from '@components/ui/buttons';
import { formatCurrency } from '../../../utils/formatters';
import {
  fixedIncomeError, loadFixedIncome, type FixedIncomeCatalog, type FixedIncomeInvestment,
} from '../../../services/investments/fixedIncomeService';
import InvestmentForm from './InvestmentForm';
import EntriesForm from './EntriesForm';
import '../Fiis/Fiis.scss';
import './FixedIncome.scss';

const dateParts = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit',
});
const pageSize = 10;
const countFormat = new Intl.NumberFormat('pt-BR');

export default function FixedIncomePage() {
  const [params, setParams] = useSearchParams();
  const listTitle = useRef<HTMLHeadingElement>(null);
  const [investments, setInvestments] = useState<FixedIncomeInvestment[]>([]);
  const [catalog, setCatalog] = useState<FixedIncomeCatalog | null>(null);
  const [form, setForm] = useState<FixedIncomeInvestment | 'new' | null>(null);
  const [selected, setSelected] = useState<{ id: number; withdraw: boolean } | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const { showToast } = useToast();
  const { title, description, icon: ModuleIcon } = privateModules.fixedIncome;
  const today = dateParts.format(new Date());
  const active = investments.find(({ id }) => id === selected?.id);
  const totalPages = Math.max(1, Math.ceil(investments.length / pageSize));
  const requestedPage = Number(params.get('page'));
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? Math.min(requestedPage, totalPages) : 1;
  const pageInvestments = investments.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    const controller = new AbortController();
    loadFixedIncome(controller.signal)
      .then(([positions, options]) => {
        if (!controller.signal.aborted) {
          setInvestments(positions);
          setCatalog(options);
        }
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) setError(fixedIncomeError(failure));
      });
    return () => controller.abort();
  }, [retry]);

  function update(investment: FixedIncomeInvestment) {
    setInvestments((current) => current.some(({ id }) => id === investment.id)
      ? current.map((item) => item.id === investment.id ? investment : item)
      : [investment, ...current]);
  }

  function addInvestment() {
    setSelected(null);
    setForm('new');
  }

  function changePage(nextPage: number) {
    const next = new URLSearchParams(params);
    if (nextPage > 1) next.set('page', String(nextPage));
    else next.delete('page');
    if (next.toString() !== params.toString()) setParams(next);
    listTitle.current?.focus({ preventScroll: true });
    listTitle.current?.scrollIntoView({ block: 'nearest' });
  }

  return (
    <main className="private-page">
      <header className="private-page__header">
        <div className="private-page__heading">
          <span className="private-page__heading-icon">
            <ModuleIcon size="var(--icon-size-21)" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div>
            <span className="eyebrow">Organização financeira</span>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>
        </div>
        <Button disabled={!catalog} icon={<CirclePlus size="var(--icon-size-17)" />}
          iconPosition="leading" onClick={addInvestment}>Nova aplicação</Button>
      </header>

      <section className="transaction-list" aria-labelledby="fixed-income-list-title">
        <header className="transaction-list__header fii-list__header">
          <div>
            <h2 id="fixed-income-list-title" ref={listTitle} tabIndex={-1}>Minhas aplicações</h2>
            <p>Estimativas brutas para um mês típico, com base no saldo e nas taxas informadas.</p>
          </div>
        </header>
        {error && (
          <div className="transaction-empty fii-list__state">
            <MessageAlert kind="error" message={error} />
            <Button variant="secondary" onClick={() => { setError(''); setRetry((value) => value + 1); }}>
              Tentar novamente
            </Button>
          </div>
        )}
        {!catalog && !error && (
          <>
            <span className="visually-hidden" role="status">Carregando aplicações de renda fixa…</span>
            <ul className="fii-grid portfolio-investment-grid" aria-busy="true">
              {Array.from({ length: 3 }, (_, index) => (
                <li className="fii-card fii-card--loading" key={index} aria-hidden="true">
                  <Skeleton width={34} height={34} />
                  <Skeleton width="68%" height={16} />
                  <Skeleton width="52%" />
                </li>
              ))}
            </ul>
          </>
        )}
        {catalog && investments.length === 0 && (
          <div className="transaction-empty fii-list__state">
            <span className="transaction-empty__icon"><ModuleIcon size={20} aria-hidden="true" /></span>
            <strong>Nenhuma aplicação de renda fixa na carteira</strong>
            <Button variant="secondary" onClick={addInvestment}>Nova aplicação</Button>
          </div>
        )}
        {catalog && investments.length > 0 && (
          <ul className="fii-grid portfolio-investment-grid">
            {pageInvestments.map((investment) => {
              const product = catalog.products.find(({ value }) => value === investment.product);
              return (
                <li className="fii-card portfolio-investment-card" key={investment.id}>
                  <div className="portfolio-investment-heading">
                    <span className="transaction-type-icon fii-icon"><ModuleIcon size={17} aria-hidden="true" /></span>
                    <div>
                      <strong>{investment.asset}</strong>
                      <span className="fii-card__quantity">{[product?.label ?? 'Tesouro Direto', investment.bank].filter(Boolean).join(' · ')}</span>
                    </div>
                  </div>
                  <dl className="fii-card__investment portfolio-investment-details">
                    <div className="portfolio-investment-balance"><dt>Saldo registrado</dt><dd className="financial-amount">{formatCurrency(investment.balance)}</dd></div>
                    <div><dt>Valor aplicado</dt><dd className="financial-amount">{formatCurrency(investment.amount)}</dd></div>
                    <div><dt>Rendimento confirmado</dt><dd className="financial-amount">{formatCurrency(investment.confirmed_yield)}</dd></div>
                    <div><dt>Estimativa por dia útil</dt><dd className="financial-amount">{investment.daily_estimate == null
                      ? 'Configure a taxa' : formatCurrency(investment.daily_estimate)}</dd></div>
                    <div><dt>Estimativa mensal</dt><dd className="financial-amount">{investment.monthly_estimate === null
                      ? 'Configure a taxa' : formatCurrency(investment.monthly_estimate)}</dd></div>
                  </dl>
                  <div className="portfolio-investment-actions">
                    <Button size="small" icon={<ChartNoAxesCombined size={16} />} iconPosition="leading"
                      onClick={() => { setForm(null); setSelected({ id: investment.id, withdraw: false }); }}>
                      Rendimento
                    </Button>
                    <Button size="small" variant="secondary" icon={<Wallet size={16} />} iconPosition="leading"
                      title="Registrar retirada"
                      onClick={() => { setForm(null); setSelected({ id: investment.id, withdraw: true }); }}>
                      Retirar
                    </Button>
                    <IconButton icon={<Pencil size={16} />} label={`Editar ${investment.asset}`}
                      onClick={() => { setSelected(null); setForm(investment); }} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {catalog && investments.length > 0 && (
          <nav className="transaction-pagination fii-list__pagination" aria-label="Paginação de renda fixa">
            <span>{countFormat.format(investments.length)} {investments.length === 1 ? 'aplicação' : 'aplicações'}</span>
            <div className="transaction-pagination__controls">
              <IconButton icon={<ArrowLeft size={16} />} label="Página anterior" disabled={page <= 1}
                onClick={() => changePage(page - 1)} />
              <span aria-live="polite">Página <strong>{page}</strong> de {totalPages}</span>
              <IconButton icon={<ArrowRight size={16} />} label="Próxima página" disabled={page >= totalPages}
                onClick={() => changePage(page + 1)} />
            </div>
          </nav>
        )}
      </section>
      {catalog && form && <InvestmentForm
        key={form === 'new' ? 'new' : form.id}
        catalog={catalog}
        investment={form === 'new' ? undefined : form}
        today={today}
        onCancel={() => setForm(null)}
        onSave={(investment) => {
          update(investment);
          setForm(null);
          if (form === 'new' && page > 1) changePage(1);
          showToast({ kind: 'success', title: 'Aplicação salva', message: 'Sua carteira foi atualizada.' });
        }}
      />}
      {active && <EntriesForm key={active.id} investment={active} today={today} withdraw={selected?.withdraw ?? false}
        onClose={() => setSelected(null)} onSave={update} />}
    </main>
  );
}
