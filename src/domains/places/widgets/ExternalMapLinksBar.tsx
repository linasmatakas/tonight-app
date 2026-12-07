import React, { useMemo } from 'react';
import { ExternalLink, Smartphone } from 'lucide-react';
import { ButtonAsTag, ButtonSize, ButtonVariant, IconSize, IconTone } from '#shared/types';
import { cn } from '#shared/utils/classNames';
import { buildExternalMapLinks, buildGeoUri } from '#shared/utils/geo';
import { Button, Icon } from '#shared/ui';
import { MapProviderIcon } from './MapProviderIcons';

function supportsGeoUri(): boolean {
  return typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);
}

interface ExternalMapLinkAction {
  key: string;
  href: string;
  label: string;
  title: string;
  openInNewTab: boolean;
  icon: React.ReactElement;
}

export interface ExternalMapLinksBarProps {
  lat: number;
  lng: number;
  label: string;
  query: string;
  hasPreciseCoords: boolean;
  className?: string;
}

/**
 * Compact pill bar launching the venue in Google Maps, Apple Maps, Waze,
 * and (on Android) the native `geo:` app chooser (Uber, Bolt, Maps, etc.).
 */
export function ExternalMapLinksBar({
  lat,
  lng,
  label,
  query,
  hasPreciseCoords,
  className,
}: ExternalMapLinksBarProps): React.ReactElement {
  const showGeoLink = useMemo(() => supportsGeoUri(), []);

  const actions = useMemo<ExternalMapLinkAction[]>(() => {
    const items: ExternalMapLinkAction[] = buildExternalMapLinks({
      lat,
      lng,
      label,
      query,
      hasPreciseCoords,
    }).map((entry) => ({
      key: entry.provider,
      href: entry.openUrl,
      label: `Open in ${entry.name}`,
      title: `Open in ${entry.name}`,
      openInNewTab: true,
      icon: <MapProviderIcon provider={entry.provider} />,
    }));

    if (showGeoLink) {
      items.push({
        key: 'geo',
        href: buildGeoUri({ lat, lng, label, query, hasPreciseCoords }),
        label: 'Open in device apps (Uber, Bolt, Maps)',
        title: 'Open in device apps',
        openInNewTab: false,
        icon: <Icon icon={Smartphone} size={IconSize.XS} />,
      });
    }

    return items;
  }, [showGeoLink, lat, lng, label, query, hasPreciseCoords]);

  return (
    <div
      className={cn(
        'inline-flex items-center rounded-control border border-line-default bg-surface-secondary/95 backdrop-blur-md shadow-sm overflow-hidden',
        className,
      )}
    >
      <span className="inline-flex items-center gap-1 px-2 h-7 text-micro font-medium text-content-muted bg-surface-tertiary/60 border-r border-line-subtle select-none">
        <Icon icon={ExternalLink} size={IconSize.XS} tone={IconTone.MUTED} />
        <span>Open</span>
      </span>
      {actions.map((action, idx) => (
        <React.Fragment key={action.key}>
          {idx > 0 && <span className="h-3.5 w-px bg-line-subtle" aria-hidden="true" />}
          <Button
            as={ButtonAsTag.A}
            href={action.href}
            target={action.openInNewTab ? '_blank' : undefined}
            rel={action.openInNewTab ? 'noopener noreferrer' : undefined}
            variant={ButtonVariant.GHOST}
            size={ButtonSize.XS}
            className="h-7 w-7 p-0 rounded-none text-content-secondary hover:text-content-primary"
            aria-label={action.label}
            title={action.title}
          >
            {action.icon}
          </Button>
        </React.Fragment>
      ))}
    </div>
  );
}
