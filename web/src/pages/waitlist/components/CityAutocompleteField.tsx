import { useEffect, useMemo, useState } from 'react';

import { formErrorClass, formInputWithTrailingIconClass } from './formStyles';

type CityAutocompleteFieldProps = {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string;
  inputClassName?: string;
  onSelectionChange?: (isSelected: boolean) => void;
};

type CityOption = {
  value: string;
  province: string;
  label: string;
};

type ArgentinaGeoRefResponse = {
  localidades?: Array<{
    nombre?: string;
    provincia?: {
      nombre?: string;
    };
  }>;
};

const ARGENTINA_GEOREF_URL = 'https://apis.datos.gob.ar/georef/api/localidades';
const SUGGESTION_LIMIT = 8;

const FALLBACK_CITY_OPTIONS: CityOption[] = [
  { value: 'Buenos Aires', province: 'Buenos Aires', label: 'Buenos Aires, Buenos Aires' },
  {
    value: 'Ciudad Autonoma de Buenos Aires',
    province: 'Ciudad Autonoma de Buenos Aires',
    label: 'Ciudad Autonoma de Buenos Aires',
  },
  { value: 'La Plata', province: 'Buenos Aires', label: 'La Plata, Buenos Aires' },
  { value: 'Pilar', province: 'Buenos Aires', label: 'Pilar, Buenos Aires' },
  { value: 'Cordoba', province: 'Cordoba', label: 'Cordoba, Cordoba' },
  { value: 'Rosario', province: 'Santa Fe', label: 'Rosario, Santa Fe' },
  { value: 'Mendoza', province: 'Mendoza', label: 'Mendoza, Mendoza' },
  { value: 'Mar del Plata', province: 'Buenos Aires', label: 'Mar del Plata, Buenos Aires' },
  { value: 'San Miguel de Tucuman', province: 'Tucuman', label: 'San Miguel de Tucuman, Tucuman' },
  { value: 'Salta', province: 'Salta', label: 'Salta, Salta' },
  { value: 'Neuquen', province: 'Neuquen', label: 'Neuquen, Neuquen' },
  { value: 'Bariloche', province: 'Rio Negro', label: 'Bariloche, Rio Negro' },
];

function normalizeValue(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

function dedupeByLabel(options: CityOption[]): CityOption[] {
  const seen = new Set<string>();

  return options.filter((option) => {
    const key = normalizeValue(option.label);

    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
}

function getFallbackSuggestions(query: string): CityOption[] {
  const normalizedQuery = normalizeValue(query);

  if (!normalizedQuery) {
    return FALLBACK_CITY_OPTIONS.slice(0, SUGGESTION_LIMIT);
  }

  return FALLBACK_CITY_OPTIONS.filter((option) => {
    const normalizedLabel = normalizeValue(option.label);
    const normalizedValue = normalizeValue(option.value);

    return normalizedLabel.includes(normalizedQuery) || normalizedValue.includes(normalizedQuery);
  }).slice(0, SUGGESTION_LIMIT);
}

function toCityOptions(payload: ArgentinaGeoRefResponse): CityOption[] {
  const mapped = (payload.localidades ?? [])
    .map((entry) => {
      const cityName = entry.nombre?.trim();
      const provinceName = entry.provincia?.nombre?.trim();

      if (!cityName || !provinceName) {
        return null;
      }

      return {
        value: cityName,
        province: provinceName,
        label: `${cityName}, ${provinceName}`,
      } satisfies CityOption;
    })
    .filter((entry): entry is CityOption => Boolean(entry));

  return dedupeByLabel(mapped).slice(0, SUGGESTION_LIMIT);
}

export function CityAutocompleteField({
  id,
  label,
  placeholder,
  value,
  onChange,
  onBlur,
  error,
  inputClassName,
  onSelectionChange,
}: CityAutocompleteFieldProps): JSX.Element {
  const [query, setQuery] = useState(value);
  const [selectedOption, setSelectedOption] = useState<CityOption | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [remoteOptions, setRemoteOptions] = useState<CityOption[]>([]);
  const listId = `${id}-city-listbox`;

  const selectSuggestion = (suggestion: CityOption): void => {
    setQuery(suggestion.value);
    setSelectedOption(suggestion);
    onChange(suggestion.value);
    onSelectionChange?.(true);
    setIsOpen(false);
    setHighlightedIndex(-1);
  };

  useEffect(() => {
    setQuery(value);
    if (!value) {
      setSelectedOption(null);
    }
  }, [value]);

  useEffect(() => {
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      setRemoteOptions([]);
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsLoading(true);

      try {
        const endpoint = new URL(ARGENTINA_GEOREF_URL);
        endpoint.searchParams.set('nombre', trimmed);
        endpoint.searchParams.set('max', String(SUGGESTION_LIMIT));
        endpoint.searchParams.set('campos', 'nombre,provincia');

        const response = await fetch(endpoint.toString(), {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error('Failed to fetch city suggestions');
        }

        const payload = (await response.json()) as ArgentinaGeoRefResponse;
        setRemoteOptions(toCityOptions(payload));
      } catch {
        if (!controller.signal.aborted) {
          setRemoteOptions([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 220);

    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query]);

  const suggestions = useMemo(() => {
    if (remoteOptions.length > 0) {
      return remoteOptions;
    }

    return getFallbackSuggestions(query);
  }, [query, remoteOptions]);

  const showDropdown = isOpen && (isLoading || suggestions.length > 0);

  useEffect(() => {
    if (!showDropdown || suggestions.length === 0) {
      setHighlightedIndex(-1);
      return;
    }

    setHighlightedIndex((currentIndex) => {
      if (currentIndex < 0 || currentIndex >= suggestions.length) {
        return 0;
      }

      return currentIndex;
    });
  }, [showDropdown, suggestions.length]);

  return (
    <div>
      <div className="relative">
        <label htmlFor={id} className="sr-only">
          {label}
        </label>

        <input
          id={id}
          name={`${id}-manual-entry`}
          type="text"
          autoComplete="new-password"
          autoCorrect="off"
          autoCapitalize="words"
          spellCheck={false}
          data-1p-ignore="true"
          data-lpignore="true"
          data-form-type="other"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={showDropdown}
          aria-controls={listId}
          aria-activedescendant={
            highlightedIndex >= 0 ? `${listId}-option-${highlightedIndex}` : undefined
          }
          placeholder={placeholder}
          value={query}
          onFocus={() => setIsOpen(true)}
          onBlur={() => {
            setTimeout(() => setIsOpen(false), 120);
            onBlur?.();
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              setIsOpen(false);
              setHighlightedIndex(-1);
              return;
            }

            if (!showDropdown || suggestions.length === 0) {
              return;
            }

            if (event.key === 'ArrowDown') {
              event.preventDefault();
              setHighlightedIndex((currentIndex) => (currentIndex + 1) % suggestions.length);
              return;
            }

            if (event.key === 'ArrowUp') {
              event.preventDefault();
              setHighlightedIndex((currentIndex) => {
                if (currentIndex <= 0) {
                  return suggestions.length - 1;
                }

                return currentIndex - 1;
              });
              return;
            }

            if (event.key === 'Enter' && highlightedIndex >= 0) {
              event.preventDefault();
              const selected = suggestions[highlightedIndex];

              if (selected) {
                selectSuggestion(selected);
              }
            }
          }}
          onChange={(event) => {
            const nextValue = event.target.value;
            setQuery(nextValue);
            setSelectedOption(null);
            onChange(nextValue);
            onSelectionChange?.(false);
            setIsOpen(true);
            setHighlightedIndex(0);
          }}
          className={[
            inputClassName ?? formInputWithTrailingIconClass,
            selectedOption && !isOpen ? 'text-transparent caret-[#1C1C1C]' : '',
          ]
            .filter(Boolean)
            .join(' ')}
        />

        {selectedOption && !isOpen ? (
          <div className="pointer-events-none absolute inset-y-0 left-[18px] right-11 flex items-center gap-2 overflow-hidden rounded-2xl bg-[#FAF9F5]">
            <span className="min-w-0 truncate text-[15px] font-medium leading-6 text-[#1C1C1C]">
              {selectedOption.value}
            </span>
            <span className="min-w-0 truncate text-[15px] font-medium leading-6 text-[#8A8A8A]">
              {selectedOption.province}
            </span>
          </div>
        ) : null}

        <div className="pointer-events-none absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center text-[#1C1C1C]">
          {isLoading ? (
            <span className="text-xs font-extrabold tracking-[0.08em]">...</span>
          ) : (
            <span className="text-[24px] font-bold leading-none">+</span>
          )}
        </div>

        {showDropdown ? (
          <ul
            id={listId}
            role="listbox"
            className="absolute z-20 mt-1.5 max-h-72 w-full overflow-auto rounded-[18px] border border-[#E5E3D9] bg-white p-1.5 shadow-[0_16px_34px_rgba(7,12,24,0.12)]"
          >
            {suggestions.map((suggestion, index) => (
              <li
                key={suggestion.label}
                id={`${listId}-option-${index}`}
                role="option"
                aria-selected={highlightedIndex === index}
              >
                <button
                  type="button"
                  className={`flex w-full items-center gap-3 rounded-[14px] px-4 py-3 text-left transition-colors ${
                    highlightedIndex === index ? 'bg-[#FAF9F5]' : 'hover:bg-[#FAF9F5]'
                  }`}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  onClick={() => selectSuggestion(suggestion)}
                >
                  <span className="min-w-0 flex-1 truncate text-[15px] font-semibold leading-5 text-[#1C1C1C]">
                    {suggestion.value}
                  </span>
                  <span className="min-w-[132px] flex-shrink-0 truncate text-right text-[14px] font-semibold leading-5 text-[#8A8A8A]">
                    {suggestion.province}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {error ? <p className={formErrorClass}>{error}</p> : null}
    </div>
  );
}
