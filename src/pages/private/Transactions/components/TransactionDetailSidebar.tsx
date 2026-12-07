// React imports
import { useEffect } from 'react';
import { Eye, X } from 'lucide-react';

// Component imports
import { Button, IconButton } from '@components/ui/buttons';

// Config imports
import { getTransactionBankLabel } from '@config/transactionBanks';

// Utility imports
import { formatCurrency, formatDateTime } from '../../../../utils/formatters';

// Interface imports
import type { TransactionDetailSidebarProps } from '../interfaces';


// Exported page component - TransactionDetailSidebar
export default function TransactionDetailSidebar({
  transaction,
  onClose,
  onEdit,
  onDelete,
}: TransactionDetailSidebarProps) {

  // Effect to handle closing the sidebar on Escape key press and preventing body scroll
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  // Determine if the transaction is of type 'income' for styling purposes
  const isIncome = transaction.type === 'income';

  // Render the transaction detail sidebar with transaction information and action buttons
  return (
    <div className="transaction-drawer">
      <button
        aria-label="Fechar detalhes"
        className="transaction-drawer__backdrop"
        onClick={onClose}
        type="button"
      />
      <aside
        aria-labelledby="transaction-detail-title"
        aria-modal="true"
        className="transaction-drawer__panel"
        role="dialog"
      >
        <header className="transaction-drawer__header">
          <div>
            <span className="eyebrow">
              <Eye size="var(--icon-size-13)" aria-hidden="true" />
              Detalhes do lançamento
            </span>
            <h2 id="transaction-detail-title">
              {transaction.description || transaction.category}
            </h2>
            <p>Consulte as informações desta movimentação.</p>
          </div>
          <IconButton
            icon={<X size="var(--icon-size-18)" />}
            label="Fechar detalhes"
            onClick={onClose}
          />
        </header>

        <div className="transaction-detail">
          <div
            className={`transaction-detail__amount ${
              isIncome
                ? 'transaction-detail__amount--income'
                : 'transaction-detail__amount--expense'
            }`}
          >
            <span>{isIncome ? 'Ganho' : 'Gasto'}</span>
            <strong>
              {isIncome ? '+' : '−'}
              {formatCurrency(transaction.amount)}
            </strong>
          </div>
          <dl className="transaction-detail__list">
            <div>
              <dt>Categoria</dt>
              <dd>{transaction.category}</dd>
            </div>
            <div>
              <dt>Banco</dt>
              <dd>{getTransactionBankLabel(transaction.bank)}</dd>
            </div>
            <div>
              <dt>Data e horário</dt>
              <dd>{formatDateTime(transaction.occurred_at)}</dd>
            </div>
            <div>
              <dt>Descrição</dt>
              <dd>{transaction.description || 'Sem descrição'}</dd>
            </div>
            <div>
              <dt>Criado em</dt>
              <dd>
                {transaction.created_at
                  ? formatDateTime(transaction.created_at)
                  : 'Não informado'}
              </dd>
            </div>
            <div>
              <dt>Última atualização</dt>
              <dd>
                {transaction.updated_at
                  ? formatDateTime(transaction.updated_at)
                  : 'Não informado'}
              </dd>
            </div>
          </dl>
        </div>

        <footer className="transaction-form__actions">
          {transaction.investment_generated ? (
            <span>Lançamento gerado pelos investimentos.</span>
          ) : (
            <>
              <Button onClick={onDelete} variant="secondary">Excluir</Button>
              <Button onClick={onEdit} iconPosition="leading">Editar lançamento</Button>
            </>
          )}
        </footer>
      </aside>
    </div>
  );
}
