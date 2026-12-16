import React, { useState } from 'react';
import { Search, Check, ChevronDown, Loader2, Star, X } from 'lucide-react';
import {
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
  LocationKind,
  ToastVariant,
  type FormFieldBindingProps,
  type FormFieldStore,
  type UserLocation,
} from '#shared/types';
import { useAsyncBusy, useFormFieldProps, useFormFieldValue, useIsMounted } from '#shared/hooks/ui';
import { useToast } from '#shared/store/ui';
import { Autocomplete, Button, IconButton, Stack, Row, Badge, Icon } from '#shared/ui';
import { isSameCityLocation, resolveCanonicalVenueCity } from '../services/resolveCanonicalVenueCity';
import { useVenueSearch } from '../state/usePlacesSearch';
import { buildCityHexRing, isPointInHex } from '../utils/cityHexBounds';
import { confirmCitySwitch } from './confirmCitySwitch';
import { useVenuePickerMap, VenueSelectionMode } from './useVenuePickerMap';
import { VenueMapCanvas } from './VenueMapCanvas';

export interface VenuePickerWithMapProps extends FormFieldBindingProps<string> {
  location: UserLocation;
  coordsStore: FormFieldStore<Coordinates | undefined>;
  initialLocationKind?: LocationKind;
  allowCitySwitch?: boolean;
  onSelectVenue?: (address?: string, coords?: Coordinates, locationKind?: LocationKind) => void;
}

export function VenuePickerWithMap(props: VenuePickerWithMapProps): React.ReactElement {
  const { location, coordsStore, initialLocationKind, allowCitySwitch = true, onSelectVenue, ...fieldProps } = props;
  const { restProps } = useFormFieldProps(fieldProps);
  const { value: activeVenue = '', disabled, onChange } = restProps;
  const coords = useFormFieldValue(coordsStore);
  const { city } = location;

  const [isOpenDropdown, setIsOpenDropdown] = useState(false);
  const { isBusy: isResolvingCitySwitch, run: runResolveCitySwitch } = useAsyncBusy();
  const isMounted = useIsMounted();

  const {
    mapContainerRef,
    searchCenter,
    selectionMode,
    isReverseGeocoding,
    wasClampedToCity,
    showScrollZoomHint,
    isWithinCityHex,
    selectVerifiedVenue,
    dropPinAtClientPoint,
    dropPinAtCenter,
    handleTextInputChange,
    handleUseCustomText,
    clearPin,
    clearAll,
  } = useVenuePickerMap({
    location,
    activeVenue,
    coords,
    initialLocationKind,
    disabled: disabled || isResolvingCitySwitch,
    onChange,
    onSelectVenue,
  });

  const isPinLocked = selectionMode === VenueSelectionMode.SELECTED_VENUE;
  const isControlDisabled = Boolean(disabled || isResolvingCitySwitch);
  const hasAnySelection = activeVenue.trim().length > 0 || coords !== undefined;

  const {
    results: effectiveLiveResults,
    isLoading: isSearchingLive,
    error: liveSearchError,
    refetch: refetchLiveVenues,
  } = useVenueSearch({
    query: activeVenue,
    city,
    center: searchCenter,
    enabled: isOpenDropdown && !isControlDisabled && !isPinLocked,
    debounceMs: 280,
  });

  const actionSelectLivePlace = (place: PlaceSearchResult) => {
    setIsOpenDropdown(false);
    const placeCoords: Coordinates = { lat: place.lat, lng: place.lng };

    if (isWithinCityHex(placeCoords)) {
      selectVerifiedVenue(place.name, place.address, placeCoords);
      return;
    }

    if (!allowCitySwitch) {
      useToast
        .getState()
        .triggerToast(
          `Outside ${city} area`,
          `${place.name} is outside the 80 km ${city} area. Pick a venue in ${city} while editing this plan.`,
          ToastVariant.WARNING,
        );
      return;
    }

    void runResolveCitySwitch(async () => {
      const targetCity = await resolveCanonicalVenueCity('', placeCoords);
      if (!isMounted()) {
        return;
      }
      const targetHexRing = targetCity ? buildCityHexRing({ lat: targetCity.lat, lng: targetCity.lng }) : undefined;
      const fitsTargetCity = Boolean(targetCity && targetHexRing && isPointInHex(placeCoords, targetHexRing));

      if (!targetCity || !fitsTargetCity || isSameCityLocation(targetCity, location)) {
        useToast
          .getState()
          .triggerToast(
            `Outside ${city} area`,
            `${place.name} is outside the 80 km ${city} area. Switch your city or pick a closer venue.`,
            ToastVariant.WARNING,
          );
        return;
      }

      const switched = await confirmCitySwitch({
        targetCity,
        currentCity: location,
        venueName: place.name,
      });

      if (!switched || !isMounted()) {
        return;
      }

      selectVerifiedVenue(place.name, place.address, placeCoords, {
        lat: targetCity.lat,
        lng: targetCity.lng,
      });
    });
  };

  const actionCustomUse = () => {
    setIsOpenDropdown(false);
    handleUseCustomText();
  };

  const actionInputChange = (val: string) => {
    setIsOpenDropdown(true);
    handleTextInputChange(val);
  };

  const actionOpenChange = (open: boolean) => {
    setIsOpenDropdown(open);
  };

  const actionToggleDropdown = () => {
    if (isControlDisabled) {
      return;
    }
    setIsOpenDropdown((prev) => !prev);
  };

  const actionClearAll = () => {
    if (isControlDisabled) {
      return;
    }
    setIsOpenDropdown(false);
    clearAll();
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

  const renderEmptyStateMessage = (): React.ReactNode => {
    if (isPinLocked) {
      return 'Venue pinned. Type to search a different place or clear to reset.';
    }
    if (activeVenue.trim().length > 0) {
      return (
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
      );
    }
    return 'Search any venue, restaurant, or landmark...';
  };

  return (
    <Stack sm>
      {/* Free Search Autocomplete Input */}
      <Autocomplete<PlaceSearchResult>
        {...fieldProps}
        disabled={isControlDisabled}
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
        isLoading={isSearchingLive || isResolvingCitySwitch}
        searchError={liveSearchError ? 'Live search unavailable' : undefined}
        onRetrySearch={actionRetryLiveSearch}
        emptyStateMessage={renderEmptyStateMessage()}
        placeholder={`Search any venue, restaurant, bar, address, or landmark in ${city}...`}
        leftElement={
          isSearchingLive || isResolvingCitySwitch ? (
            <Icon icon={Loader2} size={IconSize.MD} tone={IconTone.WARNING} spin />
          ) : (
            <Icon icon={Search} size={IconSize.MD} tone={IconTone.MUTED} />
          )
        }
        rightElement={
          <Row xs>
            {hasAnySelection && (
              <IconButton
                variant={ButtonVariant.GHOST}
                size={ButtonSize.XS}
                disabled={isControlDisabled}
                onClick={actionClearAll}
                aria-label="Clear venue and pin"
                icon={<Icon icon={X} size={IconSize.SM} />}
              />
            )}
            <IconButton
              variant={ButtonVariant.GHOST}
              size={ButtonSize.XS}
              disabled={isControlDisabled}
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
          </Row>
        }
        renderOption={(item) => {
          const isOutsideCity = !isWithinCityHex({ lat: item.lat, lng: item.lng });
          return (
            <Row align={LayoutAlign.START} between sm fullWidth>
              <Stack none className="min-w-0 flex-1">
                <Row wrap xs>
                  <span className="text-body-strong text-accent-content">{item.name}</span>
                  {item.category && (
                    <Badge variant={BadgeVariant.WARNING} size={BadgeSize.XS}>
                      {item.category}
                    </Badge>
                  )}
                  {isOutsideCity && (
                    <Badge variant={BadgeVariant.MUTED} size={BadgeSize.XS}>
                      Outside {city}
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
          );
        }}
      />

      {/* Embedded Interactive Nocturnal Map */}
      <VenueMapCanvas
        containerRef={mapContainerRef}
        city={city}
        hasPin={coords !== undefined}
        isPinLocked={isPinLocked}
        isReverseGeocoding={isReverseGeocoding}
        isResolvingCitySwitch={isResolvingCitySwitch}
        wasClampedToCity={wasClampedToCity}
        showScrollZoomHint={showScrollZoomHint}
        disabled={isControlDisabled}
        onDropPinAtClientPoint={actionDropPinAtClientPoint}
        onDropPinAtCenter={actionDropPinAtCenter}
        onClearPin={actionClearPin}
      />
    </Stack>
  );
}
