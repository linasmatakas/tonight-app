import React, { useState, useEffect } from 'react';
import { MapPin, Search, Check, Loader2, Clock } from 'lucide-react';
import { useToast, useFilters } from '../../../hooks';
import { POPULAR_CITIES } from '../../../data/categories';
import { getCityMetadata } from '../../../data/cities';
import { CityOption, CitySelectorPayload, BaseModalProps, SelectableItemVariant, ToastVariant, LabelVariant, LabelSize, LabelAsTag, ModalMaxWidth } from '../../../types';
import { placesApi } from '../../../services';
import { Modal, InputField, Label, SelectableItem } from '../../ui';

export type CitySelectorModalProps = BaseModalProps<CitySelectorPayload>;

export function CitySelectorModal({
  isOpen,
  onClose,
  payload,
  onExitComplete,
}: CitySelectorModalProps) {
  const { triggerToast } = useToast();
  const { selectedCity, setSelectedCity } = useFilters();

  const [searchQuery, setSearchQuery] = useState(payload?.initialQuery || '');
  const [autocompleteResults, setAutocompleteResults] = useState<CityOption[]>(POPULAR_CITIES);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen && payload?.initialQuery) {
      setSearchQuery(payload.initialQuery);
    }
  }, [isOpen, payload?.initialQuery]);

  const actionClose = React.useCallback(() => {
    onClose();
    setSearchQuery('');
  }, [onClose]);

  // Fetch autocompleted places when search query changes
  useEffect(() => {
    if (!isOpen) {return;}

    if (!searchQuery.trim()) {
      setAutocompleteResults(POPULAR_CITIES);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      const res = await placesApi.autocompleteCities(searchQuery);
      if (res.ok) {
        setAutocompleteResults(res.data.length > 0 ? res.data : POPULAR_CITIES);
      } else {
        setAutocompleteResults(POPULAR_CITIES);
      }
      setIsLoading(false);
    }, 280);

    return () => clearTimeout(timer);
  }, [searchQuery, isOpen]);

  const actionSelectCity = (city: CityOption) => () => {
    setSelectedCity(city);
    actionClose();
    triggerToast(`Location updated to ${city.displayName} 📍`, undefined, ToastVariant.SUCCESS);
  };

  const actionChangeSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={actionClose}
      onExitComplete={onExitComplete}
      maxWidth={ModalMaxWidth.MD}
      icon={<MapPin className="h-4 w-4" />}
      title="Switch City & Location"
      subtitle="Search and select any verified city worldwide to see tonight's local feed."
      footer={
        <div className="w-full text-[11px] text-zinc-500 text-center">
          Selecting an autocompleted place updates live local evening plans & map pins.
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        {/* Autocomplete Search Input */}
        <div className="relative">
          <InputField
            aria-label="Search destination city"
            value={searchQuery}
            onChange={actionChangeSearch}
            placeholder="Type city name (e.g. Austin, Paris, Tokyo)..."
            leftElement={<Search className="h-4 w-4 text-zinc-500" />}
            rightElement={
              isLoading ? (
                <Loader2 className="h-4 w-4 text-violet-400 animate-spin" />
              ) : undefined
            }
          />
        </div>

        {/* Section Header */}
        <Label
          as={LabelAsTag.DIV}
          variant={LabelVariant.UPPERCASE_MUTED}
          size={LabelSize.TWO_XS}
          className="px-1 py-0.5 flex items-center justify-between"
        >
          <span>{searchQuery.trim() ? 'Autocompleted Results' : 'Popular Cities'}</span>
        </Label>

        {/* Autocompleted Places List */}
        <div
          role="radiogroup"
          aria-label={searchQuery.trim() ? 'Autocompleted city results' : 'Popular cities'}
          className="space-y-1 max-h-64 overflow-y-auto pr-1"
        >
          {autocompleteResults.length === 0 && !isLoading ? (
            <div className="p-4 text-center text-xs text-zinc-400">
              No autocompleted cities match "{searchQuery}". Please search a recognized city or town.
            </div>
          ) : (
            autocompleteResults.map((c, idx) => {
              const isSelected =
                selectedCity.city.toLowerCase() === c.city.toLowerCase() &&
                selectedCity.country.toLowerCase() === c.country.toLowerCase();
              const meta = getCityMetadata(c.city);
              const subLabel = c.displayName.startsWith(`${c.city}, `)
                ? c.displayName.slice(c.city.length + 2)
                : c.country;
              return (
                <SelectableItem
                  key={`${c.city}-${c.region}-${c.country}-${idx}`}
                  variant={SelectableItemVariant.TILE}
                  isSelected={isSelected}
                  onClick={actionSelectCity(c)}
                  icon={
                    <MapPin
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isSelected ? 'text-violet-400' : 'text-zinc-500'
                      }`}
                    />
                  }
                  label={
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-zinc-100">{c.city}</span>
                      {meta?.peakEveningHour && (
                        <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-amber-400 bg-amber-400/10 border border-amber-400/20 px-1.5 py-0.2 rounded-md">
                          <Clock className="w-2.5 h-2.5" />
                          Peak {meta.peakEveningHour}
                        </span>
                      )}
                    </div>
                  }
                  sublabel={subLabel}
                  badge={isSelected ? <Check className="h-4 w-4 text-violet-400 shrink-0" /> : undefined}
                  className="w-full !p-2"
                />
              );
            })
          )}
        </div>
      </div>
    </Modal>
  );
};
