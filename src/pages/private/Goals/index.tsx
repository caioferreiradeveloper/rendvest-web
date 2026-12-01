import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, CirclePlus, Eye, Pencil, Target, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { InputNumber } from '@components/forms/fields';
import MessageAlert from '@components/ui/MessageAlert';
import { useToast } from '@contexts/ToastContext';
import { Button, IconButton } from '@components/ui/buttons';
import { useAuth } from '@contexts/AuthContext';
import { formatCurrency, formatDateOnly } from '../../../utils/formatters';
import GoalFormSidebar from './GoalFormSidebar';
import GoalDrawer from './GoalDrawer';
import DeleteGoalModal from './DeleteGoalModal';
import GoalPlan from './GoalPlan';
import { loadMetric } from './goalData';
import { deleteGoal, listGoals, saveGoal, updateGoalProgress } from '@services/goals/goalService';
import { allowsPlan, goalAmountLabel, goalMetric, goalTypes, hasManualAmount, todayInBrazil, type Goal, type Metric, type MetricState } from './goalModel';
import './Goals.scss';

const pageSize = 5;
const progressFormatter = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });

function progressText(percent: number) {
  return `${progressFormatter.format(Math.floor(percent * 10) / 10)}%`;
}

function GoalsPageContent({ userId }: { userId: string }) {
  const { showToast } = useToast();
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<string>();
  const [goals, setGoals] = useState<Goal[]>([]);
  const [listStatus, setListStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [listAttempt, setListAttempt] = useState(0);
  const [mutating, setMutating] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Goal | null | undefined>();
  const [metrics, setMetrics] = useState<Partial<Record<Metric, MetricState>>>({});
  const [refresh, setRefresh] = useState(0);
  const [deleting, setDeleting] = useState<Goal>();
  const [deleteError, setDeleteError] = useState('');
  const [progressError, setProgressError] = useState('');
  const today = todayInBrazil();
  const needsSavings = goals.some(({ type }) => goalMetric(type) === 'savings');
  const needsFiis = goals.some(({ type }) => goalMetric(type) === 'fiis');
  const needsDividends = goals.some(({ type }) => goalMetric(type) === 'dividends');

  useEffect(() => {
    const request = new AbortController();
    setListStatus('loading');
    listGoals(userId, request.signal).then(
      (items) => {
        if (request.signal.aborted) return;
        setGoals(items);
        setListStatus('ready');
      },
      () => {
        if (!request.signal.aborted) setListStatus('error');
      },
    );
    return () => request.abort();
  }, [userId, listAttempt]);

  useEffect(() => {
    const request = new AbortController();
    const needed: Metric[] = [];
    if (needsSavings) needed.push('savings');
    if (needsFiis) needed.push('fiis');
    if (needsDividends) needed.push('dividends');
    setMetrics(Object.fromEntries(needed.map((metric) => [metric, { status: 'loading' }])));
    for (const metric of needed) {
      loadMetric(metric, request.signal).then(
        (amount) => {
          if (!request.signal.aborted) {
            const result: MetricState = Number.isFinite(amount) ? { status: 'ready', amount } : { status: 'error' };
            setMetrics((previous) => ({ ...previous, [metric]: result }));
          }
        },
        () => {
          if (!request.signal.aborted) setMetrics((previous) => ({ ...previous, [metric]: { status: 'error' } }));
        },
      );
    }
    return () => request.abort();
  }, [needsSavings, needsFiis, needsDividends, refresh]);

  async function save(goal: Goal) {
    if (mutating) return;
    setError('');
    setMutating(true);
    try {
      const saved = await saveGoal(goal, editing !== null);
      setGoals((current) => current.some(({ id }) => id === saved.id)
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [...current, saved]);
      if (editing === null) setPage(Math.ceil((goals.length + 1) / pageSize));
      setEditing(undefined);
      showToast({ kind: 'success', title: editing ? 'Meta atualizada' : 'Meta cadastrada', message: saved.name });
    } catch {
      setError('Não foi possível salvar a meta. Tente novamente.');
    } finally {
      setMutating(false);
    }
  }

  async function remove(goal: Goal) {
    if (mutating) return;
    setDeleteError('');
    setMutating(true);
    try {
      await deleteGoal(goal.id);
      setDeleting(undefined);
      setGoals((current) => current.filter(({ id }) => id !== goal.id));
      setPage(Math.min(currentPage, Math.max(1, Math.ceil((goals.length - 1) / pageSize))));
      if (detailId === goal.id) setDetailId(undefined);
      showToast({ kind: 'success', title: 'Meta excluída', message: goal.name });
    } catch {
      setDeleteError('Não foi possível excluir a meta. Tente novamente.');
    } finally {
      setMutating(false);
    }
  }

  async function recordProgress(event: FormEvent<HTMLFormElement>, goal: Goal) {
    event.preventDefault();
    if (mutating) return;
    const amount = Number(new FormData(event.currentTarget).get('amount'));
    if (!Number.isFinite(amount) || amount < 0 || amount > 999_999_999_999.99) {
      setProgressError('Informe um valor acumulado válido.');
      return;
    }
    setProgressError('');
    setMutating(true);
    try {
      const saved = await updateGoalProgress(goal.id, amount);
      setGoals((current) => current.map((item) => item.id === saved.id ? saved : item));
      showToast({ kind: 'success', title: 'Progresso atualizado', message: goal.name });
    } catch {
      setProgressError('Não foi possível atualizar o progresso. Tente novamente.');
    } finally {
      setMutating(false);
    }
  }

  function openForm(goal: Goal | null) {
    setError('');
    setDetailId(undefined);
    setEditing(goal);
  }

  function closeForm() {
    setEditing(undefined);
    setError('');
  }

  function refreshList() {
    setError('');
    setListAttempt((attempt) => attempt + 1);
    setRefresh((attempt) => attempt + 1);
  }

  function progressFor(goal: Goal) {
    const metric = goalMetric(goal.type);
    const source = metric ? metrics[metric] : undefined;
    const amount = metric
      ? (source?.status === 'ready' ? source.amount + goal.manualAmount : null)
      : goal.manualAmount;
    const reached = amount !== null && Math.round(amount * 100) >= Math.round(goal.target * 100);
    const overdue = goal.deadline !== '' && goal.deadline < today;
    const percent = amount === null ? 0 : Math.max(0, Math.min(100, amount / goal.target * 100));
    const status = source?.status === 'error' ? 'Dados indisponíveis'
      : amount === null ? 'Aguardando dados'
        : reached ? 'Meta atingida' : overdue ? 'Prazo encerrado' : 'Em andamento';
    return { amount, reached, percent, status, failed: source?.status === 'error' };
  }

  const lastPage = Math.max(1, Math.ceil(goals.length / pageSize));
  const currentPage = Math.min(page, lastPage);
  const pageGoals = goals.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const detailGoal = goals.find((goal) => goal.id === detailId);
  const detail = detailGoal ? progressFor(detailGoal) : null;
  const listBusy = listStatus === 'loading' || mutating;

  return (
    <main className="private-page goals-page">
      <header className="private-page__header">
        <div className="private-page__heading">
          <span className="private-page__heading-icon">
            <Target size="var(--icon-size-21)" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div>
            <span className="eyebrow">Organização financeira</span>
            <h1>Metas financeiras</h1>
            <p>Acompanhe seus objetivos e planeje seus aportes.</p>
          </div>
        </div>
        <Button icon={<CirclePlus size="var(--icon-size-17)" />} iconPosition="leading"
          disabled={listStatus !== 'ready' || mutating} onClick={() => openForm(null)}>
          Nova meta
        </Button>
      </header>

      {error && editing === undefined && <MessageAlert kind="error" message={error} onDismiss={() => setError('')} />}

      <section aria-labelledby="goals-list-title" className="transaction-list">
        <header className="transaction-list__header">
          <div>
            <h2 id="goals-list-title">Minhas metas</h2>
            <p>Abra os detalhes de uma meta para ver o progresso e o plano de aportes.</p>
          </div>
        </header>
        <div className="transaction-table-wrap">
          <table className="transaction-table goals-table">
            <thead>
              <tr>
                <th scope="col">Meta</th>
                <th scope="col">Valor-alvo</th>
                <th scope="col">Progresso</th>
                <th scope="col">Data-alvo</th>
                <th scope="col">Situação</th>
                <th scope="col"><span className="visually-hidden">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              {listStatus !== 'ready' || !pageGoals.length ? (
                <tr>
                  <td className="transaction-table__state" colSpan={6}>
                    {listStatus === 'loading' ? (
                      <div className="table-loading" role="status">
                        <span className="loading-spinner loading-spinner--table" aria-hidden="true" />
                        <span>Carregando metas…</span>
                      </div>
                    ) : listStatus === 'error' ? (
                      <div className="transaction-empty" role="alert">
                        <strong>Não foi possível carregar as metas.</strong>
                        <Button size="small" variant="secondary" onClick={refreshList}>Tentar novamente</Button>
                      </div>
                    ) : (
                      <div className="transaction-empty">
                        <span className="transaction-empty__icon"><Target size="var(--icon-size-22)" aria-hidden="true" /></span>
                        <strong>Nenhuma meta cadastrada</strong>
                        <p>Defina um valor para uma compra, sua reserva ou seus investimentos.</p>
                        <Button size="small" variant="secondary" onClick={() => openForm(null)}>Criar meta</Button>
                      </div>
                    )}
                  </td>
                </tr>
              ) : pageGoals.map((goal) => {
                const { amount, percent, reached, status } = progressFor(goal);
                return (
                  <tr key={goal.id}>
                    <td>
                      <div className="transaction-table__name">
                        <span className="transaction-type-icon"><Target size="var(--icon-size-16)" aria-hidden="true" /></span>
                        <div className="goals-table__name">
                          <strong>{goal.name}</strong>
                          <small>{goalTypes[goal.type].label}</small>
                        </div>
                      </div>
                    </td>
                    <td className="financial-amount">{formatCurrency(goal.target)}{goal.type === 'dividends' ? ' / mês' : ''}</td>
                    <td>
                      {amount === null ? '—' : (
                        <div className="goals-table__progress">
                          <span>{formatCurrency(amount)} · {progressText(percent)}</span>
                          <progress aria-label={`Progresso de ${goal.name}`} value={percent} max={100} />
                        </div>
                      )}
                    </td>
                    <td className="transaction-table__date">{goal.deadline ? formatDateOnly(goal.deadline) : '—'}</td>
                    <td><span className={reached ? 'goal-status goal-status--reached' : 'goal-status'}>{status}</span></td>
                    <td className="transaction-table__actions">
                      <IconButton icon={<Eye size="var(--icon-size-16)" />} label={`Ver detalhes de ${goal.name}`} disabled={mutating} onClick={() => { setProgressError(''); setDetailId(goal.id); }} />
                      <IconButton icon={<Pencil size="var(--icon-size-16)" />} label={`Editar meta: ${goal.name}`} disabled={mutating} onClick={() => openForm(goal)} />
                      <IconButton className="transaction-table__delete" icon={<Trash2 size="var(--icon-size-16)" />} label={`Excluir meta: ${goal.name}`} disabled={mutating} onClick={() => {
                        setDeleteError('');
                        setDeleting(goal);
                      }} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <footer className="transaction-pagination">
          <span>{pageGoals.length} de {goals.length} metas</span>
          <div className="transaction-pagination__controls">
            <IconButton disabled={currentPage <= 1 || listBusy} icon={<ArrowLeft size="var(--icon-size-16)" />} label="Página anterior" onClick={() => setPage(currentPage - 1)} />
            <span>Página <strong>{currentPage}</strong></span>
            <IconButton disabled={currentPage >= lastPage || listBusy} icon={<ArrowRight size="var(--icon-size-16)" />} label="Próxima página" onClick={() => setPage(currentPage + 1)} />
            <Button disabled={listBusy} size="small" variant="text" onClick={refreshList}>Atualizar</Button>
          </div>
        </footer>
      </section>

      {deleting && (
        <DeleteGoalModal
          name={deleting.name}
          error={deleteError}
          isDeleting={mutating}
          onCancel={() => setDeleting(undefined)}
          onConfirm={() => void remove(deleting)}
        />
      )}

      {editing !== undefined && (
        <GoalFormSidebar key={editing?.id ?? 'new'} goal={editing} today={today} saving={mutating} saveError={error} onSave={save} onCancel={closeForm} />
      )}

      {detailGoal && detail && (
        <GoalDrawer title={detailGoal.name} label={goalTypes[detailGoal.type].label} busy={mutating} onClose={() => setDetailId(undefined)}>
          <div className="transaction-detail goals-detail">
            <div className="transaction-detail__amount">
              <span>{detail.status}</span>
              <strong>{detail.amount === null ? '—' : formatCurrency(detail.amount)}</strong>
              {detail.amount !== null && (
                <>
                  <span>{progressText(detail.percent)} da meta concluída</span>
                  <progress aria-label={`Progresso de ${detailGoal.name}`} value={detail.percent} max={100} />
                </>
              )}
            </div>
            <dl className="transaction-detail__list">
              <div><dt>Valor-alvo</dt><dd>{formatCurrency(detailGoal.target)}{detailGoal.type === 'dividends' ? ' / mês' : ''}</dd></div>
              {detail.amount !== null && <div><dt>Quanto falta</dt><dd>{formatCurrency(Math.max(0, detailGoal.target - detail.amount))}</dd></div>}
              {detailGoal.deadline && <div><dt>Data-alvo</dt><dd>{formatDateOnly(detailGoal.deadline)}</dd></div>}
              {detailGoal.budget !== null && <div><dt>Aporte disponível</dt><dd>{formatCurrency(detailGoal.budget)} / mês</dd></div>}
            </dl>
            <p className="goals-field-note">{goalTypes[detailGoal.type].source}</p>
            {hasManualAmount(detailGoal.type) ? (
              <form className="goals-plan__cdi goals-progress-form" onSubmit={(event) => void recordProgress(event, detailGoal)}>
                <InputNumber
                  key={`${detailGoal.id}-${detailGoal.manualAmount}`}
                  id="goal-progress-amount"
                  name="amount"
                  label={goalAmountLabel(detailGoal.type)}
                  min="0"
                  max="999999999999.99"
                  step="0.01"
                  defaultValue={detailGoal.manualAmount}
                  required
                  disabled={mutating}
                />
                <Button type="submit" size="small" variant="secondary" disabled={mutating}>
                  {mutating ? 'Salvando…' : 'Atualizar progresso'}
                </Button>
                <p className="goals-field-note">Informe o total acumulado, incluindo o novo aporte.</p>
                {progressError && <MessageAlert kind="error" message={progressError} />}
              </form>
            ) : (
              <p className="goals-field-note">
                Registre os proventos recebidos em <Link to="/app/lancamentos">Ganhos e gastos</Link> para atualizar a meta deste mês.
              </p>
            )}
            {detail.failed && (
              <div className="goals-detail__feedback">
                <MessageAlert kind="error" message="Não foi possível consultar o progresso." />
                <Button size="small" variant="secondary" onClick={() => setRefresh((attempt) => attempt + 1)}>Tentar novamente</Button>
              </div>
            )}
            {detailGoal.deadline >= today && allowsPlan(detailGoal.type) && detail.amount !== null && !detail.reached && (
              <GoalPlan
                key={JSON.stringify([detailGoal.id, detailGoal.deadline, detailGoal.target, detailGoal.budget, detail.amount, today])}
                goalId={detailGoal.id}
              />
            )}
          </div>
          <footer className="transaction-form__actions">
            <Button disabled={mutating} variant="secondary" onClick={() => setDetailId(undefined)}>Fechar</Button>
            <Button disabled={mutating} onClick={() => openForm(detailGoal)}>Editar meta</Button>
          </footer>
        </GoalDrawer>
      )}
    </main>
  );
}

export default function GoalsPage() {
  const { user } = useAuth();
  return user ? <GoalsPageContent key={user.id} userId={user.id} /> : null;
}
