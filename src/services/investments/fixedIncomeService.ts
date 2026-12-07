import { apiJsonRequest, apiRequest } from '../api/apiClient';

const path = '/api/v1/investments/fixed-income/';

export interface FixedIncomeInput {
  asset: string;
  bank: string;
  product: string;
  indexer: string;
  rate: string | null;
  reference_rate: string | null;
  amount: string;
  invested_at: string;
  maturity_date: string | null;
}

export interface FixedIncomeInvestment extends FixedIncomeInput {
  id: number;
  type: 'fixed' | 'treasury';
  confirmed_yield: string;
  balance: string;
  available_yield: string;
  daily_estimate: string | null;
  monthly_estimate: string | null;
}

export interface FixedIncomeCatalog {
  products: { value: string; label: string; indexers: string[]; requires_maturity: boolean }[];
  indexers: { value: string; label: string }[];
}

export type FixedIncomeUpdateKind = 'return' | 'monthly' | 'principal';
export type FixedIncomeWithdrawalKind = 'out_base' | 'out_yield' | 'out_total';

export interface FixedIncomeEntry {
  id: number;
  kind: FixedIncomeUpdateKind | FixedIncomeWithdrawalKind;
  date: string;
  amount: string;
}

export function loadFixedIncome(signal: AbortSignal) {
  return Promise.all([
    apiRequest<FixedIncomeInvestment[]>(path, { signal }),
    apiRequest<FixedIncomeCatalog>(`${path}catalog/`, { signal }),
  ]);
}

export function saveFixedIncome(input: FixedIncomeInput, id?: number) {
  return apiJsonRequest<FixedIncomeInvestment>(id ? `${path}${id}/` : path, id ? 'PUT' : 'POST', input);
}

export function listFixedIncomeEntries(id: number, signal: AbortSignal) {
  return apiRequest<FixedIncomeEntry[]>(`${path}${id}/entries/`, { signal });
}

export function saveFixedIncomeEntry(id: number, entry: Pick<FixedIncomeEntry, 'date' | 'amount'> & { kind: FixedIncomeUpdateKind }) {
  return apiJsonRequest<FixedIncomeInvestment>(`${path}${id}/entries/`, 'PUT', entry);
}


export function withdrawFixedIncome(
  id: number, withdrawal: { amount: string; request_id: string },
) {
  return apiJsonRequest<FixedIncomeInvestment>(`${path}${id}/entries/`, 'POST', { ...withdrawal, kind: 'out_total' });
}

export function getFixedIncomeReference(indexer: string, signal: AbortSignal) {
  return apiRequest<{ date: string; rate: string }>(`${path}reference/${indexer}/`, { signal });
}

export function fixedIncomeError(error: unknown) {
  return error instanceof Error ? error.message : 'Não foi possível concluir a operação.';
}
