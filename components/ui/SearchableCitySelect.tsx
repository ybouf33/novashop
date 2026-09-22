'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Search, ChevronDown, Check, X, MapPin, Loader2, Plus } from 'lucide-react';
import { PRESET_CITIES_BY_COUNTRY } from '@/lib/countries';
import { cn } from '@/lib/utils';

interface SearchableCitySelectProps {
  country?: string;
  value: string;
  onChange: (city: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  error?: string;
  cityRates?: Record<string, number>;
  formatRate?: (amount: number) => string;
}

export function SearchableCitySelect({
  country,
  value,
  onChange,
  placeholder = 'Search or type city...',
  disabled = false,
  required = false,
  className,
  error,
  cityRates,
  formatRate,
}: SearchableCitySelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [remoteCities, setRemoteCities] = useState<string[]>([]);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // 1. Get instant offline preset cities for country
  const presetCities = useMemo(() => {
    if (!country) return [];
    // Match exact or case-insensitive
    const matchKey = Object.keys(PRESET_CITIES_BY_COUNTRY).find(
      (k) => k.toLowerCase() === country.toLowerCase()
    );
    return matchKey ? PRESET_CITIES_BY_COUNTRY[matchKey] : [];
  }, [country]);

  // 2. Fetch all cities asynchronously from API and merge
  useEffect(() => {
    if (!country) {
      setRemoteCities([]);
      return;
    }

    let cancelled = false;
    setLoadingRemote(true);

    fetch('https://countriesnow.space/api/v0.1/countries/cities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ country }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && !data.error && Array.isArray(data.data)) {
          setRemoteCities(data.data);
        }
      })
      .catch(() => {
        // Fall back gracefully to presets
      })
      .finally(() => {
        if (!cancelled) setLoadingRemote(false);
      });

    return () => {
      cancelled = true;
    };
  }, [country]);

  // Combined unique list of cities
  const allCities = useMemo(() => {
    const set = new Set<string>();
    presetCities.forEach((c) => set.add(c));
    remoteCities.forEach((c) => set.add(c));
    return Array.from(set);
  }, [presetCities, remoteCities]);

  // Filter cities by real-time user search query
  const filteredCities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allCities;
    return allCities.filter((c) => c.toLowerCase().includes(q));
  }, [allCities, searchQuery]);

  // Outside click to close
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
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

  const handleSelect = (city: string) => {
    onChange(city);
    setIsOpen(false);
    setSearchQuery('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (disabled || !country) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else {
        setActiveIndex((prev) => (prev + 1) % Math.max(1, filteredCities.length));
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else {
        setActiveIndex((prev) => (prev - 1 + filteredCities.length) % Math.max(1, filteredCities.length));
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (isOpen && filteredCities[activeIndex]) {
        handleSelect(filteredCities[activeIndex]);
      } else if (searchQuery.trim()) {
        handleSelect(searchQuery.trim());
      } else {
        setIsOpen(true);
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const isExactMatch = filteredCities.some(
    (c) => c.toLowerCase() === searchQuery.trim().toLowerCase()
  );

  return (
    <div ref={containerRef} className={cn('relative w-full text-left', className)}>
      {/* Hidden input for HTML validation if required */}
      {required && (
        <input
          tabIndex={-1}
          required={required}
          value={value || ''}
          onChange={() => {}}
          className="sr-only"
        />
      )}

      {/* Main Trigger / Input Box */}
      <div
        onClick={() => {
          if (!disabled && country) {
            setIsOpen(true);
            setTimeout(() => inputRef.current?.focus(), 50);
          }
        }}
        className={cn(
          'w-full min-h-[50px] px-4 py-2.5 bg-slate-50 border border-slate-200/80 rounded-2xl flex items-center justify-between gap-2 transition-all duration-200 select-none shadow-2xs',
          isOpen && 'border-purple-600 ring-2 ring-purple-600/20 bg-white',
          (disabled || !country) && 'opacity-60 cursor-not-allowed bg-slate-100',
          error && 'border-rose-300 ring-1 ring-rose-200'
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
          {isOpen ? (
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                const text = e.target.value;
                setSearchQuery(text);
                onChange(text); // Also sync real-time custom typing
                setActiveIndex(0);
              }}
              onKeyDown={handleKeyDown}
              placeholder={value || (!country ? 'Select country first...' : placeholder)}
              className="w-full bg-transparent text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-hidden"
              autoFocus
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <span
              className={cn(
                'text-sm font-semibold truncate',
                value ? 'text-slate-900' : 'text-slate-400'
              )}
            >
              {value || (!country ? 'Select country first' : placeholder)}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0 text-slate-400">
          {loadingRemote && <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-600 mr-1" />}
          {value && !disabled && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
                setSearchQuery('');
              }}
              className="p-1 rounded-lg hover:text-slate-600 hover:bg-slate-200/60 transition-colors"
              title="Clear city"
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

      {/* Dropdown Suggestions List */}
      {isOpen && country && (
        <div className="absolute z-50 left-0 right-0 mt-1.5 max-h-64 overflow-hidden rounded-2xl bg-white border border-slate-200 shadow-xl shadow-slate-200/50 flex flex-col animate-in fade-in-0 zoom-in-95 duration-150">
          <div className="p-2 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between text-[11px] font-bold text-slate-400 px-3">
            <span>
              {filteredCities.length} {filteredCities.length === 1 ? 'city' : 'cities'} in {country}
            </span>
            <span>Type to filter</span>
          </div>

          <ul
            ref={listRef}
            tabIndex={-1}
            className="flex-1 overflow-y-auto p-1.5 space-y-0.5 max-h-52 custom-scrollbar"
          >
            {/* If user typed a custom city not in list, offer "Use 'xyz'" option */}
            {searchQuery.trim() && !isExactMatch && (
              <li
                onClick={() => handleSelect(searchQuery.trim())}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-black text-purple-700 bg-purple-50/70 hover:bg-purple-100/70 cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4 text-purple-600" />
                <span>Use &quot;{searchQuery.trim()}&quot;</span>
              </li>
            )}

            {filteredCities.length === 0 && !searchQuery.trim() ? (
              <li className="py-6 text-center text-xs font-bold text-slate-400">
                Type your city or district name
              </li>
            ) : (
              filteredCities.map((city, index) => {
                const isSelected = value.toLowerCase() === city.toLowerCase();
                const isActive = index === activeIndex;

                let cityRate: number | undefined;
                if (cityRates) {
                  if (cityRates[city] !== undefined) {
                    cityRate = Number(cityRates[city]);
                  } else if (country && cityRates[`${country}:${city}`] !== undefined) {
                    cityRate = Number(cityRates[`${country}:${city}`]);
                  } else {
                    const matchKey = Object.keys(cityRates).find(
                      (k) => k.toLowerCase() === city.toLowerCase() || k.toLowerCase().endsWith(`:${city.toLowerCase()}`)
                    );
                    if (matchKey && cityRates[matchKey] !== undefined) {
                      cityRate = Number(cityRates[matchKey]);
                    }
                  }
                }

                return (
                  <li
                    key={city}
                    onClick={() => handleSelect(city)}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={cn(
                      'flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold cursor-pointer transition-colors select-none',
                      isActive ? 'bg-purple-50 text-purple-900' : 'text-slate-700 hover:bg-slate-50',
                      isSelected && 'bg-purple-100/80 text-purple-950 font-extrabold'
                    )}
                  >
                    <span className="truncate">{city}</span>
                    <div className="flex items-center gap-2 shrink-0 ml-2">
                      {cityRate !== undefined && (
                        <span
                          className={cn(
                            'text-[10px] font-black px-2 py-0.5 rounded-md leading-tight',
                            cityRate === 0
                              ? 'bg-emerald-50 text-emerald-600 border border-emerald-200/70'
                              : 'bg-purple-50 text-purple-700 border border-purple-200/70'
                          )}
                        >
                          {cityRate === 0 ? 'Free' : (formatRate ? formatRate(cityRate) : `${cityRate}`)}
                        </span>
                      )}
                      {isSelected && <Check className="w-4 h-4 text-purple-600 shrink-0" />}
                    </div>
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
