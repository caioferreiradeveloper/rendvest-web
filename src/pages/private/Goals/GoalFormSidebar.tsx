import { useState, type FormEvent } from 'react';
import { InputDate, InputNumber, InputText, SelectField } from '@components/forms/fields';
import MessageAlert from '@components/ui/MessageAlert';
import { Button } from '@components/ui/buttons';
import { allowsPlan, goalAmountLabel, goalTypes, hasManualAmount, monthsUntil, type Goal, type GoalType } from './goalModel';

import GoalDrawer from './GoalDrawer';

const goalOptions = (Object.keys(goalTypes) as GoalType[]).map((value) => ({ value, label: goalTypes[value].label }));
const maxAmount = 999_999_999_999.99;

export default function GoalFormSidebar({ goal, today, saving, saveError, onSave, onCancel }: {
  goal: Goal | null; today: string; saving: boolean; saveError: string; onSave: (goal: Goal) => void; onCancel: () => void;
}) {
  const [id] = useState(() => goal?.id ?? crypto.randomUUID());
  const [type, setType] = useState<GoalType>(goal?.type ?? 'purchase');
  const [deadline, setDeadline] = useState(goal?.deadline ?? '');
  const [error, setError] = useState('');

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get('name') ?? '').trim();
    const target = Number(fields.get('target'));
    const manualAmount = Number(fields.get('manualAmount'));
    const rawBudget = fields.get('budget');
    const budget = rawBudget ? Number(rawBudget) : null;
    if (!name || !Number.isFinite(target) || target <= 0 || !Number.isFinite(manualAmount) ||
      (budget !== null && !Number.isFinite(budget))) {
      setError('Informe um nome e valores válidos para a meta.');
      return;
    }
    const submittedDeadline = String(fields.get('deadline') ?? '');
    if (submittedDeadline && monthsUntil(today, submittedDeadline) > 600) {
      setError('Escolha um prazo de até 50 anos.');
      return;
    }
    setError('');
    onSave({ id, name, type, target, manualAmount, deadline: submittedDeadline, budget });
  }

  return (
    <GoalDrawer title={goal ? 'Editar meta' : 'Nova meta'} busy={saving} onClose={onCancel}>
      <form className="transaction-form" onSubmit={submit}>
        <div className="transaction-form__fields">
          <InputText id="goal-name" name="name" label="Nome da meta" placeholder="Ex. Comprar um carro"
            defaultValue={goal?.name} required maxLength={100} autoFocus disabled={saving} fieldClassName="form-grid__item--span-4" />
          <SelectField
            id="goal-type"
            label="Tipo de meta"
            options={goalOptions}
            value={type}
            onChange={setType}
            disabled={saving}
            fieldClassName="form-grid__item--span-4"
          />
          <InputNumber id="goal-target" name="target" label={type === 'dividends' ? 'Meta mensal (R$)' : 'Valor da meta (R$)'}
            min="0.01" max={maxAmount} step="0.01" defaultValue={goal?.target} required disabled={saving} fieldClassName="form-grid__item--span-2" />
          {hasManualAmount(type) && (
            <InputNumber key={type} id="goal-amount" name="manualAmount" label={goalAmountLabel(type)}
              min="0" max={maxAmount} step="0.01" defaultValue={goal?.type === type ? goal.manualAmount : 0} required disabled={saving} fieldClassName="form-grid__item--span-2" />
          )}
          {type !== 'dividends' && (
            <InputDate id="goal-deadline" name="deadline" label="Data-alvo (opcional)"
              min={goal?.deadline && goal.deadline < today ? goal.deadline : today}
              value={deadline} onChange={(event) => setDeadline(event.target.value)} disabled={saving} fieldClassName="form-grid__item--span-2" />
          )}
          {allowsPlan(type) && deadline && (
            <InputNumber id="goal-budget" name="budget" label="Aporte disponível (R$/mês)"
              min="0" max={maxAmount} step="0.01" defaultValue={goal?.budget ?? undefined} disabled={saving} fieldClassName="form-grid__item--span-2" />
          )}
          <p className="goals-field-note form-grid__item--span-4">{goalTypes[type].source}</p>
        </div>
        {(error || saveError) && <MessageAlert kind="error" message={error || saveError} />}
        <footer className="transaction-form__actions">
          <Button type="button" variant="secondary" disabled={saving} onClick={onCancel}>Cancelar</Button>
          <Button type="submit" disabled={saving}>{saving ? 'Salvando…' : 'Salvar meta'}</Button>
        </footer>
      </form>
    </GoalDrawer>
  );
}
