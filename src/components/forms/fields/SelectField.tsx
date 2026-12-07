import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import FieldShell, { getFieldDescriptionIds } from './FieldShell';
import BankLogo from '../../ui/BankLogo';
import './SelectField.scss';

export interface SelectFieldOption<Value extends string = string> {
  value: Value;
  label: string;
  logoDomain?: string;
}

interface SelectFieldProps<Value extends string> {
  id: string;
  label: string;
  options: readonly SelectFieldOption<Value>[];
  value: Value;
  onChange: (value: Value) => void;
  hint?: string;
  placeholder?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
  validationAttempted?: boolean;
  fieldClassName?: string;
}

function normalizeSearch(value: string) {
  return value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLocaleLowerCase('pt-BR');
}

export default function SelectField<Value extends string>({
  id,
  label,
  options,
  value,
  onChange,
  hint,
  placeholder,
  error,
  required,
  disabled,
  validationAttempted = false,
  fieldClassName,
}: SelectFieldProps<Value>) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const triggerRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const optionRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const matchingIndex = options.findIndex((option) => option.value === value);
  const selectedOption = matchingIndex < 0 && placeholder ? undefined : options[Math.max(0, matchingIndex)];
  const searchTerms = normalizeSearch(query ?? '').trim().split(/\s+/);
  const visibleOptions = searchTerms[0] ? options.filter((option) => {
    const normalizedLabel = normalizeSearch(option.label);
    return searchTerms.every((term) => normalizedLabel.includes(term));
  }) : options;
  const expanded = isOpen && !disabled;
  const activeOption = visibleOptions[activeIndex];
  const logoDomain = query === null ? selectedOption?.logoDomain : undefined;

  function closeList() {
    setIsOpen(false);
    setQuery(null);
  }

  // Position the portaled options against the trigger without affecting the form's scroll area.
  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    const list = listRef.current;
    if (!expanded || !trigger || !list) {
      return;
    }

    function positionList() {
      if (!trigger || !list) {
        return;
      }

      const gap = 6;
      const viewportPadding = 8;
      const { top, bottom, left, width } = trigger.getBoundingClientRect();
      const availableBelow = window.innerHeight - bottom - gap - viewportPadding;
      const availableAbove = top - gap - viewportPadding;
      const menuWidth = Math.min(width, window.innerWidth - 2 * viewportPadding);
      list.style.width = `${menuWidth}px`;
      list.style.left = `${Math.max(viewportPadding, Math.min(left, window.innerWidth - menuWidth - viewportPadding))}px`;

      const preferredHeight = Math.min(260, list.scrollHeight + list.offsetHeight - list.clientHeight);
      const openAbove = availableBelow < preferredHeight && availableAbove > availableBelow;
      list.style.maxHeight = `${Math.max(0, Math.min(preferredHeight, openAbove ? availableAbove : availableBelow))}px`;
      list.style.top = `${openAbove ? top - gap - list.offsetHeight : bottom + gap}px`;
    }

    function handleOutsideClick(event: PointerEvent) {
      const target = event.target as Node;
      if (!trigger?.contains(target) && !list?.contains(target)) {
        closeList();
      }
    }

    function handleScroll(event: Event) {
      if (event.target !== list) {
        closeList();
      }
    }

    positionList();
    window.addEventListener('resize', positionList);
    window.addEventListener('scroll', handleScroll, true);
    document.addEventListener('pointerdown', handleOutsideClick);
    return () => {
      window.removeEventListener('resize', positionList);
      window.removeEventListener('scroll', handleScroll, true);
      document.removeEventListener('pointerdown', handleOutsideClick);
    };
  }, [expanded, visibleOptions.length]);

  useLayoutEffect(() => {
    const list = listRef.current;
    const option = optionRefs.current[activeIndex];
    if (!expanded || !list || !option) {
      return;
    }

    const listTop = list.getBoundingClientRect().top + list.clientTop;
    const optionRect = option.getBoundingClientRect();
    if (optionRect.top < listTop) {
      list.scrollTop -= listTop - optionRect.top;
    } else if (optionRect.bottom > listTop + list.clientHeight) {
      list.scrollTop += optionRect.bottom - (listTop + list.clientHeight);
    }
  }, [activeIndex, expanded, query]);

  function chooseOption(option: SelectFieldOption<Value>) {
    onChange(option.value);
    closeList();
  }

  function openList() {
    setActiveIndex(Math.max(0, matchingIndex));
    setIsOpen(true);
    triggerRef.current?.select();
  }

  function handleTriggerKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'Escape' && expanded) {
      event.preventDefault();
      event.stopPropagation();
      closeList();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!expanded) {
        openList();
        return;
      }

      const direction = event.key === 'ArrowDown' ? 1 : -1;
      if (visibleOptions.length) {
        setActiveIndex((current) => (Math.min(current, visibleOptions.length - 1)
          + direction + visibleOptions.length) % visibleOptions.length);
      }
    } else if (event.key === 'Enter' && expanded) {
      event.preventDefault();
      if (activeOption) chooseOption(activeOption);
    }
  }

  return (
    <FieldShell
      className={fieldClassName}
      error={error}
      hint={hint}
      id={id}
      labelId={`${id}-label`}
      label={label}
      required={required}
    >
      <div className="select-field">
        <input
          aria-activedescendant={expanded && activeOption ? `${id}-option-${activeIndex}` : undefined}
          aria-autocomplete="list"
          aria-controls={expanded ? `${id}-options` : undefined}
          aria-describedby={getFieldDescriptionIds(id, hint, error)}
          aria-expanded={expanded}
          aria-haspopup="listbox"
          aria-invalid={Boolean(error) || Boolean(validationAttempted && required && !value)}
          aria-required={required}
          autoComplete="off"
          className={`field-control select-field__trigger${logoDomain ? ' select-field__trigger--with-logo' : ''}`}
          data-required-empty={required && !value ? 'true' : undefined}
          disabled={disabled}
          id={id}
          onClick={() => { if (!expanded) openList(); }}
          onBlur={closeList}
          onFocus={(event) => event.currentTarget.select()}
          onChange={(event) => {
            setQuery(event.target.value);
            setActiveIndex(0);
            setIsOpen(true);
          }}
          onKeyDown={handleTriggerKeyDown}
          placeholder={expanded ? 'Pesquisar…' : placeholder}
          ref={triggerRef}
          role="combobox"
          type="text"
          value={query ?? selectedOption?.label ?? ''}
        />
        {logoDomain && selectedOption && (
          <span className="select-field__logo" aria-hidden="true">
            <BankLogo label={selectedOption.label} logoDomain={logoDomain} size="small" />
          </span>
        )}
        <ChevronDown
          aria-hidden="true"
          className={expanded ? 'select-field__chevron is-open' : 'select-field__chevron'}
          size="var(--icon-size-16)"
        />
        {expanded && createPortal(
          <div
            className="select-field__options"
            id={`${id}-options`}
            ref={listRef}
            role="listbox"
            aria-labelledby={`${id}-label`}
          >
            {visibleOptions.length === 0 && (
              <div className="select-field__empty" role="status">Nenhuma opção encontrada.</div>
            )}
            {visibleOptions.map((option, index) => (
              <button
                aria-selected={option.value === value}
                className={`select-field__option ${
                  index === activeIndex ? 'is-active' : ''
                }`}
                id={`${id}-option-${index}`}
                key={option.value || 'empty-option'}
                onClick={() => chooseOption(option)}
                onMouseDown={(event) => event.preventDefault()}
                ref={(element) => {
                  optionRefs.current[index] = element;
                }}
                role="option"
                tabIndex={-1}
                type="button"
              >
                {option.logoDomain && (
                  <BankLogo
                    label={option.label}
                    logoDomain={option.logoDomain}
                    size="small"
                  />
                )}
                <span>{option.label}</span>
                {option.value === value && (
                  <Check
                    aria-hidden="true"
                    className="select-field__check"
                    size="var(--icon-size-15)"
                  />
                )}
              </button>
            ))}
          </div>,
          triggerRef.current?.closest('dialog[open]') ?? document.body,
        )}
      </div>
    </FieldShell>
  );
}
