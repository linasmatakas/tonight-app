export enum ThemeTokenKind {
  COLOR = 'color',
  FONT = 'font',
  TEXT = 'text',
  SPACING = 'spacing',
  HEIGHT = 'height',
  RADIUS = 'radius',
  MOTION = 'motion',
  RUNTIME = 'runtime',
}

export interface ScrapedThemeToken {
  name: string;
  value: string;
  comment?: string;
  kind: ThemeTokenKind;
  tailwindHint?: string;
  isLightColor?: boolean;
}

export interface ScrapedThemeSection {
  id: string;
  title: string;
  primaryKind: ThemeTokenKind;
  utilityHint?: string;
  tokens: ScrapedThemeToken[];
}

export interface ColorTokenGroup {
  id: string;
  tokens: ScrapedThemeToken[];
}

export interface ScrapedCssUtility {
  name: string;
  comment?: string;
  body: string;
}

export interface ScrapedThemeData {
  sections: ScrapedThemeSection[];
  colorGroups: ColorTokenGroup[];
  zIndexTokens: ScrapedThemeToken[];
  runtimeOffsetTokens: ScrapedThemeToken[];
  typographyPresets: ScrapedCssUtility[];
  focusUtilities: ScrapedCssUtility[];
  otherUtilities: ScrapedCssUtility[];
  neonUtilities: ScrapedCssUtility[];
}
