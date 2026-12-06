import React, { useState } from 'react';
import { MapPin, Search, Check, Loader2, Clock, RotateCcw } from 'lucide-react';
import { useToast } from '#shared/store/ui';
import { getCityMetadata } from '../utils/cityMetadata';
import {
  CityOption,
  CitySelectorPayload,
  BaseModalProps,
  ButtonVariant,
  ButtonSize,
  NoticeVariant,
  SelectableItemVariant,
  ToastVariant,
  LabelVariant,
  LabelSize,
  LabelAsTag,
  ModalMaxWidth,
  BadgeVariant,
  BadgeSize,
  IconSize,
  IconTone,
} from '#shared/types';
import { useSelectedCity } from '../store/useSelectedCity';
import { useCityAutocomplete } from '../state/usePlacesSearch';
import { Modal, InputField, Label, SelectableItem, Badge, Button, Notice, Stack, Row, Icon } from '#shared/ui';

export type CitySelectorModalProps = BaseModalProps<CitySelectorPayload>;

export function CitySelectorModal({ isOpen, onClose, payload, onExitComplete }: CitySelectorModalProps) {
  const triggerToast = useToast((s) => s.triggerToast);
  const selectedCity = useSelectedCity((s) => s.selectedCity);
  const setSelectedCity = useSelectedCity((s) => s.setSelectedCity);

  const [searchQuery, setSearchQuery] = useState(payload?.initialQuery || '');
  const {
    results: autocompleteResults,
    isLoading,
    error: searchError,
    refetch: refetchCities,
  } = useCityAutocomplete({
    query: searchQuery,
    enabled: isOpen,
    debounceMs: 280,
  });

  const actionSelectCity = (city: CityOption) => () => {
    setSelectedCity(city);
    onClose();
    triggerToast(`Location updated to ${city.displayName} 📍`, undefined, ToastVariant.SUCCESS);
  };

  const actionChangeSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  const actionRetrySearch = () => {
    refetchCities();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      onExitComplete={onExitComplete}
      maxWidth={ModalMaxWidth.MD}
      icon={<Icon icon={MapPin} size={IconSize.MD} />}
      title="Switch City & Location"
      subtitle="Search and select any verified city worldwide to see tonight's local feed."
      footer={
        <div className="w-full text-caption text-center">
          Selecting an autocompleted place updates live local evening plans & map pins.
        </div>
      }
    >
      <Stack md>
        {/* Autocomplete Search Input */}
        <InputField
          aria-label="Search destination city"
          value={searchQuery}
          onChange={actionChangeSearch}
          placeholder="Type city name (e.g. Austin, Paris, Tokyo)..."
          leftElement={<Icon icon={Search} size={IconSize.MD} tone={IconTone.MUTED} />}
          rightElement={isLoading ? <Icon icon={Loader2} size={IconSize.MD} tone={IconTone.ACCENT} spin /> : undefined}
        />

        {/* Inline Search Error & Retry */}
        {searchError && (
          <Notice variant={NoticeVariant.WARNING} compact>
            <Row between sm>
              <span className="min-w-0 flex-1">{searchError}</span>
              <Button
                variant={ButtonVariant.SECONDARY}
                size={ButtonSize.XS}
                compact
                isLoading={isLoading}
                leftIcon={<Icon icon={RotateCcw} size={IconSize.XS} />}
                onClick={actionRetrySearch}
                className="shrink-0"
              >
                Retry
              </Button>
            </Row>
          </Notice>
        )}

        {/* Section Header */}
        <Label
          as={LabelAsTag.DIV}
          variant={LabelVariant.UPPERCASE_MUTED}
          size={LabelSize.TWO_XS}
          className="px-1 py-0.5"
        >
          <span>{searchQuery.trim() ? 'Autocompleted Results' : 'Popular Cities'}</span>
        </Label>

        {/* Autocompleted Places List */}
        <div
          role="radiogroup"
          aria-label={searchQuery.trim() ? 'Autocompleted city results' : 'Popular cities'}
          className="max-h-64 overflow-y-auto p-1 scroll-py-1"
        >
          <Stack xs>
            {autocompleteResults.length === 0 && !isLoading && !searchError ? (
              <div className="p-4 text-center text-body-muted">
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
                      <Icon icon={MapPin} size={IconSize.SM} tone={isSelected ? IconTone.ACCENT : IconTone.MUTED} />
                    }
                    label={
                      <Row sm>
                        <span className="font-medium text-content-primary">{c.city}</span>
                        {meta?.peakEveningHour && (
                          <Badge
                            variant={BadgeVariant.WARNING}
                            size={BadgeSize.XS}
                            leftIcon={<Icon icon={Clock} size={IconSize.TWO_XS} />}
                            className="hidden sm:inline-flex"
                          >
                            Peak {meta.peakEveningHour}
                          </Badge>
                        )}
                      </Row>
                    }
                    sublabel={subLabel}
                    badge={isSelected ? <Icon icon={Check} size={IconSize.MD} tone={IconTone.ACCENT} /> : undefined}
                    className="w-full"
                  />
                );
              })
            )}
          </Stack>
        </div>
      </Stack>
    </Modal>
  );
}
