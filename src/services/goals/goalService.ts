import { apiJsonRequest, apiRequest } from '@services/api/apiClient';
import { goalTypes, type Goal } from '@pages/private/Goals/goalModel';

const goalsPath = '/api/v1/goals/';

interface ApiGoal {
  id: string;
  name: string;
  type: Goal['type'];
  target: string;
  manual_amount: string;
  deadline: string | null;
  budget: string | null;
}

function toGoal(data: ApiGoal): Goal {
  return {
    id: data.id,
    name: data.name,
    type: data.type,
    target: Number(data.target),
    manualAmount: Number(data.manual_amount),
    deadline: data.deadline ?? '',
    budget: data.budget === null ? null : Number(data.budget),
  };
}

export async function saveGoal(goal: Goal, editing: boolean, signal?: AbortSignal) {
  const path = editing ? `${goalsPath}${encodeURIComponent(goal.id)}/` : goalsPath;
  const data = await apiJsonRequest<ApiGoal>(path, editing ? 'PATCH' : 'POST', {
    ...(editing ? {} : { id: goal.id }),
    name: goal.name,
    type: goal.type,
    target: goal.target.toFixed(2),
    manual_amount: goal.manualAmount.toFixed(2),
    deadline: goal.deadline || null,
    budget: goal.budget?.toFixed(2) ?? null,
  }, { signal });
  return toGoal(data);
}

export async function updateGoalProgress(id: string, amount: number) {
  const goal = await apiJsonRequest<ApiGoal>(
    `${goalsPath}${encodeURIComponent(id)}/`,
    'PATCH',
    { manual_amount: amount.toFixed(2) },
  );
  return toGoal(goal);
}

export function deleteGoal(id: string) {
  return apiRequest<void>(`${goalsPath}${encodeURIComponent(id)}/`, { method: 'DELETE' });
}

function isLegacyGoal(value: unknown): value is Goal {
  if (typeof value !== 'object' || value === null) return false;
  const goal = value as Goal;
  return typeof goal.id === 'string' && typeof goal.name === 'string' &&
    Object.hasOwn(goalTypes, goal.type) && Number.isFinite(goal.target) && goal.target > 0 &&
    Number.isFinite(goal.manualAmount) && goal.manualAmount >= 0 &&
    typeof goal.deadline === 'string' && (goal.deadline === '' || /^\d{4}-\d{2}-\d{2}$/.test(goal.deadline)) &&
    (goal.budget === null || (Number.isFinite(goal.budget) && goal.budget >= 0));
}

async function importLocalGoals(userId: string, signal: AbortSignal) {
  const key = `rendvest.goals.v1.${userId}`;
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return;
  }
  if (raw === null) return;

  const goals: unknown = JSON.parse(raw);
  if (!Array.isArray(goals) || !goals.every(isLegacyGoal)) {
    throw new Error('Não foi possível importar as metas salvas neste navegador.');
  }

  for (const goal of goals) {
    signal.throwIfAborted();
    await saveGoal(goal, false, signal);
  }

  signal.throwIfAborted();
  try {
    if (window.localStorage.getItem(key) === raw) window.localStorage.removeItem(key);
  } catch {
    // The API deduplicates subsequent imports by account and goal ID.
  }
}

export async function listGoals(userId: string, signal: AbortSignal) {
  await importLocalGoals(userId, signal);
  const data = await apiRequest<ApiGoal[]>(goalsPath, { signal });
  return data.map(toGoal);
}

export type GoalVariableScenario = {
  name: string;
  tickers: string[];
} & (
  { monthly: null }
  | {
    monthly: number;
    budget_gap: number | null;
    total_contributed: number;
    total_income: number;
    ending_balance: number;
    timeline: { date: string; income: number; balance: number }[];
  }
);

export interface GoalInvestmentPlan {
  months: number;
  cdi_percent: number;
  saved_at: string;
  asset_selection: string;
  variable_scenarios: GoalVariableScenario[];
  variable_method: string;
  remaining: number;
  monthly_reference: number | null;
  monthly_budget_gap: number | null;
  scenarios: {
    name: string;
    detail: string;
    monthly: number | null;
    rate: { value: number; date: string } | null;
    rate_label: string | null;
  }[];
  allocations: { name: string; percent: number; monthly?: number }[];
  market: {
    ticker: string;
    kind: string;
    price: number | null;
    quote_date: string | null;
    dividend_date_basis: 'payment' | 'ex';
    last_payment: { date: string; amount: number; label: string } | null;
    yield_12m_pct: number | null;
  }[];
  description: { summary: string; fixed_income: string; variable_income: string; next_steps: string };
  generated: boolean;
  method: string;
  portfolio_note: string;
  sources: { label: string; url: string }[];
}

export async function loadGoalInvestmentPlan(
  goalId: string,
  cdiPercent: number | undefined,
  signal: AbortSignal,
) {
  const plan = await apiJsonRequest<GoalInvestmentPlan>(
    `${goalsPath}${encodeURIComponent(goalId)}/investment-plan/`,
    'POST',
    { cdi_percent: cdiPercent?.toFixed(2) },
    { signal },
  );
  if (!plan?.description || !Array.isArray(plan.scenarios) || !Array.isArray(plan.market) ||
      !Array.isArray(plan.allocations) || !Array.isArray(plan.sources) || !Array.isArray(plan.variable_scenarios)) {
    throw new Error('O servidor não retornou o plano de investimento.');
  }
  return plan;
}
