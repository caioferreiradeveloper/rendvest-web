import { useEffect, useState, type FormEvent } from 'react';
import { Check, CircleCheck, LoaderCircle, RefreshCw } from 'lucide-react';
import { InputCurrency, InputDate, InputText, SelectField } from '@components/forms/fields';
import useRequiredFormValidation from '@hooks/useRequiredFormValidation';
import InvestmentDrawer from '../Investments/InvestmentDrawer';
import MessageAlert from '@components/ui/MessageAlert';
import { Button } from '@components/ui/buttons';
import {
  fixedIncomeError, getFixedIncomeReference, saveFixedIncome, type FixedIncomeCatalog, type FixedIncomeInvestment,
} from '../../../services/investments/fixedIncomeService';
import { formatDateOnly } from '../../../utils/formatters';

const references: Record<string, string> = {
  cdi: 'CDI de referência (% ao ano)',
  selic: 'Meta Selic (% ao ano)',
  ipca: 'IPCA de referência (% ao mês)',
  tr: 'TR de referência (% ao mês)',
};

function referenceInputValue(indexer: string, rate: string | null | undefined): string {
  const value = rate ?? '';
  return indexer === 'selic' ? value.replace(/(\.\d{2,}?)0+$/, '$1') : value;
}

interface Props {
  catalog: FixedIncomeCatalog;
  investment?: FixedIncomeInvestment;
  today: string;
  onCancel: () => void;
  onSave: (investment: FixedIncomeInvestment) => void;
}

export default function InvestmentForm({ catalog, investment, today, onCancel, onSave }: Props) {
  const [product, setProduct] = useState(investment?.product || (investment?.type === 'treasury' ? 'tesouro_outro' : ''));
  const selected = catalog.products.find(({ value }) => value === product);
  const indexerOptions = catalog.indexers.filter(({ value }) => selected?.indexers.includes(value));
  const [indexer, setIndexer] = useState(() => {
    if (indexerOptions.some(({ value }) => value === investment?.indexer)) {
      return investment?.indexer ?? '';
    }
    return indexerOptions.length === 1 ? indexerOptions[0].value : '';
  });
  const [investedAt, setInvestedAt] = useState(investment?.invested_at ?? today);
  const [busy, setBusy] = useState(false);
  const [referenceRate, setReferenceRate] = useState(() => referenceInputValue(indexer, investment?.reference_rate));
  const [referenceDate, setReferenceDate] = useState('');
  const [referenceRequest, setReferenceRequest] = useState<AbortController | null>(null);
  const [error, setError] = useState('');
  const reference = references[indexer];
  const isLoadingReference = referenceRequest !== null;
  const { hasAttemptedSubmit, handleInvalidCapture, hasMissingCustomRequiredFields } = useRequiredFormValidation();

  useEffect(() => () => referenceRequest?.abort(), [referenceRequest]);

  function changeIndexer(value: string) {
    referenceRequest?.abort();
    setReferenceRequest(null);
    setReferenceDate('');
    setReferenceRate(referenceInputValue(value, investment?.indexer === value ? investment.reference_rate : null));
    setIndexer(value);
  }

  async function loadReference() {
    const request = new AbortController();
    setReferenceRequest(request);
    setReferenceDate('');
    setError('');
    try {
      const result = await getFixedIncomeReference(indexer, request.signal);
      if (!request.signal.aborted) {
        setReferenceRate(referenceInputValue(indexer, result.rate));
        setReferenceDate(result.date);
      }
    } catch (failure) {
      if (!request.signal.aborted) setError(fixedIncomeError(failure));
    } finally {
      if (!request.signal.aborted) setReferenceRequest(null);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (hasMissingCustomRequiredFields(event.currentTarget)) return;
    const data = new FormData(event.currentTarget);
    const value = (key: string) => String(data.get(key) ?? '').trim();
    setBusy(true);
    setError('');
    try {
      onSave(await saveFixedIncome({
        asset: value('asset'), bank: value('bank'), product, indexer,
        rate: value('rate').replace(',', '.'),
        reference_rate: reference ? value('reference_rate').replace(',', '.') : null,
        amount: investment?.amount ?? value('amount'),
        invested_at: investedAt, maturity_date: value('maturity_date') || null,
      }, investment?.id));
    } catch (failure) {
      setError(fixedIncomeError(failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <InvestmentDrawer moduleLabel="Renda fixa"
      title={investment ? 'Editar aplicação' : 'Nova aplicação'}
      description="Informe os dados da aplicação e as taxas contratadas."
      busy={busy}
      onClose={onCancel}
    >
      <form className={`transaction-form${hasAttemptedSubmit ? ' form-validation-attempted' : ''}`}
        onInvalidCapture={handleInvalidCapture} onSubmit={submit}>
        <div className="transaction-form__fields fixed-income__fields">
          <SelectField id="fixed-product" label="Tipo de renda fixa" required value={product}
            disabled={busy} validationAttempted={hasAttemptedSubmit}
            options={catalog.products} placeholder="Selecione o tipo"
            onChange={(value) => {
              if (value === product) return;
              const allowed = catalog.products.find((item) => item.value === value)?.indexers ?? [];
              setProduct(value);
              if (!allowed.includes(indexer)) {
                changeIndexer(allowed.length === 1 ? allowed[0] : '');
              }
            }} />
          <SelectField id="fixed-indexer" label="Indexador" required value={indexer}
            disabled={busy || indexerOptions.length === 0} validationAttempted={hasAttemptedSubmit}
            options={indexerOptions}
            placeholder={selected ? 'Selecione o indexador' : 'Escolha o tipo de renda fixa primeiro'}
            hint={selected && indexerOptions.length === 0 ? 'Este tipo está sem indexadores no catálogo.' : undefined}
            onChange={(value) => { if (value !== indexer) changeIndexer(value); }} />
          <InputText id="fixed-asset" label="Nome da aplicação" name="asset" required disabled={busy}
            maxLength={120} defaultValue={investment?.asset} />
          <InputText id="fixed-bank" label="Banco ou corretora" name="bank" required disabled={busy}
            maxLength={120} defaultValue={investment?.bank} />
          {!investment && <InputCurrency id="fixed-amount" label="Valor aplicado" name="amount"
            min={0.01} max="999999999999.99" required disabled={busy} />}
          <InputDate id="fixed-invested-at" label="Data da aplicação" required max={today}
            disabled={busy || Boolean(investment)} value={investedAt}
            onChange={(event) => setInvestedAt(event.target.value)} />
          <InputDate id="fixed-maturity" label="Vencimento" name="maturity_date" disabled={busy}
            min={investedAt} required={selected?.requires_maturity} defaultValue={investment?.maturity_date ?? ''} />
          {indexer && <InputText key={indexer} id="fixed-rate"
            label={indexer === 'cdi' ? 'Percentual do CDI (%)' : indexer === 'manual' ? 'Taxa estimada (% ao mês)' : 'Taxa contratada (% ao ano)'}
            name="rate" inputMode="decimal" pattern="-?[0-9]+([.,][0-9]{1,4})?" required disabled={busy}
            defaultValue={investment?.indexer === indexer ? investment.rate ?? '' : ''} />}
          {reference && <div className={`fixed-income__reference${isLoadingReference
            ? ' fixed-income__reference--loading' : referenceDate ? ' fixed-income__reference--updated' : ''}`}>
            <InputText id="fixed-reference" label={reference} name="reference_rate"
              inputMode="decimal" pattern="-?[0-9]+([.,][0-9]{1,4})?" required disabled={busy}
              readOnly={isLoadingReference}
              value={referenceRate.replace('.', ',')}
              onChange={(event) => { setReferenceRate(event.target.value.replace(',', '.')); setReferenceDate(''); }} />
            <Button className="fixed-income__reference-button" variant="secondary"
              iconPosition="leading" disabled={busy || isLoadingReference} onClick={loadReference}
              icon={isLoadingReference
                ? <LoaderCircle className="fixed-income__reference-spinner" size={17} />
                : <RefreshCw size={17} />}>
              {isLoadingReference ? 'Consultando…' : 'Consultar Banco Central'}
            </Button>
            <div className="fixed-income__reference-status" role="status">
              {isLoadingReference && 'Buscando a taxa no Banco Central…'}
              {referenceDate && <>
                <span className="fixed-income__reference-confirmation">
                  <CircleCheck size={15} aria-hidden="true" />
                  Taxa atualizada
                </span>
                <span>Banco Central · <time dateTime={referenceDate}>{formatDateOnly(referenceDate)}</time></span>
              </>}
            </div>
          </div>}
          {error && <MessageAlert className="form-grid__item--span-4" kind="error" message={error} />}
        </div>
        <footer className="transaction-form__actions fixed-income__form-actions">
          <Button variant="secondary" disabled={busy} onClick={onCancel}>Cancelar</Button>
          <Button type="submit" disabled={busy || isLoadingReference} iconPosition="leading"
            icon={busy ? <LoaderCircle className="fixed-income__reference-spinner" size={17} /> : <Check size={17} />}>
            {busy ? 'Salvando…' : 'Salvar aplicação'}
          </Button>
        </footer>
      </form>
    </InvestmentDrawer>
  );
}
