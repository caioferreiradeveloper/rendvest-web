import { useLayoutEffect, useRef, type ClipboardEvent } from 'react';
import type { InputNumberProps } from './InputNumber';
import FieldShell, { getFieldDescriptionIds } from './FieldShell';
import { groupThousands } from '../../../utils/formatters';

interface InputDecimalProps extends Omit<InputNumberProps,
  'type' | 'value' | 'defaultValue' | 'name' | 'onChange' | 'step'> {
  value: string;
  decimalPlaces: number;
  onValueChange: (value: string) => void;
}

function formatDecimal(value: string, decimalPlaces: number): string {
  if (!value) return '';
  const [whole, fraction = ''] = value.split('.');
  return `${groupThousands(whole)},${fraction.padEnd(decimalPlaces, '0')}`;
}

export default function InputDecimal({
  id, label, hint, error, fieldClassName, value, decimalPlaces, min, max, required,
  onValueChange, ...inputProps
}: InputDecimalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const displayValue = formatDecimal(value, decimalPlaces);

  useLayoutEffect(() => {
    let message = '';
    if (value && min !== undefined && Number(value) < Number(min)) {
      message = `Informe um valor de pelo menos ${formatDecimal(String(min), decimalPlaces)}.`;
    } else if (value && max !== undefined && Number(value) > Number(max)) {
      message = `Informe um valor de até ${formatDecimal(String(max), decimalPlaces)}.`;
    }
    inputRef.current?.setCustomValidity(message);
  }, [value, min, max, decimalPlaces]);

  function updateFromDigits(text: string) {
    const digits = text.replace(/\D/g, '');
    const deletingZero = value !== '' && Number(value) === 0 && digits.length <= decimalPlaces;
    if (!digits || deletingZero) {
      onValueChange('');
      return;
    }
    if (digits.length > 17 + decimalPlaces) return;

    const padded = digits.padStart(decimalPlaces + 1, '0');
    const whole = padded.slice(0, -decimalPlaces).replace(/^0+(?=\d)/, '');
    onValueChange(`${whole}.${padded.slice(-decimalPlaces)}`);
  }

  function paste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const text = event.clipboardData.getData('text').trim();
    if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$|^\d+\.\d+$/.test(text)) return;

    const grouped = /^\d{1,3}(?:\.\d{3})+$/.test(text);
    const canonical = text.includes(',') || grouped
      ? text.replace(/\./g, '').replace(',', '.')
      : text;
    const [whole, fraction = ''] = canonical.split('.');
    if (whole.length <= 17 && fraction.length <= decimalPlaces) {
      onValueChange(`${whole}.${fraction.padEnd(decimalPlaces, '0')}`);
    }
  }

  return (
    <FieldShell className={fieldClassName} error={error} hint={hint} id={id} label={label} required={required}>
      <input
        {...inputProps}
        ref={inputRef}
        id={id}
        type="text"
        inputMode="numeric"
        className="field-control"
        aria-describedby={getFieldDescriptionIds(id, hint, error)}
        aria-invalid={Boolean(error)}
        required={required}
        value={displayValue}
        onChange={(event) => updateFromDigits(event.target.value)}
        onPaste={paste}
      />
    </FieldShell>
  );
}
