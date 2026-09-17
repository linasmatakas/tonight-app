import React, { useState, useEffect } from 'react';
import { MapPin, Search, Navigation, Check, Loader2, Clock, AlertCircle } from 'lucide-react';
import { useModal, useFilters } from '../../../hooks';
import { POPULAR_CITIES } from '../../../data/categories';
import { getCityMetadata } from '../../../data/cities';
import { CityOption, ModalType } from '../../../types';
import { reverseGeocodeLocation } from '../../../utils/maps';
import { PlacesService } from '../../../services/places';
import { Modal, Button, InputField, Label } from '../../ui';

export const CitySelectorModal: React.FC = () => {
  const { activeModal, closeModal, triggerToast } = useModal();
  const { selectedCity, setSelectedCity } = useFilters();
  const isCityModalOpen = activeModal?.type === ModalType.CITY_SELECTOR;
  const payload = activeModal?.type === ModalType.CITY_SELECTOR ? activeModal.payload : undefined;

  const [searchQuery, setSearchQuery] = useState(payload?.initialQuery || '');
  const [autocompleteResults, setAutocompleteResults] = useState<CityOption[]>(POPULAR_CITIES);
  const [isLoading, setIsLoading] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [geoStatusMessage, setGeoStatusMessage] = useState<string>();

  useEffect(() => {
    if (isCityModalOpen && payload?.initialQuery) {
      setSearchQuery(payload.initialQuery);
    }
  }, [isCityModalOpen, payload?.initialQuery]);

  const handleClose = React.useCallback(() => {
    closeModal();
    setSearchQuery('');
    setGeoStatusMessage(undefined);
  }, [closeModal]);

  // Fetch autocompleted places when search query changes
  useEffect(() => {
    if (!isCityModalOpen) {return;}

    if (!searchQuery.trim()) {
      setAutocompleteResults(POPULAR_CITIES);
      return;
    }

    const timer = setTimeout(async () => {
      setIsLoading(true);
      const res = await PlacesService.autocompleteCities(searchQuery);
      if (res.ok) {
        setAutocompleteResults(res.data.length > 0 ? res.data : POPULAR_CITIES);
      } else {
        setAutocompleteResults(POPULAR_CITIES);
      }
      setIsLoading(false);
    }, 280);

    return () => clearTimeout(timer);
  }, [searchQuery, isCityModalOpen]);

  const handleSelectCity = (city: CityOption) => {
    setSelectedCity(city);
    closeModal();
    setSearchQuery('');
    setGeoStatusMessage(undefined);
    triggerToast(`Location updated to ${city.displayName} 📍`, undefined, 'success');
  };

  const handleDetectLocation = () => {
    setGeoStatusMessage(undefined);
    if (!navigator.geolocation) {
      setGeoStatusMessage('Geolocation is not supported in this browser environment.');
      return;
    }

    setDetecting(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;

        const res = await reverseGeocodeLocation(lat, lng);
        if (res.ok && res.data.city) {
          const detectedCity: CityOption = {
            city: res.data.city,
            region: res.data.region || '',
            country: res.data.country || 'Detected Location',
            displayName: res.data.displayName,
            lat,
            lng,
          };
          handleSelectCity(detectedCity);
          triggerToast(`Location detected: ${detectedCity.displayName}!`, undefined, 'success');
          setDetecting(false);
          return;
        }

        // Fallback to closest popular city
        setDetecting(false);
        const lon = pos.coords.longitude;
        let detected = POPULAR_CITIES[0]; // New York
        if (lon < -100) {
          detected = POPULAR_CITIES[4]; // LA
        } else if (lon > -10 && lon < 40) {
          detected = POPULAR_CITIES[1]; // London
        } else if (lon > 100) {
          detected = POPULAR_CITIES[2]; // Tokyo
        }
        handleSelectCity(detected);
        triggerToast(`Location detected near ${detected.displayName}!`, undefined, 'success');
      },
      (err) => {
        setDetecting(false);
        const isDenied = err.code === 1;
        setGeoStatusMessage(
          isDenied
            ? 'GPS location access was denied by browser permissions. Choose a city below.'
            : 'Could not obtain GPS location coordinates. Choose a city below.'
        );
      },
      { timeout: 8000 }
    );
  };


  return (
    <Modal
      isOpen={isCityModalOpen}
      onClose={handleClose}
      maxWidth="md"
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
        {/* Auto Detect Location Button */}
        <Button
          variant="outline"
          size="sm"
          onClick={handleDetectLocation}
          disabled={detecting}
          isLoading={detecting}
          leftIcon={<Navigation className="h-3.5 w-3.5" />}
          className="w-full !border-violet-500/30 !bg-violet-600/10 text-violet-300 hover:!bg-violet-600/20"
        >
          {detecting ? 'Detecting place coordinates...' : 'Detect My Location'}
        </Button>

        {geoStatusMessage && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
            <AlertCircle className="h-3.5 w-3.5 flex-shrink-0 text-amber-400" />
            <span>{geoStatusMessage}</span>
          </div>
        )}

        {/* Autocomplete Search Input */}
        <div className="relative">
          <InputField
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Type city name (e.g. Austin, Paris, Tokyo)..."
            icon={<Search className="h-4 w-4 text-zinc-500" />}
            rightElement={
              isLoading ? (
                <Loader2 className="h-4 w-4 text-violet-400 animate-spin" />
              ) : undefined
            }
          />
        </div>

        {/* Section Header */}
        <Label as="div" variant="uppercase-muted" size="2xs" className="px-1 py-0.5 flex items-center justify-between">
          <span>{searchQuery.trim() ? 'Autocompleted Results' : 'Popular Cities'}</span>
        </Label>

        {/* Autocompleted Places List */}
        <div className="space-y-1 max-h-64 overflow-y-auto pr-1">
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
                <button
                  key={`${c.city}-${c.region}-${c.country}-${idx}`}
                  type="button"
                  onClick={() => handleSelectCity(c)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs cursor-pointer transition ${
                    isSelected
                      ? 'border border-violet-500/40 bg-violet-500/15 text-white font-semibold'
                      : 'border border-transparent text-zinc-300 hover:border-zinc-800 hover:bg-zinc-900/60'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <MapPin
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isSelected ? 'text-violet-400' : 'text-zinc-500'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-zinc-100">{c.city}</span>
                        {meta?.peakEveningHour && (
                          <span className="hidden sm:inline-flex items-center gap-1 text-[10px] text-amber-400 bg-amber-400/10 border border-amber-400/20 px-1.5 py-0.2 rounded-md">
                            <Clock className="w-2.5 h-2.5" />
                            Peak {meta.peakEveningHour}
                          </span>
                        )}
                      </div>
                      <span className="text-zinc-400 text-[11px] truncate block">
                        {subLabel}
                      </span>
                    </div>
                  </div>
                  {isSelected && <Check className="h-4 w-4 text-violet-400 shrink-0" />}
                </button>
              );
            })
          )}
        </div>
      </div>
    </Modal>
  );
};
