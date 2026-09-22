'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Search, ChevronDown, Check, X, Globe } from 'lucide-react';
import { getCountries, type CountryItem } from '@/lib/countries';
import { cn } from '@/lib/utils';

interface SearchableCountrySelectProps {
  value: string; // Canonical or translated name or code
  onChange: (countryName: string, countryItem?: CountryItem) => void;
  locale?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  error?: string;
  /** If provided, only these country names (English canonical) will appear in the list. */
  allowedCountries?: string[];
}

export function SearchableCountrySelect({
  value,
  onChange,
  locale = 'en',
  placeholder = 'Search or select country...',
  disabled = false,
  required = false,
  className,
  error,
  allowedCountries,
}: SearchableCountrySelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const countries = useMemo(() => {
    const all = getCountries(locale);
    if (!allowedCountries || allowedCountries.length === 0) return all;
    // Keep only the explicitly allowed countries, in the order specified
    return allowedCountries
      .map((name) =>
        all.find(
          (c) => c.name.toLowerCase() === name.toLowerCase()
        )
      )
      .filter((c): c is CountryItem => c !== undefined);
  }, [locale, allowedCountries]);

  // Find currently selected country item
  const selectedCountry = useMemo(() => {
    if (!value) return null;
    return (
      countries.find(
        (c) =>
          c.name.toLowerCase() === value.toLowerCase() ||
          (c.translatedName && c.translatedName.toLowerCase() === value.toLowerCase()) ||
          c.code.toLowerCase() === value.toLowerCase()
      ) || null
    );
  }, [countries, value]);

  // Filter countries by search query (matches translated name, English name, or ISO code)
  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return countries;
    return countries.filter((c) => {
      const nameMatch = c.name.toLowerCase().includes(q);
      const trMatch = c.translatedName ? c.translatedName.toLowerCase().includes(q) : false;
      const codeMatch = c.code.toLowerCase().includes(q);
      return nameMatch || trMatch || codeMatch;
    });
  }, [countries, searchQuery]);

  // Handle outside click to close dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearchQuery('');
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Scroll active item into view
  useEffect(() => {
    if (isOpen && listRef.current && listRef.current.children[activeIndex]) {
      const activeEl = listRef.current.children[activeIndex] as HTMLElement;
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, isOpen]);

  const handleSelect = (c: CountryItem) => {
    // We pass the canonical English name or translated name as needed,
    // usually English name for backend consistency while displaying translatedName
    onChange(c.name, c);
    setIsOpen(false);
    setSearchQuery('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else {
        setActiveIndex((prev) => (prev + 1) % Math.max(1, filteredCountries.length));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else {
        setActiveIndex((prev) => (prev - 1 + filteredCountries.length) % Math.max(1, filteredCountries.length));
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (isOpen && filteredCountries[activeIndex]) {
        handleSelect(filteredCountries[activeIndex]);
      } else {
        setIsOpen(true);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setSearchQuery('');
    }
  };

  // Display label: translated name with flag
  const displayLabel = selectedCountry
    ? `${selectedCountry.flag} ${selectedCountry.translatedName || selectedCountry.name}`
    : value || '';

  return (
    <div ref={containerRef} className={cn('relative w-full text-left', className)}>
      {/* Hidden input for HTML form validation if required */}
      {required && (
        <input
          tabIndex={-1}
          required={required}
          value={value || ''}
          onChange={() => {}}
          className="sr-only"
        />
      )}

      {/* Main Trigger / Search Field */}
      <div
        onClick={() => {
          if (!disabled) {
            setIsOpen((prev) => !prev);
            if (!isOpen) {
              setTimeout(() => inputRef.current?.focus(), 50);
            }
          }
        }}
        className={cn(
          'w-full min-h-[50px] px-4 py-2.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-center justify-between gap-2 cursor-pointer transition-all duration-200 select-none shadow-2xs',
          isOpen && 'border-purple-600 ring-2 ring-purple-600/20 bg-white',
          disabled && 'opacity-60 cursor-not-allowed bg-slate-100',
          error && 'border-rose-300 ring-1 ring-rose-200'
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <Globe className="w-4 h-4 text-slate-400 shrink-0" />
          {isOpen ? (
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder={displayLabel || placeholder}
              className="w-full bg-transparent text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-hidden"
              autoFocus
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <span
              className={cn(
                'text-sm font-semibold truncate',
                selectedCountry ? 'text-slate-900' : 'text-slate-400'
              )}
            >
              {displayLabel || placeholder}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 text-slate-400">
          {value && !disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
                setSearchQuery('');
              }}
              className="p-1 rounded-lg hover:text-slate-600 hover:bg-slate-200/60 transition-colors"
              title="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          <ChevronDown
            className={cn(
              'w-4 h-4 transition-transform duration-200',
              isOpen && 'rotate-180 text-purple-600'
            )}
          />
        </div>
      </div>

      {/* Floating Dropdown Listbox */}
      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1.5 max-h-64 overflow-hidden rounded-2xl bg-white border border-slate-200 shadow-xl shadow-slate-200/50 flex flex-col animate-in fade-in-0 zoom-in-95 duration-150">
          {/* Header search info if typing */}
          <div className="p-2 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between text-[11px] font-bold text-slate-400 px-3">
            <span>
              {filteredCountries.length} {filteredCountries.length === 1 ? 'country' : 'countries'} found
            </span>
            <span>Use ↑↓ to navigate</span>
          </div>

          <ul
            ref={listRef}
            tabIndex={-1}
            className="flex-1 overflow-y-auto p-1.5 space-y-0.5 max-h-52 custom-scrollbar"
          >
            {filteredCountries.length === 0 ? (
              <li className="py-6 text-center text-xs font-bold text-slate-400">
                No matching countries found for “{searchQuery}”
              </li>
            ) : (
              filteredCountries.map((c, index) => {
                const isSelected = selectedCountry?.code === c.code;
                const isActive = index === activeIndex;

                return (
                  <li
                    key={c.code}
                    onClick={() => handleSelect(c)}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={cn(
                      'flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-colors select-none',
                      isActive ? 'bg-purple-50 text-purple-900' : 'text-slate-700 hover:bg-slate-50',
                      isSelected && 'bg-purple-100/80 text-purple-950 font-extrabold'
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-base leading-none shrink-0">{c.flag}</span>
                      <span className="truncate">
                        {c.translatedName || c.name}
                        {c.translatedName && c.translatedName !== c.name && (
                          <span className="text-[11px] font-medium text-slate-400 ml-1.5 font-normal">
                            ({c.name})
                          </span>
                        )}
                      </span>
                    </div>

                    {isSelected && <Check className="w-4 h-4 text-purple-600 shrink-0 ml-2" />}
                  </li>
                );
              })
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
