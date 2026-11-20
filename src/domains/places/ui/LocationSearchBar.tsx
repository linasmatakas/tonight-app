import React, { useState, useEffect } from 'react';
import { MapPin, Check } from 'lucide-react';
import { useFilters, useModal, useToast } from '#shared/hooks';
import { POPULAR_CITIES } from '#shared/data/categories';
import { CityOption, ModalType, ButtonVariant, ButtonSize, ToastVariant, IconSize, IconTone } from '#shared/types';
import { Autocomplete, Button, Row, Icon } from '#shared/ui';
import { placesApi } from '../services/placesApi';

export function LocationSearchBar() {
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
    <Autocomplete<CityOption>
      className="w-full sm:w-[320px] md:w-[360px] lg:w-[380px] max-w-full shrink-0"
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
      leftElement={<Icon icon={MapPin} size={IconSize.MD} tone={IconTone.ACCENT} />}
      rightElement={
        <Button
          variant={ButtonVariant.ACCENT_SOFT}
          size={ButtonSize.XS}
          compact
          onClick={actionOpenCitySelector}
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
            <Row sm className="min-w-0">
              <div
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-compact ${
                  isHighlighted ? 'bg-accent-fill text-white' : 'bg-surface-primary text-content-muted'
                }`}
              >
                <Icon icon={MapPin} size={IconSize.XS} />
              </div>
              <div className="min-w-0">
                <div className="text-body-strong truncate">{item.city}</div>
                <div className="text-caption truncate">{subLabel}</div>
              </div>
            </Row>

            {isCurrentCity && <Icon icon={Check} size={IconSize.MD} tone={IconTone.ACCENT} />}
          </>
        );
      }}
    />
  );
}
