"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { MapPinLine } from "@phosphor-icons/react";

const POPULAR_AREAS = [
  "Indiranagar, Bengaluru",
  "Koramangala, Bengaluru",
  "HSR Layout, Bengaluru",
  "MG Road, Bengaluru",
  "Whitefield, Bengaluru",
  "Jayanagar, Bengaluru",
  "Gandhipuram, Coimbatore",
  "RS Puram, Coimbatore",
  "Peelamedu, Coimbatore",
  "Race Course, Coimbatore",
  "T. Nagar, Chennai",
  "Anna Nagar, Chennai",
  "Adyar, Chennai",
  "Banjara Hills, Hyderabad",
  "Jubilee Hills, Hyderabad",
  "Hitech City, Hyderabad",
  "Bandra West, Mumbai",
  "Lower Parel, Mumbai",
  "Andheri West, Mumbai",
  "Connaught Place, New Delhi",
  "Hauz Khas, New Delhi",
  "Koregaon Park, Pune",
  "Panampilly Nagar, Kochi",
];

interface LocationAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
}

export function LocationAutocomplete({
  value,
  onChange,
  placeholder = "Search locality or city",
  required = false,
  className = "field-control py-3 pl-9 pr-4 text-sm",
}: LocationAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [remoteSuggestions, setRemoteSuggestions] = useState<string[]>([]);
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
    if (!open || query.length < 3) {
      setRemoteSuggestions([]);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&limit=5&q=${encodeURIComponent(query)}`,
          { signal: controller.signal, headers: { Accept: "application/json" } },
        );
        if (!res.ok) return;
        const rows = (await res.json()) as Array<{ display_name?: string }>;
        const formatted = rows
          .map((row) => row.display_name?.split(",").slice(0, 3).map((part) => part.trim()).join(", "))
          .filter((item): item is string => Boolean(item));
        setRemoteSuggestions(Array.from(new Set(formatted)));
      } catch {
        // Silent fallback to curated Indian locality suggestions
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value, open]);

  const suggestions = useMemo(() => {
    const query = value.trim().toLowerCase();
    const localMatches = POPULAR_AREAS.filter((area) =>
      !query || area.toLowerCase().includes(query) || query.split(/[,\s]+/).some((term) => term.length > 1 && area.toLowerCase().includes(term)),
    );
    const merged = Array.from(new Set([...localMatches, ...remoteSuggestions]));
    return merged.slice(0, 7);
  }, [value, remoteSuggestions]);

  function selectSuggestion(item: string) {
    onChange(item);
    setOpen(false);
    setActiveIndex(-1);
  }

  return (
    <div ref={containerRef} className="relative">
      <MapPinLine
        size={17}
        weight="duotone"
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]"
        aria-hidden="true"
      />
      <input
        required={required}
        value={value}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-controls={listboxId}
        aria-expanded={open && suggestions.length > 0}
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

      {open && suggestions.length > 0 && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute z-40 mt-2 max-h-60 w-full overflow-auto rounded-xl border border-[var(--line)] bg-[var(--surface)] p-1.5 shadow-lg"
        >
          {suggestions.map((item, idx) => (
            <li key={item} role="option" aria-selected={idx === activeIndex}>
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
                <span className="truncate">{item}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
