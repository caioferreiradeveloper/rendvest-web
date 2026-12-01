import type {
  Transaction,
  TransactionPayload,
  TransactionType,
} from '@interface/transaction';
import { apiJsonRequest, apiRequest } from '../api/apiClient';
import type { TransactionBank } from '@config/transactionBanks';

const transactionsBasePath = '/api/v1/transactions/';

export interface TransactionPage {
  results: Transaction[];
  count: number | null;
  hasNext: boolean;
}

export interface TransactionListParams {
  page: number;
  pageSize: number;
  type?: TransactionType | '';
  typeBank?: TransactionBank;
  invoice?: string;
  invoiceMonth?: string;
}

function parseTransactionType(value: unknown): TransactionType {
  if (value === 'income' || value === 'expense') {
    return value;
  }
  throw new Error('A API retornou um tipo de lançamento inválido.');
}

function parseTransactionBank(value: unknown): TransactionBank {
  if (
    value === '' ||
    value === 'banco_do_brasil' ||
    value === 'bradesco' ||
    value === 'btg_pactual' ||
    value === 'c6_bank' ||
    value === 'caixa' ||
    value === 'inter' ||
    value === 'itau' ||
    value === 'mercado_pago' ||
    value === 'nubank' ||
    value === 'pagbank' ||
    value === 'picpay' ||
    value === 'santander' ||
    value === 'sicoob' ||
    value === 'sicredi' ||
    value === 'other'
  ) {
    return value;
  }
  throw new Error('A API retornou um banco inválido para o lançamento.');
}

function parseTransaction(value: unknown): Transaction {
  if (typeof value !== 'object' || value === null) {
    throw new Error('A API retornou um lançamento em formato inválido.');
  }

  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== 'string' ||
    (record.type !== 'income' && record.type !== 'expense') ||
    (typeof record.amount !== 'string' && typeof record.amount !== 'number') ||
    typeof record.category !== 'string' ||
    typeof record.occurred_at !== 'string'
  ) {
    throw new Error('A API retornou um lançamento sem os campos esperados.');
  }

  return {
    id: record.id,
    type: parseTransactionType(record.type),
    bank: parseTransactionBank(record.bank ?? ''),
    amount: String(record.amount),
    category: record.category,
    description:
      typeof record.description === 'string' ? record.description : '',
    occurred_at: record.occurred_at,
    invoice: typeof record.invoice === 'string' ? record.invoice : null,
    invoice_month: typeof record.invoice_month === 'string' ? record.invoice_month : null,
    ...(typeof record.created_at === 'string'
      ? { created_at: record.created_at }
      : {}),
    ...(typeof record.updated_at === 'string'
      ? { updated_at: record.updated_at }
      : {}),
  };
}

function parseTransactionPage(payload: unknown): TransactionPage {
  if (Array.isArray(payload)) {
    return {
      results: payload.map(parseTransaction),
      count: payload.length,
      hasNext: false,
    };
  }

  if (typeof payload !== 'object' || payload === null) {
    throw new Error('A API retornou uma lista de lançamentos inválida.');
  }

  const record = payload as Record<string, unknown>;
  if (!Array.isArray(record.results)) {
    throw new Error('A API retornou uma lista de lançamentos inválida.');
  }

  if (
    record.next !== undefined &&
    record.next !== null &&
    typeof record.next !== 'string'
  ) {
    throw new Error('A API retornou um endereço de paginação inválido.');
  }

  if (
    record.count !== undefined &&
    (typeof record.count !== 'number' ||
      !Number.isInteger(record.count) ||
      record.count < 0)
  ) {
    throw new Error('A API retornou uma contagem de lançamentos inválida.');
  }

  return {
    results: record.results.map(parseTransaction),
    count: typeof record.count === 'number' ? record.count : null,
    hasNext: typeof record.next === 'string',
  };
}

export async function listTransactions(
  params: TransactionListParams,
  signal?: AbortSignal,
): Promise<TransactionPage> {
  const query = new URLSearchParams({
    page: String(params.page),
    page_size: String(params.pageSize),
  });
  if (params.type !== undefined) {
    query.set('type', params.type);
  }
  if (params.typeBank !== undefined) {
    query.set('type_bank', params.typeBank);
  }

  if (params.invoice) {
    query.set('invoice', params.invoice);
  }
  if (params.invoiceMonth) {
    query.set('invoice_month', params.invoiceMonth);
  }

  const payload = await apiRequest<unknown>(
    `${transactionsBasePath}?${query.toString()}`,
    { signal },
  );
  const result = parseTransactionPage(payload);
  if (!Array.isArray(payload)) {
    return result;
  }

  const start = (params.page - 1) * params.pageSize;
  return {
    ...result,
    results: result.results.slice(start, start + params.pageSize),
    hasNext: start + params.pageSize < result.results.length,
  };
}

export async function getTransactionDetail(
  id: string,
  type: TransactionType,
): Promise<Transaction> {
  const payload = await apiRequest<unknown>(
    `${transactionsBasePath}${encodeURIComponent(id)}/`,
  );
  const transaction = parseTransaction(payload);

  if (transaction.type !== type) {
    throw new Error('A API retornou um lançamento de tipo inesperado.');
  }

  return transaction;
}

export function createTransaction(
  transaction: TransactionPayload,
): Promise<unknown> {
  return apiJsonRequest(`${transactionsBasePath}create/`, 'POST', transaction);
}

export function updateTransaction(
  id: string,
  transaction: TransactionPayload,
): Promise<unknown> {
  return apiJsonRequest(
    `${transactionsBasePath}update/${encodeURIComponent(id)}/`,
    'PATCH',
    transaction,
  );
}

export function deleteTransaction(id: string): Promise<unknown> {
  return apiRequest(
    `${transactionsBasePath}delete/${encodeURIComponent(id)}/`,
    { method: 'DELETE' },
  );
}
