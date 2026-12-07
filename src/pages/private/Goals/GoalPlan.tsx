import { useEffect, useState, type FormEvent } from 'react';
import { InputDecimal } from '@components/forms/fields';
import { Button } from '@components/ui/buttons';
import MessageAlert from '@components/ui/MessageAlert';
import { loadGoalInvestmentPlan, type GoalInvestmentPlan } from '@services/goals/goalService';
import { formatCurrency, formatDateOnly } from '../../../utils/formatters';

const percentage = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 4 });
const marketCurrency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 6,
});

export default function GoalPlan({ goalId }: { goalId: string }) {
  const [input, setInput] = useState('');
  const [requestConfig, setRequestConfig] = useState<{ cdi?: number }>({});
  const [expanded, setExpanded] = useState<string>();
  const [plan, setPlan] = useState<GoalInvestmentPlan>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const request = new AbortController();
    setLoading(true);
    setError('');
    loadGoalInvestmentPlan(goalId, requestConfig.cdi, request.signal)
      .then((result) => {
        if (!request.signal.aborted) {
          setPlan(result);
          setInput(String(result.cdi_percent));
        }
      })
      .catch(() => {
        if (!request.signal.aborted) setError('Não foi possível carregar o plano. Tente novamente.');
      })
      .finally(() => {
        if (!request.signal.aborted) setLoading(false);
      });
    return () => request.abort();
  }, [goalId, requestConfig]);

  function recalculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setRequestConfig(input ? { cdi: Number(input) } : {});
  }

  return (
    <section className="goals-plan" aria-labelledby="goal-plan-title" aria-busy={loading}>
      <h3 id="goal-plan-title">Plano de investimento</h3>
      <form className="goals-plan__cdi" onSubmit={recalculate}>
        <InputDecimal
          id="goal-plan-cdi"
          label="CDB (% do CDI)"
          min="1"
          max="300"
          decimalPlaces={2}
          value={input}
          placeholder="0,00"
          disabled={loading}
          required={!error}
          onValueChange={setInput}
        />
        <Button type="submit" size="small" variant="secondary" disabled={loading}>
          {error ? 'Tentar novamente' : 'Recalcular'}
        </Button>
      </form>
      {loading && <p role="status">{plan ? 'Atualizando o plano…' : 'Consultando taxas, cotações e proventos…'}</p>}
      {error && <MessageAlert kind="error" message={error} />}
      {plan && (
        <>
          <div className="goals-plan__contribution">
            {plan.monthly_reference === null ? (
              <><strong>{formatCurrency(plan.remaining)}</strong><p>Valor que falta. Resta menos de um mês.</p></>
            ) : (
              <>
                <strong>{formatCurrency(plan.monthly_reference)} / mês</strong>
                <p>Referência sem rendimento para {plan.months} {plan.months === 1 ? 'mês' : 'meses'}.</p>
                {!!plan.monthly_budget_gap && (
                  <p>Faltam {formatCurrency(plan.monthly_budget_gap)} por mês no orçamento informado.</p>
                )}
              </>
            )}
          </div>
          <p>{plan.description.summary}</p>
          <p>Plano salvo em {new Intl.DateTimeFormat('pt-BR', {
            dateStyle: 'short', timeStyle: 'short', timeZone: 'America/Sao_Paulo',
          }).format(new Date(plan.saved_at))}.</p>

          <h4>Renda fixa</h4>
          <p>{plan.description.fixed_income}</p>
          <ul className="goals-plan__options">
            {plan.scenarios.map((scenario) => (
              <li key={scenario.name}>
                <strong>{scenario.name}</strong>
                <p>{scenario.detail}</p>
                {scenario.monthly !== null && <strong>{formatCurrency(scenario.monthly)} / mês</strong>}
                {scenario.rate ? (
                  <p>{scenario.rate_label}: {percentage.format(scenario.rate.value)}% em {formatDateOnly(scenario.rate.date)}</p>
                ) : scenario.rate_label && <p>Taxa de referência indisponível.</p>}
              </li>
            ))}
          </ul>
          <p>{plan.method}</p>

          <h4>Carteira ilustrativa</h4>
          <p>{plan.portfolio_note}</p>
          <ul className="goals-plan__options">
            {plan.allocations.map((allocation) => (
              <li key={allocation.name}>
                <strong>{allocation.percent}% · {allocation.name}</strong>
                {allocation.monthly !== undefined && <p>{formatCurrency(allocation.monthly)} / mês</p>}
              </li>
            ))}
          </ul>

          <h4>Ações e fundos imobiliários</h4>
          <p>{plan.description.variable_income}</p>
          <p>{plan.asset_selection}</p>
          <ul className="goals-plan__options">
            {plan.market.map((asset) => (
              <li key={asset.ticker}>
                <strong>{asset.ticker} · {asset.kind}</strong>
                <p>{asset.price !== null && asset.quote_date
                  ? `Cotação de ${marketCurrency.format(asset.price)} em ${formatDateOnly(asset.quote_date)}`
                  : 'Cotação indisponível.'}</p>
                <p>{asset.last_payment
                  ? `Último provento por unidade: ${marketCurrency.format(asset.last_payment.amount)} · ${asset.dividend_date_basis === 'ex' ? 'data ex' : 'pagamento'} em ${formatDateOnly(asset.last_payment.date)}`
                  : 'Histórico de proventos indisponível.'}</p>
                {asset.yield_12m_pct !== null && (
                  <p>Proventos disponíveis de 12 meses / cotação: {percentage.format(asset.yield_12m_pct)}%</p>
                )}
              </li>
            ))}
          </ul>

          <h4>Simulações com reinvestimento</h4>
          <p>{plan.variable_method}</p>
          {plan.months > 0 && (
            <ul className="goals-plan__options">
              {plan.variable_scenarios.map((scenario) => (
                <li key={scenario.name}>
                  <strong>{scenario.name}</strong>
                  {scenario.tickers.length > 1 && <p>{scenario.tickers.join(' · ')}</p>}
                  {scenario.monthly === null ? (
                    <p>Dados de cotação ou proventos insuficientes para calcular este cenário.</p>
                  ) : (
                    <>
                      <p><strong>{formatCurrency(scenario.monthly)} / mês</strong></p>
                      <p>Aportes no período: {formatCurrency(scenario.total_contributed)}</p>
                      <p>Proventos brutos reinvestidos: {formatCurrency(scenario.total_income)}</p>
                      <p>Saldo final estimado: {formatCurrency(scenario.ending_balance)}</p>
                      {!!scenario.budget_gap && <p>{formatCurrency(scenario.budget_gap)} / mês acima do orçamento.</p>}
                      <Button size="small" variant="text" aria-expanded={expanded === scenario.name}
                        onClick={() => setExpanded(expanded === scenario.name ? undefined : scenario.name)}>
                        {expanded === scenario.name ? 'Ocultar mês a mês' : 'Ver mês a mês'}
                      </Button>
                      {expanded === scenario.name && (
                        <div className="goals-plan__timeline">
                          <table>
                            <caption>Projeção mensal · {scenario.name}</caption>
                            <thead><tr><th scope="col">Data</th><th scope="col">Proventos</th><th scope="col">Saldo</th></tr></thead>
                            <tbody>
                              {scenario.timeline.map((row) => (
                                <tr key={row.date}>
                                  <td>{formatDateOnly(row.date)}</td><td>{formatCurrency(row.income)}</td><td>{formatCurrency(row.balance)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}

          <h4>Como acompanhar</h4>
          <p>{plan.description.next_steps}</p>
          <p>{plan.generated ? 'Explicação gerada com OpenAI.' : 'Explicação padrão do Rendvest.'}</p>
          <ul className="goals-plan__sources">
            {plan.sources.map((source) => (
              <li key={source.url}><a href={source.url} target="_blank" rel="noreferrer">{source.label}</a></li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
