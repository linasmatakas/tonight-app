import React, { useState, useEffect } from 'react';
import { MapPin, Check } from 'lucide-react';
import { useFilters, useModal, useToast } from '../../../hooks';
import { POPULAR_CITIES } from '../../../data/categories';
import { CityOption, ModalType, ButtonVariant, ButtonSize, ToastVariant } from '../../../types';
import { placesApi } from '../../../services';
import { AutocompleteSearch, Button } from '../../ui';

export const LocationSearchBar: React.FC = () => {
  const { selectedCity, setSelectedCity } = useFilters();
  const { openModal } = useModal();
  const { triggerToast } = useToast();

  const [isOpen, setIsOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [suggestions, setSuggestions] = useState<CityOption[]>(POPULAR_CITIES);
  const [isLoading, setIsLoading] = useState(false);

  // Fetch autocompleted places
  useEffect(() => {
    if (!isOpen) {return;}

    if (!inputValue.trim()) {
      setSuggestions(POPULAR_CITIES);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      const res = await placesApi.autocompleteCities(inputValue);
      if (res.ok) {
        setSuggestions(res.data.length > 0 ? res.data : POPULAR_CITIES);
      } else {
        setSuggestions(POPULAR_CITIES);
      }
      setIsLoading(false);
    }, 180);

    return () => clearTimeout(timer);
  }, [inputValue, isOpen]);

  const actionSelectPlace = (place: CityOption) => {
    setSelectedCity(place);
    triggerToast(`Switched city to ${place.displayName} 📍`, undefined, ToastVariant.SUCCESS);
    setIsOpen(false);
    setInputValue('');
  };

  const actionInputChange = (val: string) => {
    setInputValue(val);
  };

  const actionOpenChange = (open: boolean) => {
    setIsOpen(open);
    if (!open) {setInputValue('');}
  };

  const actionOpenCitySelector = () => {
    openModal(ModalType.CITY_SELECTOR);
  };

  return (
    <AutocompleteSearch<CityOption>
      className="max-w-none sm:max-w-md min-w-0"
      options={suggestions}
      value={isOpen ? inputValue : selectedCity.displayName}
      onInputChange={actionInputChange}
      onSelect={actionSelectPlace}
      isOpen={isOpen}
      onOpenChange={actionOpenChange}
      getKey={(item, idx) => `${item.city}-${item.region}-${item.country}-${idx}`}
      getDisplayValue={(item) => item.displayName}
      selectedOptionKey={`${selectedCity.city}-${selectedCity.region}-${selectedCity.country}-selected`}
      isLoading={isLoading}
      headerLabel={inputValue.trim() ? 'Verified Cities' : 'Popular Cities'}
      emptyStateMessage="No matching cities found. Try typing city name (e.g. Austin, Paris, Tokyo)."
      placeholder="Search city or destination..."
      leftIcon={<MapPin className="h-3.5 w-3.5 text-violet-400 shrink-0" />}
      actionButton={
        <Button
          variant={ButtonVariant.GHOST}
          size={ButtonSize.XS}
          onClick={actionOpenCitySelector}
          className="!text-[11px] !font-semibold !text-violet-400 hover:!text-violet-300 shrink-0 !px-1.5 !py-0.5 !rounded hover:!bg-violet-500/10"
          title="Open Switch City dialog"
        >
          Switch
        </Button>
      }
      renderOption={(item, isHighlighted, _isSelected) => {
        const isCurrentCity =
          selectedCity.city.toLowerCase() === item.city.toLowerCase() &&
          selectedCity.country.toLowerCase() === item.country.toLowerCase();
        const subLabel = item.displayName.startsWith(`${item.city}, `)
          ? item.displayName.slice(item.city.length + 2)
          : item.country;

        return (
          <>
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                  isHighlighted ? 'bg-violet-500 text-white' : 'bg-zinc-900 text-zinc-400'
                }`}
              >
                <MapPin className="h-3 w-3" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-zinc-100 truncate">{item.city}</div>
                <div className="text-[11px] text-zinc-400 truncate">{subLabel}</div>
              </div>
            </div>

            {isCurrentCity && <Check className="h-4 w-4 text-violet-400 shrink-0" />}
          </>
        );
      }}
    />
  );
};
