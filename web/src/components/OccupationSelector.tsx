import {
  OCCUPATION_CATEGORIES,
  OCCUPATIONS,
  OTHER_OCCUPATION_ID,
} from '../data/occupations';

interface OccupationSelectorProps {
  occupationId: string;
  customOccupation: string;
  onOccupationChange: (occupationId: string) => void;
  onCustomOccupationChange: (value: string) => void;
  label?: string;
  required?: boolean;
  includeAllOption?: boolean;
  idPrefix?: string;
}

export function OccupationSelector({
  occupationId,
  customOccupation,
  onOccupationChange,
  onCustomOccupationChange,
  label = 'Profesión u oficio',
  required = false,
  includeAllOption = false,
  idPrefix = 'occupation',
}: OccupationSelectorProps) {
  const isOther = occupationId === OTHER_OCCUPATION_ID;

  return (
    <div className="space-y-3">
      <div>
        <label
          htmlFor={`${idPrefix}-select`}
          className="mb-1.5 block text-sm font-medium text-navy"
        >
          {label} {required && <span className="text-electric">*</span>}
        </label>
        <select
          id={`${idPrefix}-select`}
          value={occupationId}
          onChange={(e) => onOccupationChange(e.target.value)}
          required={required}
          className="input-field"
        >
          <option value="">
            {includeAllOption
              ? 'Todas las profesiones y oficios'
              : 'Selecciona una profesión u oficio'}
          </option>
          {OCCUPATION_CATEGORIES.map((category) => {
            const items = OCCUPATIONS.filter((item) => item.categoryId === category.id);
            if (items.length === 0) return null;
            return (
              <optgroup key={category.id} label={category.name}>
                {items.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.number ? `${item.number}. ${item.label}` : item.label}
                  </option>
                ))}
              </optgroup>
            );
          })}
        </select>
      </div>

      {isOther && (
        <div>
          <label
            htmlFor={`${idPrefix}-custom`}
            className="mb-1.5 block text-sm font-medium text-navy"
          >
            Especifica tu profesión u oficio {required && <span className="text-electric">*</span>}
          </label>
          <input
            id={`${idPrefix}-custom`}
            type="text"
            value={customOccupation}
            onChange={(e) => onCustomOccupationChange(e.target.value)}
            required={required}
            maxLength={80}
            placeholder="Ejemplo: Técnico en energía solar, Diseñador gráfico, Panadero..."
            className="input-field"
          />
        </div>
      )}
    </div>
  );
}
