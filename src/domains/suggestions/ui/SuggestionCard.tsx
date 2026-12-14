import React from 'react';
import { Home, Globe, MapPin, Check, Plus, Edit3 } from 'lucide-react';
import {
  SuggestionItem,
  ScopeFilter,
  ButtonVariant,
  ButtonSize,
  BadgeVariant,
  BadgeSize,
  CardVariant,
  IconSize,
  IconTone,
  LabelAsTag,
  LabelVariant,
  LabelSize,
} from '#shared/types';
import { getHomeSpaceDisplay } from '#shared/utils/activity';
import { getCategoryMeta } from '#shared/data/categories';
import { getCategoryIcon } from '#shared/data/categoryIcons';
import { Badge, Button, Card, Divider, Icon, IconButton, Label, Stack, Row } from '#shared/ui';

const SCOPE_LOCATION_ICON: Record<ScopeFilter, { icon: typeof Home; tone: IconTone }> = {
  [ScopeFilter.HOME]: { icon: Home, tone: IconTone.WARNING },
  [ScopeFilter.WORLDWIDE]: { icon: Globe, tone: IconTone.ACCENT },
  [ScopeFilter.CITY]: { icon: MapPin, tone: IconTone.DANGER },
};

export interface SuggestionCardProps {
  key?: React.Key;
  suggestion: SuggestionItem;
  scope: ScopeFilter;
  isHighlighted?: boolean;
  alreadyInPlan?: boolean;
  isLocking?: boolean;
  isDisabled?: boolean;
  onLockIn: (suggestion: SuggestionItem) => void;
  onCustomize?: (suggestion: SuggestionItem) => void;
  id?: string;
}

export function SuggestionCard({
  suggestion,
  scope,
  isHighlighted = false,
  alreadyInPlan = false,
  isLocking = false,
  isDisabled = false,
  onLockIn,
  onCustomize,
  id,
}: SuggestionCardProps) {
  const catMeta = getCategoryMeta(suggestion.category, scope);
  const effectiveLocationScope = suggestion.scope === ScopeFilter.HOME ? ScopeFilter.HOME : scope;
  const locationIcon = SCOPE_LOCATION_ICON[effectiveLocationScope];

  const actionCustomize = () => {
    onCustomize?.(suggestion);
  };

  const actionLockIn = () => {
    onLockIn(suggestion);
  };

  return (
    <Card id={id} variant={isHighlighted ? CardVariant.HIGHLIGHT : CardVariant.SUBTLE} padded>
      <Stack lg between className="h-full">
        <Stack sm>
          {/* Category & Badge */}
          <Row between xs>
            <Badge
              variant={BadgeVariant.DEFAULT}
              size={BadgeSize.XS}
              leftIcon={
                <Icon icon={getCategoryIcon(catMeta.iconName)} size={IconSize.XS} className={catMeta.iconColor} />
              }
            >
              {catMeta.name}
            </Badge>

            <Row xs>
              {isHighlighted && (
                <Badge variant={BadgeVariant.WARNING} size={BadgeSize.XS}>
                  Picked 🎲
                </Badge>
              )}
              {suggestion.badge && !isHighlighted && (
                <Badge variant={BadgeVariant.ACCENT} size={BadgeSize.XS}>
                  {suggestion.badge}
                </Badge>
              )}
            </Row>
          </Row>

          {/* Title & Description */}
          <Stack xs>
            <h3 className="text-body font-bold text-content-primary tracking-tight line-clamp-1">{suggestion.title}</h3>
            <p className="text-body-muted leading-relaxed line-clamp-2">{suggestion.description}</p>
          </Stack>

          {/* Venue or Location */}
          {suggestion.venueOrPlace && (
            <Row xs className="min-w-0">
              <Icon icon={locationIcon.icon} size={IconSize.XS} tone={locationIcon.tone} />
              <span className="text-caption truncate">
                {effectiveLocationScope === ScopeFilter.HOME
                  ? getHomeSpaceDisplay(suggestion.venueOrPlace)
                  : suggestion.venueOrPlace}
              </span>
            </Row>
          )}
        </Stack>

        {/* Footer Actions */}
        <Stack md>
          <Divider decorative />
          <Row between sm>
            <Label as={LabelAsTag.SPAN} variant={LabelVariant.UPPERCASE_MUTED} size={LabelSize.TWO_XS}>
              {suggestion.vibe}
            </Label>

            <Row xs>
              {alreadyInPlan ? (
                <Row xs>
                  <Icon icon={Check} size={IconSize.SM} tone={IconTone.SUCCESS} />
                  <span className="text-body-small font-semibold text-success-content">In Itinerary</span>
                </Row>
              ) : (
                <>
                  {onCustomize && (
                    <IconButton
                      icon={<Icon icon={Edit3} size={IconSize.SM} />}
                      aria-label="Customize notes or time before adding"
                      title="Customize notes or time before adding"
                      variant={ButtonVariant.GHOST}
                      size={ButtonSize.XS}
                      disabled={isLocking || isDisabled}
                      onClick={actionCustomize}
                    />
                  )}

                  <Button
                    variant={ButtonVariant.PRIMARY}
                    size={ButtonSize.XS}
                    disabled={isLocking || isDisabled}
                    isLoading={isLocking}
                    leftIcon={<Icon icon={Plus} size={IconSize.SM} />}
                    onClick={actionLockIn}
                  >
                    Lock In
                  </Button>
                </>
              )}
            </Row>
          </Row>
        </Stack>
      </Stack>
    </Card>
  );
}
