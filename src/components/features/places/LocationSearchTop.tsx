import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Loader2, X, Check } from 'lucide-react';
import { useFilters } from '../../../context/FilterContext';
import { useModal } from '../../../context/ModalContext';
import { CityOption, ModalType } from '../../../types';
import { Label } from '../../ui';

export const LocationSearchTop: React.FC = () => {
  const { selectedCity, setSelectedCity } = useFilters();
  const { triggerToast, openModal } = useModal();

  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [suggestions, setSuggestions] = useState<CityOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setInputValue('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Fetch autocompleted places
  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const res = await fetch(`/api/places/cities-autocomplete?q=${encodeURIComponent(inputValue)}`);
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data.results)) {
            setSuggestions(data.results);
            setHighlightedIndex(0);
          }
        }
      } catch (err) {
        console.warn('Autocomplete fetch error:', err);
      } finally {
        setIsLoading(false);
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [inputValue, isOpen]);

  const handleSelectPlace = (place: CityOption) => {
    setSelectedCity(place);
    triggerToast(`Switched city to ${place.displayName} 📍`);
    setIsOpen(false);
    setInputValue('');
    inputRef.current?.blur();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (suggestions[highlightedIndex]) {
        handleSelectPlace(suggestions[highlightedIndex]);
      } else {
        triggerToast('Please pick an autocompleted place from the list');
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      setInputValue('');
      inputRef.current?.blur();
    }
  };

  return (
    <div ref={containerRef} className="relative w-full max-w-none sm:max-w-md min-w-0">
      {/* Top Location Search Bar */}
      <div
        className={`flex items-center gap-1.5 rounded-full border bg-zinc-900/90 px-3 py-1.5 text-xs transition shadow-sm w-full min-w-0 ${
          isOpen
            ? 'border-violet-500 ring-2 ring-violet-500/20 bg-zinc-900'
            : 'border-zinc-800 hover:border-zinc-700 hover:bg-zinc-850'
        }`}
      >
        <MapPin className="h-3.5 w-3.5 text-violet-400 shrink-0" />

        <input
          ref={inputRef}
          type="text"
          value={isOpen ? inputValue : selectedCity.displayName}
          onFocus={() => {
            setIsOpen(true);
            setInputValue('');
          }}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search city or destination..."
          className="w-full min-w-0 flex-1 bg-transparent text-xs text-zinc-100 placeholder-zinc-500 focus:outline-none truncate"
        />

        {isLoading ? (
          <Loader2 className="h-3.5 w-3.5 text-violet-400 animate-spin shrink-0" />
        ) : isOpen && inputValue ? (
          <button
            type="button"
            onClick={() => setInputValue('')}
            className="text-zinc-500 hover:text-zinc-300 cursor-pointer transition shrink-0"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => openModal(ModalType.CITY_SELECTOR)}
            className="text-[11px] font-semibold text-violet-400 hover:text-violet-300 cursor-pointer transition shrink-0 px-1 py-0.5 rounded hover:bg-violet-500/10"
            title="Open Switch City dialog"
          >
            Switch
          </button>
        )}
      </div>

      {/* Autocomplete Dropdown List */}
      {isOpen && (
        <div
          className="absolute top-full left-0 right-0 mt-1.5 max-h-72 overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950/95 p-1.5 shadow-2xl backdrop-blur-md z-50 animate-in fade-in slide-in-from-top-2 duration-150 w-full"
        >
          <Label as="div" variant="uppercase-subtle" size="2xs" className="px-2.5 py-1.5 border-b border-zinc-800/80 mb-1">
            <span>Verified Cities</span>
          </Label>

          {suggestions.length === 0 && !isLoading ? (
            <div className="p-3 text-center text-xs text-zinc-400">
              No matching cities found. Try typing city name (e.g. Austin, Paris, Tokyo).
            </div>
          ) : (
            suggestions.map((item, idx) => {
              const isSelected = selectedCity.city.toLowerCase() === item.city.toLowerCase() &&
                selectedCity.country.toLowerCase() === item.country.toLowerCase();
              const isHighlighted = idx === highlightedIndex;
              const subLabel = item.displayName.startsWith(`${item.city}, `)
                ? item.displayName.slice(item.city.length + 2)
                : item.country;

              return (
                <button
                  key={`${item.city}-${item.region}-${item.country}-${idx}`}
                  type="button"
                  onClick={() => handleSelectPlace(item)}
                  onMouseEnter={() => setHighlightedIndex(idx)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left cursor-pointer transition ${
                    isHighlighted
                      ? 'bg-violet-600/20 text-white border border-violet-500/30'
                      : isSelected
                      ? 'bg-zinc-900 text-violet-300'
                      : 'text-zinc-300 hover:bg-zinc-900/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                      isHighlighted ? 'bg-violet-500 text-white' : 'bg-zinc-900 text-zinc-400'
                    }`}>
                      <MapPin className="h-3 w-3" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-zinc-100 truncate">
                        {item.city}
                      </div>
                      <div className="text-[11px] text-zinc-400 truncate">
                        {subLabel}
                      </div>
                    </div>
                  </div>

                  {isSelected && (
                    <Check className="h-4 w-4 text-violet-400 shrink-0" />
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
