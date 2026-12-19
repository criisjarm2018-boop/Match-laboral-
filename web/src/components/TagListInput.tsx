import { useState, type KeyboardEvent } from 'react';
import { Plus, X } from 'lucide-react';

interface TagListInputProps {
  id: string;
  label: string;
  placeholder: string;
  values: string[];
  onChange: (nextValues: string[]) => void;
  helperText?: string;
  maxItems?: number;
  maxLength?: number;
  variant?: 'default' | 'electric' | 'navy';
}

export function TagListInput({
  id,
  label,
  placeholder,
  values,
  onChange,
  helperText,
  maxItems = 20,
  maxLength = 80,
  variant = 'electric',
}: TagListInputProps) {
  const [draft, setDraft] = useState('');

  const addDraft = () => {
    const cleaned = draft.trim();
    if (!cleaned) return;
    if (values.length >= maxItems) return;
    const exists = values.some((item) => item.toLowerCase() === cleaned.toLowerCase());
    if (exists) {
      setDraft('');
      return;
    }
    onChange([...values, cleaned.slice(0, maxLength)]);
    setDraft('');
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addDraft();
    }
  };

  const removeAt = (index: number) => {
    onChange(values.filter((_, i) => i !== index));
  };

  const chipStyle =
    variant === 'navy'
      ? 'bg-navy text-white'
      : variant === 'default'
        ? 'bg-navy-50 text-navy border border-navy/10'
        : 'bg-electric-50 text-electric border border-electric/20';

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-medium text-navy">
        {label}
      </label>

      <div className="flex gap-2">
        <input
          id={id}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={maxLength}
          placeholder={placeholder}
          className="input-field flex-1"
        />
        <button
          type="button"
          onClick={addDraft}
          disabled={!draft.trim() || values.length >= maxItems}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-navy/15 bg-white px-4 py-3 text-sm font-semibold text-navy transition hover:border-electric hover:text-electric disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Agregar
        </button>
      </div>

      {helperText && <p className="text-xs text-navy/55">{helperText}</p>}

      {values.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {values.map((item, idx) => (
            <span
              key={`${item}-${idx}`}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold ${chipStyle}`}
            >
              {item}
              <button
                type="button"
                onClick={() => removeAt(idx)}
                aria-label={`Quitar ${item}`}
                className="rounded p-0.5 transition hover:bg-black/10"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
