import { useEffect, useLayoutEffect, useRef, useState, type ClipboardEvent } from 'react';
import { groupThousands } from '../../../utils/formatters';
import type { InputNumberProps } from './InputNumber';
import FieldShell, { getFieldDescriptionIds } from './FieldShell';

interface InputCurrencyProps extends Omit<InputNumberProps,
  'onChange' | 'value' | 'defaultValue' | 'step' | 'inputMode'> {
  value?: string | number;
  defaultValue?: string | number;
  onValueChange?: (value: string) => void;
  allowNegative?: boolean;
}

// Seventeen digits in reais cover the quadrillion range.
const maxDigits = 19;

function decimalFromDigits(digits: string): string {
  if (!digits) return '';
  const padded = digits.padStart(3, '0');
  return `${padded.slice(0, -2).replace(/^0+(?=\d)/, '')}.${padded.slice(-2)}`;
}

function normalizeDecimal(value: string | number, signed = false): string {
  if (value === '') return '';
  if (value === '-' && signed) return '-';
  const match = /^(-?)(\d*)(?:\.(\d{0,2}))?$/.exec(String(value));
  if (!match || (match[1] && !signed)) return '';
  return match[1] + decimalFromDigits(`${match[2]}${(match[3] ?? '').padEnd(2, '0')}`);
}

function displayDecimal(value: string): string {
  if (!value || value === '-') return value;
  const [whole, fraction] = value.split('.');
  return `${groupThousands(whole)},${fraction}`;
}

export default function InputCurrency({
  id, label, hint, error, fieldClassName, name, value, defaultValue = '',
  min, max, required, disabled, onValueChange, allowNegative = false, placeholder = '0,00', ...inputProps
}: InputCurrencyProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localValue, setLocalValue] = useState(() => normalizeDecimal(defaultValue, allowNegative));
  const decimal = value === undefined ? localValue : normalizeDecimal(value, allowNegative);

  useEffect(() => {
    const form = inputRef.current?.form;
    function reset() {
      setLocalValue(normalizeDecimal(defaultValue, allowNegative));
    }
    form?.addEventListener('reset', reset);
    return () => form?.removeEventListener('reset', reset);
  }, [defaultValue, allowNegative]);

  useLayoutEffect(() => {
    const cents = (amount: string) => BigInt(amount.replace('.', ''));
    const minimum = min === undefined ? '' : normalizeDecimal(min, allowNegative);
    const maximum = max === undefined ? '' : normalizeDecimal(max, allowNegative);
    let message = '';
    if (decimal === '-') {
      message = 'Informe um valor monetário válido.';
    } else if (decimal && minimum && cents(decimal) < cents(minimum)) {
      message = `Informe um valor de pelo menos R$ ${displayDecimal(minimum)}.`;
    } else if (decimal && maximum && cents(decimal) > cents(maximum)) {
      message = `Informe um valor de até R$ ${displayDecimal(maximum)}.`;
    }
    inputRef.current?.setCustomValidity(message);
  }, [decimal, min, max, allowNegative]);

  function update(next: string) {
    if (next.replace(/\D/g, '').length > maxDigits) return;
    if (value === undefined) setLocalValue(next);
    onValueChange?.(next);
  }

  function paste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const text = event.clipboardData.getData('text').trim().replace(/^R\$\s*/, '');
    if (!/^-?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$|^-?\d+\.\d{1,2}$/.test(text)) return;
    if (!allowNegative && text.startsWith('-')) return;
    const canonical = text.includes(',') || /\.\d{3}$/.test(text)
      ? text.replace(/\./g, '').replace(',', '.')
      : text;
    update(normalizeDecimal(canonical, allowNegative));
  }

  return (
    <FieldShell className={fieldClassName} error={error} hint={hint} id={id} label={label} required={required}>
      <input
        {...inputProps}
        ref={inputRef}
        id={id}
        className="field-control"
        type="text"
        inputMode={allowNegative ? 'text' : 'numeric'}
        aria-describedby={getFieldDescriptionIds(id, hint, error)}
        aria-invalid={Boolean(error)}
        required={required}
        disabled={disabled}
        placeholder={placeholder}
        value={displayDecimal(decimal)}
        onChange={(event) => {
          const text = event.target.value;
          const digits = text.replace(/\D/g, '');
          const sign = allowNegative && text.includes('-') ? '-' : '';
          const deletingZero = Boolean(decimal) && Number(decimal) === 0 && digits.length < 3;
          update(deletingZero ? sign : sign + decimalFromDigits(digits));
        }}
        onPaste={paste}
      />
      {name && <input type="hidden" name={name} value={decimal} disabled={disabled} />}
    </FieldShell>
  );
}
