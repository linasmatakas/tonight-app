import React, { useState } from 'react';
import { Search, Check, ChevronDown, Loader2, Star } from 'lucide-react';
import {
  ActivityCategory,
  PlaceSearchResult,
  Coordinates,
  LabelVariant,
  ButtonVariant,
  ButtonSize,
  LayoutAlign,
  IconSize,
  IconTone,
  BadgeVariant,
  BadgeSize,
  type FormFieldBindingProps,
  type FormFieldStore,
} from '#shared/types';
import { useFormFieldProps, useFormFieldValue } from '#shared/hooks/ui';
import { Autocomplete, Button, IconButton, Stack, Row, Badge, Icon } from '#shared/ui';
import { useSelectedCity } from '../store/useSelectedCity';
import { useVenueSearch } from '../state/usePlacesSearch';
import { useVenuePickerMap } from './useVenuePickerMap';
import { VenueMapCanvas } from './VenueMapCanvas';

export interface VenuePickerWithMapProps extends FormFieldBindingProps<string> {
  coordsStore: FormFieldStore<Coordinates | undefined>;
  categoryStore?: FormFieldStore<ActivityCategory>;
  onSelectVenue?: (address?: string, coords?: Coordinates) => void;
}

export function VenuePickerWithMap(props: VenuePickerWithMapProps): React.ReactElement {
  const { coordsStore, categoryStore: _categoryStore, onSelectVenue, ...fieldProps } = props;
  const { restProps } = useFormFieldProps(fieldProps);
  const { value: activeVenue = '', disabled, onChange } = restProps;
  const coords = useFormFieldValue(coordsStore);
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const city = selectedCity.city;

  const [isOpenDropdown, setIsOpenDropdown] = useState(false);

  const {
    mapContainerRef,
    searchCenter,
    isReverseGeocoding,
    wasClampedToCity,
    showScrollZoomHint,
    focusSelectedPlace,
    dropPinAtClientPoint,
    dropPinAtCenter,
    clearPin,
    markManualNameEdit,
  } = useVenuePickerMap({
    selectedCity,
    activeVenue,
    coords,
    disabled,
    onChange,
    onSelectVenue,
  });

  const {
    results: effectiveLiveResults,
    isLoading: isSearchingLive,
    error: liveSearchError,
    refetch: refetchLiveVenues,
  } = useVenueSearch({
    query: activeVenue,
    city,
    center: searchCenter,
    debounceMs: 280,
  });

  const actionSelectLivePlace = (place: PlaceSearchResult) => {
    setIsOpenDropdown(false);
    const nextCoords = focusSelectedPlace(place.name, { lat: place.lat, lng: place.lng });
    onChange?.(place.name);
    onSelectVenue?.(place.address, nextCoords);
  };

  const actionCustomUse = () => {
    setIsOpenDropdown(false);
    markManualNameEdit();
    if (coords !== undefined) {
      onSelectVenue?.(undefined, undefined);
    }
  };

  const actionInputChange = (val: string) => {
    setIsOpenDropdown(true);
    markManualNameEdit(val);
    onChange?.(val);
    if (coords !== undefined) {
      onSelectVenue?.(undefined, undefined);
    }
  };

  const actionOpenChange = (open: boolean) => {
    setIsOpenDropdown(open);
  };

  const actionToggleDropdown = () => {
    if (disabled) {
      return;
    }
    setIsOpenDropdown((prev) => !prev);
  };

  const actionRetryLiveSearch = () => {
    refetchLiveVenues();
  };

  const actionDropPinAtClientPoint = (clientX: number, clientY: number) => {
    dropPinAtClientPoint(clientX, clientY);
  };

  const actionDropPinAtCenter = () => {
    dropPinAtCenter();
  };

  const actionClearPin = () => {
    clearPin();
  };

  return (
    <Stack sm>
      {/* Free Search Autocomplete Input */}
      <Autocomplete<PlaceSearchResult>
        {...fieldProps}
        label="Place / Venue & Live Map"
        labelVariant={LabelVariant.UPPERCASE_MUTED}
        options={effectiveLiveResults}
        value={activeVenue}
        onInputChange={actionInputChange}
        onSelect={actionSelectLivePlace}
        isOpen={isOpenDropdown}
        onOpenChange={actionOpenChange}
        getKey={(item) => item.id}
        getDisplayValue={(item) => item.name}
        isLoading={isSearchingLive}
        searchError={liveSearchError ? 'Live search unavailable' : undefined}
        onRetrySearch={actionRetryLiveSearch}
        emptyStateMessage={
          activeVenue.trim().length > 0 ? (
            <div className="py-1 text-center">
              <Stack center sm>
                <span className="text-body-muted truncate">No match for "{activeVenue}"</span>
                <Button
                  type="button"
                  variant={ButtonVariant.PRIMARY}
                  size={ButtonSize.XS}
                  leftIcon={<Icon icon={Check} size={IconSize.XS} />}
                  onClick={actionCustomUse}
                >
                  Use "{activeVenue}"
                </Button>
              </Stack>
            </div>
          ) : (
            'Search any venue, restaurant, or landmark...'
          )
        }
        placeholder={`Search any venue, restaurant, bar, address, or landmark in ${city}...`}
        leftElement={
          isSearchingLive ? (
            <Icon icon={Loader2} size={IconSize.MD} tone={IconTone.WARNING} spin />
          ) : (
            <Icon icon={Search} size={IconSize.MD} tone={IconTone.MUTED} />
          )
        }
        rightElement={
          <IconButton
            variant={ButtonVariant.GHOST}
            size={ButtonSize.XS}
            onClick={actionToggleDropdown}
            aria-label="Toggle venue dropdown"
            icon={
              <Icon
                icon={ChevronDown}
                size={IconSize.SM}
                className={`transition-transform ${isOpenDropdown ? 'rotate-180' : ''}`}
              />
            }
          />
        }
        renderOption={(item) => (
          <Row align={LayoutAlign.START} between sm fullWidth>
            <Stack none className="min-w-0 flex-1">
              <Row wrap xs>
                <span className="text-body-strong text-accent-content">{item.name}</span>
                {item.category && (
                  <Badge variant={BadgeVariant.WARNING} size={BadgeSize.XS}>
                    {item.category}
                  </Badge>
                )}
              </Row>
              <p className="text-caption truncate">{item.address}</p>
            </Stack>
            {item.rating && (
              <Badge
                variant={BadgeVariant.WARNING}
                size={BadgeSize.XS}
                leftIcon={<Icon icon={Star} size={IconSize.TWO_XS} className="fill-warning-content" />}
              >
                {item.rating}
              </Badge>
            )}
          </Row>
        )}
      />

      {/* Embedded Interactive Nocturnal Map */}
      <VenueMapCanvas
        containerRef={mapContainerRef}
        city={city}
        query={activeVenue}
        hasPin={coords !== undefined}
        isReverseGeocoding={isReverseGeocoding}
        wasClampedToCity={wasClampedToCity}
        showScrollZoomHint={showScrollZoomHint}
        disabled={disabled}
        onDropPinAtClientPoint={actionDropPinAtClientPoint}
        onDropPinAtCenter={actionDropPinAtCenter}
        onClearPin={actionClearPin}
      />
    </Stack>
  );
}
