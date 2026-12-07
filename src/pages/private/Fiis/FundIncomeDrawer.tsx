import { useEffect, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { InputCurrency, InputDate, SelectField } from '@components/forms/fields';
import MessageAlert from '@components/ui/MessageAlert';
import { Button } from '@components/ui/buttons';
import ApiError from '@services/api/ApiError';
import { toApiAlert } from '@services/api/apiFeedback';
import { confirmFundIncome, listFundIncome, type FundIncome, type Investment } from '@services/investments/investmentService';
import { formatCurrency, formatDateOnly } from '../../../utils/formatters';
import ConfirmIncomeDialog from '../Investments/ConfirmIncomeDialog';
import InvestmentDrawer from '../Investments/InvestmentDrawer';
import type { Payment } from './fundData';
import { formatFundMonth, projectFundIncome, shiftFundMonth } from './incomeProjection';

interface Props {
  ticker: string;
  lots: readonly Investment[];
  payments: readonly Payment[];
  today: string;
  onClose: () => void;
}

export default function FundIncomeDrawer({ ticker, lots, payments, today, onClose }: Props) {
  const currentMonth = today.slice(0, 7);
  const previousMonth = shiftFundMonth(currentMonth, -1);
  const months = [currentMonth, previousMonth].filter((month) =>
    lots.some(({ invested_at }) => invested_at.slice(0, 7) <= month),
  );
  const [month, setMonth] = useState(currentMonth);
  const [receiptDate, setReceiptDate] = useState('');
  const [pending, setPending] = useState<{ month: string; amount: string; received_on: string } | null>(null);
  const [history, setHistory] = useState<FundIncome[] | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState('');
  const existing = history?.find((entry) => entry.month === month);
  const projection = projectFundIncome(lots, payments, month, today);
  const amount = existing?.amount ?? draft ?? projection?.amount ?? '';
  const monthStart = `${month}-01`;
  const firstApplication = lots.map(({ invested_at }) => invested_at).sort()[0];
  const minDate = firstApplication && firstApplication > monthStart ? firstApplication : monthStart;
  const nextMonth = shiftFundMonth(month, 1);
  const lastDay = new Date(Date.parse(`${nextMonth}-01T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  const maxDate = today < lastDay ? today : lastDay;
  const receivedOn = receiptDate || maxDate;

  useEffect(() => {
    const controller = new AbortController();
    listFundIncome(ticker, controller.signal)
      .then((entries) => { if (!controller.signal.aborted) setHistory(entries); })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setError(toApiAlert(failure, 'Não foi possível carregar os rendimentos.').message);
        }
      });
    return () => controller.abort();
  }, [ticker, attempt]);

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!history || saving || existing) return;
    setPending({ month, amount, received_on: receivedOn });
  }

  async function save() {
    if (!history || saving || !pending || existing) return;
    setSaving(true);
    setError('');
    setStatus('');
    try {
      const entry = await confirmFundIncome(ticker, pending);
      setHistory([entry, ...history.filter((item) => item.month !== entry.month)]
        .sort((left, right) => right.month.localeCompare(left.month)));
      setDraft(null);
      setStatus('Rendimento confirmado e lançado como ganho em Transações.');
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 409) {
        setHistory(null);
        setAttempt((value) => value + 1);
      }
      setError(toApiAlert(failure, 'Não foi possível salvar o rendimento.').message);
    } finally {
      setSaving(false);
      setPending(null);
    }
  }

  return (
    <>
      <InvestmentDrawer moduleLabel="Fundos imobiliários" title="Rendimentos" description={ticker} busy={saving} onClose={onClose}>
        <form className="transaction-form" onSubmit={review}>
          <div className="transaction-form__fields fii-income-fields">
            <SelectField id="fii-income-month" label="Mês do recebimento" value={month}
              options={months.map((value) => ({ value, label: formatFundMonth(value) }))}
              disabled={saving || !history} onChange={(value) => {
                setMonth(value);
                setReceiptDate('');
                setDraft(null);
                setStatus('');
                setError('');
              }} />
            <InputCurrency id="fii-income-amount" label="Valor recebido (R$)" value={amount}
              onValueChange={setDraft} min="0.01" max="999999999999.99" required disabled={saving || !history || Boolean(existing)} />
            {!existing && <InputDate id="fii-income-date" label="Data do recebimento"
              min={minDate} max={maxDate} required disabled={saving || !history}
              value={receivedOn} onChange={(event) => setReceiptDate(event.target.value)} />}
            <p className="form-grid__item--span-4 fii-income-note">
              {existing ? 'Este mês já foi confirmado. O valor está bloqueado.'
                : projection ? `Valor sugerido: ${formatCurrency(projection.amount)}. Confira o extrato antes de confirmar.`
                  : 'Informe o valor recebido conforme o extrato.'}
            </p>
            {error && <MessageAlert className="form-grid__item--span-4" kind="error" message={error} />}
            {status && <p className="form-grid__item--span-4 fii-income-note" role="status">{status}</p>}
            <section className="fii-income-history form-grid__item--span-4" aria-labelledby="fii-income-history-title">
              <h3 id="fii-income-history-title">Histórico de rendimentos</h3>
              {!history && !error && <p role="status">Carregando histórico…</p>}
              {!history && error && <Button size="small" variant="secondary" onClick={() => {
                setError('');
                setAttempt((value) => value + 1);
              }}>Tentar novamente</Button>}
              {history?.length === 0 && <p>Nenhum rendimento confirmado.</p>}
              {history && history.length > 0 && <dl>
                {history.map((entry) => (
                  <div key={entry.month}>
                    <dt>{formatFundMonth(entry.month)}</dt>
                    <dd className="financial-amount">{formatCurrency(entry.amount)}</dd>
                  </div>
                ))}
              </dl>}
            </section>
          </div>
          <footer className="transaction-form__actions">
            <Button variant="secondary" disabled={saving} onClick={onClose}>Fechar</Button>
            <Button type="submit" disabled={saving || !history || Boolean(existing) || months.length === 0}
              icon={<Check size={17} />} iconPosition="leading">
              {existing ? 'Rendimento confirmado' : 'Revisar confirmação'}
            </Button>
          </footer>
        </form>
      </InvestmentDrawer>
      {pending && (
        <ConfirmIncomeDialog title="Confirmar rendimento do FII?"
          details={`${ticker} · ${formatFundMonth(pending.month)} · ${formatCurrency(pending.amount)} · ${formatDateOnly(pending.received_on)}`}
          warning="O valor será lançado como ganho em Transações. Depois de confirmar, você não poderá alterar o rendimento deste mês."
          busy={saving} onCancel={() => setPending(null)} onConfirm={() => void save()} />
      )}
    </>
  );
}
