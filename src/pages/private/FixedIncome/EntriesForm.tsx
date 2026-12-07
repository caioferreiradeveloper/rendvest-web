import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Check, LoaderCircle, TrendingUp, Wallet } from 'lucide-react';
import { InputCurrency, InputDate, SelectField } from '@components/forms/fields';
import ConfirmIncomeDialog from '../Investments/ConfirmIncomeDialog';
import InvestmentDrawer from '../Investments/InvestmentDrawer';
import MessageAlert from '@components/ui/MessageAlert';
import { Button } from '@components/ui/buttons';
import {
  fixedIncomeError, listFixedIncomeEntries, saveFixedIncomeEntry, withdrawFixedIncome,
  type FixedIncomeEntry, type FixedIncomeInvestment, type FixedIncomeUpdateKind,
} from '../../../services/investments/fixedIncomeService';
import { formatCurrency, formatDateOnly } from '../../../utils/formatters';

const updates = [
  { value: 'return', label: 'Rendimento do dia' },
  { value: 'monthly', label: 'Rendimento mensal' },
  { value: 'principal', label: 'Valor total aplicado' },
] as const;

const historyLabels: Record<FixedIncomeEntry['kind'], string> = {
  return: 'Rendimento diário',
  monthly: 'Rendimento mensal',
  principal: 'Atualização do valor aplicado',
  out_base: 'Retirada do valor aplicado',
  out_yield: 'Retirada de rendimento',
  out_total: 'Retirada de renda fixa',
};

interface Props {
  investment: FixedIncomeInvestment;
  today: string;
  withdraw: boolean;
  onClose: () => void;
  onSave: (investment: FixedIncomeInvestment) => void;
}

export default function EntriesForm({ investment, today, withdraw, onClose, onSave }: Props) {
  const [kind, setKind] = useState<FixedIncomeUpdateKind>('return');
  const [date, setDate] = useState(today);
  const [amountToWithdraw, setAmountToWithdraw] = useState('');
  const [entries, setEntries] = useState<FixedIncomeEntry[] | null>(null);
  const [pendingWithdrawal, setPendingWithdrawal] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [historyError, setHistoryError] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  const withdrawalRequest = useRef<{ amount: string; request_id: string } | null>(null);
  const { id } = investment;
  const isYield = !withdraw && kind !== 'principal';
  const confirmedMonths = new Set(entries?.filter((entry) => entry.kind === 'monthly')
    .map((entry) => entry.date.slice(0, 7)));
  const dailyCoveredByMonthly = kind === 'return' && confirmedMonths.has(date.slice(0, 7));
  const existing = entries?.find((entry) => entry.kind === kind && (
    kind === 'monthly' ? entry.date.slice(0, 7) === date.slice(0, 7) : entry.date === date
  ));
  const estimate = kind === 'monthly' ? investment.monthly_estimate : investment.daily_estimate;
  const withdrawalLimit = investment.balance;
  const withdrawalUnavailable = withdraw && Number(withdrawalLimit) <= 0;

  useEffect(() => {
    const controller = new AbortController();
    listFixedIncomeEntries(id, controller.signal)
      .then((history) => {
        if (controller.signal.aborted) return;
        setEntries(history);
        setHistoryError('');
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) setHistoryError(fixedIncomeError(failure));
      });
    return () => controller.abort();
  }, [id, revision]);

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || withdrawalUnavailable) return;
    const fields = new FormData(event.currentTarget);
    const amount = String(fields.get('amount') ?? '');
    if (withdraw) setPendingWithdrawal(amount);
    else void save(amount);
  }

  async function save(amount: string) {
    if (busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      if (withdraw) {
        const previous = withdrawalRequest.current;
        const request = previous?.amount === amount
          ? previous : { amount, request_id: crypto.randomUUID() };
        withdrawalRequest.current = request;
        onSave(await withdrawFixedIncome(id, request));
        withdrawalRequest.current = null;
        setAmountToWithdraw('');
        setNotice('Retirada registrada e lançada como ganho em Transações.');
      } else {
        const updated = await saveFixedIncomeEntry(id, { kind, date: kind === 'principal' ? today : date, amount });
        onSave(updated);
        if (kind === 'principal') {
          setNotice('Valor aplicado atualizado.');
        } else if (dailyCoveredByMonthly) {
          setNotice('Rendimento diário registrado no histórico. O mensal continua valendo no saldo.');
        } else {
          setNotice(`Rendimento confirmado. Saldo atualizado para ${formatCurrency(updated.balance)}.`);
        }
      }
      setRevision((current) => current + 1);
    } catch (failure) {
      setError(fixedIncomeError(failure));
    } finally {
      setBusy(false);
      setPendingWithdrawal(null);
    }
  }

  return (
    <>
      <InvestmentDrawer moduleLabel="Renda fixa" title={withdraw ? 'Registrar retirada' : 'Atualizar renda'}
        description={investment.asset} busy={busy} onClose={onClose}>
        <form className="transaction-form" onSubmit={review}>
          <div className="transaction-form__fields fixed-income__fields">
            {withdraw ? <>
              <dl className="portfolio-investment-balance fixed-income__withdrawal-balance form-grid__item--span-4">
                <dt>Valor disponível</dt>
                <dd className="financial-amount">{formatCurrency(withdrawalLimit)}</dd>
              </dl>
              <InputCurrency id="fixed-withdrawal-amount" label="Valor da retirada (R$)" name="amount"
                fieldClassName="form-grid__item--span-4"
                value={amountToWithdraw} onValueChange={setAmountToWithdraw}
                min="0.01" max={withdrawalLimit} required disabled={busy || withdrawalUnavailable} />
            </> : (
              <SelectField id="fixed-entry-kind" label="Tipo de atualização"
                value={kind} options={updates} disabled={busy} onChange={setKind} />
            )}
            {isYield && <>
              <InputDate id="fixed-entry-date" label={kind === 'monthly' ? 'Data de referência do mês' : 'Dia do rendimento'}
                required min={investment.invested_at} max={today} value={date} disabled={busy}
                onChange={(event) => setDate(event.target.value)} />
              <section className="fixed-income__activity fixed-income__estimate form-grid__item--span-4"
                aria-label="Estimativa de rendimento">
                <div>
                  <span className="fixed-income__estimate-label">
                    <TrendingUp size={17} aria-hidden="true" />
                    {kind === 'monthly' ? 'Estimativa bruta para um mês típico' : 'Estimativa bruta por dia útil'}
                  </span>
                  <strong className="financial-amount">{estimate == null ? 'Indisponível' : formatCurrency(estimate)}</strong>
                </div>
                <p>{estimate == null
                  ? 'Configure a taxa da aplicação ou informe o valor do extrato.'
                  : 'Calculada com o saldo e as taxas atuais. Confira o extrato e ajuste o valor antes de confirmar.'}</p>
              </section>
              <InputCurrency key={`${kind}-${date}-${existing?.amount ?? estimate ?? ''}`}
                id="fixed-entry-amount" label="Valor a confirmar (R$)" name="amount"
                allowNegative required disabled={busy} defaultValue={existing?.amount ?? estimate ?? ''}
                hint={kind === 'monthly'
                  ? 'Informe o rendimento total do mês. O saldo passa a usar esse valor no lugar dos lançamentos diários do mesmo mês.'
                  : dailyCoveredByMonthly
                    ? 'Este lançamento ficará no histórico. O saldo considera o rendimento mensal confirmado.'
                    : existing ? 'A confirmação substitui o lançamento deste dia.' : undefined} />
            </>}
            {!withdraw && kind === 'principal' && (
              <InputCurrency id="fixed-entry-principal" label="Novo total aplicado (R$)" name="amount"
                defaultValue={investment.amount} min="0.01" max="999999999999.99" required disabled={busy} />
            )}
            {error && <MessageAlert className="form-grid__item--span-4" kind="error" message={error} />}
            {notice && <p className="form-grid__item--span-4" role="status">{notice}</p>}
            <section className="fixed-income__activity form-grid__item--span-4" aria-labelledby="fixed-income-history-title">
              <h3 id="fixed-income-history-title">Histórico de atualizações</h3>
              {historyError && <p role="alert">{historyError}</p>}
              {!entries && !historyError && <p role="status">Carregando histórico…</p>}
              {entries?.length === 0 && <p>Nenhuma atualização registrada.</p>}
              {entries && entries.length > 0 && <ul className="fixed-income__history">
                {entries.map((entry) => <li key={entry.id}>
                  <span>
                    {formatDateOnly(entry.date)} · {historyLabels[entry.kind]}
                    {entry.kind === 'return' && confirmedMonths.has(entry.date.slice(0, 7)) && (
                      <small className="fixed-income__history-note">Substituído pelo mensal no saldo</small>
                    )}
                  </span>
                  <strong>{formatCurrency(entry.kind.startsWith('out_') ? `-${entry.amount}` : entry.amount)}</strong>
                </li>)}
              </ul>}
            </section>
          </div>
          <footer className="transaction-form__actions fixed-income__form-actions">
            <Button variant="secondary" disabled={busy} onClick={onClose}>Fechar</Button>
            <Button type="submit" disabled={busy || withdrawalUnavailable} iconPosition="leading"
              icon={busy ? <LoaderCircle className="fixed-income__reference-spinner" size={17} />
                : withdraw ? <Wallet size={17} /> : <Check size={17} />}>
              {busy ? 'Salvando…' : withdraw ? 'Revisar retirada' : kind === 'principal'
                ? 'Confirmar valor aplicado' : 'Confirmar rendimento'}
            </Button>
          </footer>
        </form>
      </InvestmentDrawer>
      {pendingWithdrawal && (
        <ConfirmIncomeDialog title="Confirmar retirada?"
          details={`${investment.asset} · ${formatCurrency(pendingWithdrawal)}`}
          warning="A retirada reduzirá o saldo disponível e será lançada como ganho em Transações. O registro não poderá ser alterado após a confirmação."
          busy={busy} onCancel={() => setPendingWithdrawal(null)}
          onConfirm={() => void save(pendingWithdrawal)} />
      )}
    </>
  );
}
