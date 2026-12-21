"use client";

import { useEffect, useId, useRef, useState } from "react";
import { MapPinLine } from "@phosphor-icons/react";

interface SuggestionItem {
  id: string;
  label: string;
  secondary?: string;
  source: string;
}

interface LocationAutocompleteProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
}

export function LocationAutocomplete({
  id,
  value,
  onChange,
  placeholder = "Search locality or city",
  required = false,
  className = "field-control py-3 pl-9 pr-4 text-sm",
}: LocationAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    const query = value.trim();
    if (!open || query.length < 2) {
      setSuggestions([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/v1/locations/autocomplete?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        if (!res.ok) return;
        const body = (await res.json()) as { suggestions?: SuggestionItem[] };
        setSuggestions(Array.isArray(body.suggestions) ? body.suggestions : []);
      } catch {
        // Ignore aborted requests
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, open]);

  function selectSuggestion(item: SuggestionItem) {
    onChange(item.label);
    setOpen(false);
    setActiveIndex(-1);
  }

  const showDropdown = open && value.trim().length >= 2 && (loading || suggestions.length > 0);

  return (
    <div ref={containerRef} className="relative" onMouseLeave={() => setOpen(false)}>
      <MapPinLine
        size={17}
        weight="duotone"
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
        aria-hidden="true"
      />
      <input
        id={id}
        required={required}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-controls={listboxId}
        aria-expanded={showDropdown}
        aria-autocomplete="list"
        onFocus={() => setOpen(true)}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
          setActiveIndex(-1);
        }}
        onKeyDown={(event) => {
          if (!open || suggestions.length === 0) return;
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setActiveIndex((prev) => (prev + 1) % suggestions.length);
          } else if (event.key === "ArrowUp") {
            event.preventDefault();
            setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
          } else if (event.key === "Enter" && activeIndex >= 0) {
            event.preventDefault();
            const chosen = suggestions[activeIndex];
            if (chosen) selectSuggestion(chosen);
          } else if (event.key === "Escape") {
            setOpen(false);
          }
        }}
        className={className}
      />

      {showDropdown && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute z-40 mt-2 max-h-32 w-full overflow-auto rounded-xl border border-[var(--line)] bg-[var(--surface)] p-1.5 shadow-lg"
        >
          {loading && suggestions.length === 0 ? (
            <li className="px-3 py-2 text-xs text-[var(--muted)]">Searching locations…</li>
          ) : (
            suggestions.map((item, idx) => (
              <li key={item.id} role="option" aria-selected={idx === activeIndex}>
                <button
                  type="button"
                  onMouseDown={(event) => {
                    event.preventDefault();
                    selectSuggestion(item);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                    idx === activeIndex
                      ? "bg-[color-mix(in_srgb,var(--teal)_12%,var(--surface))] text-[var(--teal)]"
                      : "text-[var(--ink)] hover:bg-[var(--surface-soft)]"
                  }`}
                >
                  <MapPinLine size={15} weight="duotone" className="shrink-0 text-[var(--teal)]" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
