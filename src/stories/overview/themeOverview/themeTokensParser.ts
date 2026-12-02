import { parse as parseCss, type ChildNode, type Container, type Declaration, type Root } from 'postcss';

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

const INTERNAL_UTILITY_PREFIXES = ['scrollbar-', 'modal-'];
const MAX_ALIAS_HOPS = 5;

const SECTION_KIND_ORDER: Record<ThemeTokenKind, number> = {
  [ThemeTokenKind.COLOR]: 10,
  [ThemeTokenKind.SPACING]: 20,
  [ThemeTokenKind.HEIGHT]: 21,
  [ThemeTokenKind.FONT]: 30,
  [ThemeTokenKind.TEXT]: 31,
  [ThemeTokenKind.RADIUS]: 32,
  [ThemeTokenKind.MOTION]: 33,
  [ThemeTokenKind.RUNTIME]: 40,
};

const COLOR_GROUP_ORDER: Record<string, number> = {
  surfaces: 10,
  content: 11,
  lines: 12,
  overlays: 13,
  accent: 14,
  'accent-secondary': 15,
};

const KIND_PREFIXES: Array<[string, ThemeTokenKind]> = [
  ['--color-', ThemeTokenKind.COLOR],
  ['--font-', ThemeTokenKind.FONT],
  ['--text-', ThemeTokenKind.TEXT],
  ['--spacing-', ThemeTokenKind.SPACING],
  ['--height-', ThemeTokenKind.HEIGHT],
  ['--radius-', ThemeTokenKind.RADIUS],
  ['--duration-', ThemeTokenKind.MOTION],
  ['--ease-', ThemeTokenKind.MOTION],
];

function classifyTokenKind(name: string): ThemeTokenKind {
  return KIND_PREFIXES.find(([prefix]) => name.startsWith(prefix))?.[1] ?? ThemeTokenKind.RUNTIME;
}

function parseCssColorToRgb(raw: string): [number, number, number] | undefined {
  const trimmed = raw.trim();
  const hexMatch = trimmed.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hexMatch) {
    const hex = hexMatch[1];
    if (hex.length === 3) {
      return [parseInt(hex[0] + hex[0], 16), parseInt(hex[1] + hex[1], 16), parseInt(hex[2] + hex[2], 16)];
    }
    return [parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16)];
  }
  const rgbaMatch = trimmed.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  return rgbaMatch ? [Number(rgbaMatch[1]), Number(rgbaMatch[2]), Number(rgbaMatch[3])] : undefined;
}

function isLightCssColor(value: string): boolean {
  const rgb = parseCssColorToRgb(value);
  if (!rgb) {
    return false;
  }
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.28;
}

function deriveSpacingHint(slug: string): string {
  if (slug.endsWith('-x')) {
    return `px-${slug}`;
  }
  if (slug.endsWith('-y')) {
    return `py-${slug}`;
  }
  if (slug === 'section' || slug === 'form' || slug.startsWith('field-')) {
    return `gap-${slug}`;
  }
  if (slug === 'card' || slug === 'modal') {
    return `p-${slug}`;
  }
  return `p-${slug} / gap-${slug}`;
}

function deriveTailwindHint(name: string, kind: ThemeTokenKind): string | undefined {
  switch (kind) {
    case ThemeTokenKind.COLOR: {
      const slug = name.replace(/^--color-/, '');
      if (slug.startsWith('content-') || slug.endsWith('-content')) {
        return `text-${slug}`;
      }
      if (slug.startsWith('line-') || slug.endsWith('-line')) {
        return `border-${slug}`;
      }
      return `bg-${slug}`;
    }
    case ThemeTokenKind.FONT:
      return `font-${name.replace(/^--font-/, '')}`;
    case ThemeTokenKind.TEXT:
      return `text-${name.replace(/^--text-/, '')}`;
    case ThemeTokenKind.SPACING:
      return deriveSpacingHint(name.replace(/^--spacing-/, ''));
    case ThemeTokenKind.HEIGHT:
      return `h-${name.replace(/^--height-/, '')}`;
    case ThemeTokenKind.RADIUS:
      return `rounded-${name.replace(/^--radius-/, '')}`;
    case ThemeTokenKind.MOTION:
      return name.startsWith('--duration-')
        ? `duration-${name.replace(/^--duration-/, '')}`
        : `ease-${name.replace(/^--ease-/, '')}`;
    default:
      return undefined;
  }
}

function deriveColorGroupKey(tokenName: string): string {
  const slug = tokenName.replace(/^--color-/, '');
  if (slug === 'app-surface' || slug.startsWith('surface-')) {
    return 'surfaces';
  }
  if (slug.startsWith('content-')) {
    return 'content';
  }
  if (slug.startsWith('line-')) {
    return 'lines';
  }
  if (slug.endsWith('-overlay') || slug.startsWith('overlay-')) {
    return 'overlays';
  }
  if (slug.startsWith('accent-secondary-')) {
    return 'accent-secondary';
  }
  return slug.split('-')[0] || 'other';
}

function groupColorTokens(sections: ScrapedThemeSection[]): ColorTokenGroup[] {
  const buckets = new Map<string, ScrapedThemeToken[]>();
  for (const section of sections) {
    for (const token of section.tokens) {
      if (token.kind !== ThemeTokenKind.COLOR) {
        continue;
      }
      const key = deriveColorGroupKey(token.name);
      const list = buckets.get(key) ?? [];
      list.push(token);
      buckets.set(key, list);
    }
  }
  return Array.from(buckets.entries())
    .sort(([a], [b]) => (COLOR_GROUP_ORDER[a] ?? 50) - (COLOR_GROUP_ORDER[b] ?? 50))
    .map(([id, tokens]) => ({ id, tokens }));
}

function isInlineComment(node: ChildNode | undefined, decl: Declaration): boolean {
  return node?.type === 'comment' && node.source?.start?.line === decl.source?.end?.line;
}

function parseContainerSections(containers: Container[], defaultTitle: string): ScrapedThemeSection[] {
  const sections: ScrapedThemeSection[] = [];
  let current: ScrapedThemeSection | undefined;

  const ensureSection = (rawHeader: string) => {
    const [rawTitle, utilityHint] = rawHeader.split('->').map((p) => p.trim());
    const title = rawTitle || defaultTitle;
    current = {
      id: title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, ''),
      title,
      primaryKind: ThemeTokenKind.RUNTIME,
      utilityHint,
      tokens: [],
    };
    sections.push(current);
  };

  for (const container of containers) {
    const nodes = container.nodes ?? [];
    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i];
      if (node.type === 'comment') {
        ensureSection(node.text);
        continue;
      }
      if (node.type === 'decl' && node.prop.startsWith('--')) {
        if (!current) {
          ensureSection(defaultTitle);
        }
        const next = nodes[i + 1];
        let comment: string | undefined;
        if (isInlineComment(next, node) && next.type === 'comment') {
          comment = next.text;
          i += 1;
        }
        const kind = classifyTokenKind(node.prop);
        current?.tokens.push({
          name: node.prop,
          value: node.value.trim(),
          comment,
          kind,
          tailwindHint: deriveTailwindHint(node.prop, kind),
          ...(kind === ThemeTokenKind.COLOR ? { isLightColor: isLightCssColor(node.value) } : {}),
        });
      }
    }
  }

  return sections
    .filter((s) => s.tokens.length > 0)
    .map((s) => ({ ...s, primaryKind: s.tokens[0].kind }))
    .sort((a, b) => (SECTION_KIND_ORDER[a.primaryKind] ?? 99) - (SECTION_KIND_ORDER[b.primaryKind] ?? 99));
}

function extractUtilities(root: Root): ScrapedCssUtility[] {
  const utilities: ScrapedCssUtility[] = [];

  root.walkAtRules('utility', (rule) => {
    const prev = rule.prev();
    const comment = prev?.type === 'comment' && !prev.text.startsWith('===') ? prev.text : undefined;
    const body = (rule.nodes ?? [])
      .map((child) => child.toString().trim())
      .filter(Boolean)
      .join('\n');
    utilities.push({ name: rule.params.trim(), comment, body });
  });

  return utilities;
}

function resolveColorAliases(sections: ScrapedThemeSection[]): void {
  const byName = new Map(sections.flatMap((s) => s.tokens.map((t) => [t.name, t.value] as const)));

  for (const section of sections) {
    for (const token of section.tokens) {
      if (token.kind !== ThemeTokenKind.COLOR) {
        continue;
      }
      let current = token.value;
      const seen = new Set<string>([token.name]);
      for (let hop = 0; hop < MAX_ALIAS_HOPS; hop += 1) {
        const ref = current.match(/^var\(\s*(--[a-zA-Z0-9-]+)\s*\)$/)?.[1];
        const next = ref && !seen.has(ref) ? byName.get(ref) : undefined;
        if (!next || !ref) {
          break;
        }
        seen.add(ref);
        current = next;
      }
      if (current !== token.value) {
        token.value = current;
        token.isLightColor = isLightCssColor(current);
      }
    }
  }
}

/**
 * Parses `theme.css` and `neon.css` via PostCSS AST into structured theme sections,
 * color groups, split `:root` z-index / layout offset tokens, and categorized `@utility` definitions.
 */
export function scrapeThemeSources(sources: { themeCss: string; neonCss: string }): ScrapedThemeData {
  const themeRoot = parseCss(sources.themeCss);

  const themeBlocks: Container[] = [];
  themeRoot.walkAtRules('theme', (rule) => {
    themeBlocks.push(rule);
  });

  const rootBlocks: Container[] = [];
  themeRoot.walkRules(':root', (rule) => {
    if (rule.parent === themeRoot) {
      rootBlocks.push(rule);
    }
  });

  const sections = parseContainerSections(themeBlocks, 'Theme Tokens');
  resolveColorAliases(sections);

  const allRuntime = parseContainerSections(rootBlocks, 'Runtime Tokens').flatMap((s) => s.tokens);
  const zIndexTokens = allRuntime
    .filter((t) => t.name.startsWith('--z-'))
    .sort((a, b) => Number(a.value) - Number(b.value));
  const runtimeOffsetTokens = allRuntime.filter((t) => !t.name.startsWith('--z-'));

  const zIndexNames = new Set(zIndexTokens.map((t) => t.name.replace(/^--/, '')));
  const visibleThemeUtilities = extractUtilities(themeRoot).filter(
    (u) => !zIndexNames.has(u.name) && !INTERNAL_UTILITY_PREFIXES.some((prefix) => u.name.startsWith(prefix)),
  );

  const typographyPresets: ScrapedCssUtility[] = [];
  const focusUtilities: ScrapedCssUtility[] = [];
  const otherUtilities: ScrapedCssUtility[] = [];

  for (const util of visibleThemeUtilities) {
    if (util.name.startsWith('text-')) {
      typographyPresets.push(util);
    } else if (util.name.startsWith('focus-ring')) {
      focusUtilities.push(util);
    } else {
      otherUtilities.push(util);
    }
  }

  return {
    sections,
    colorGroups: groupColorTokens(sections),
    zIndexTokens,
    runtimeOffsetTokens,
    typographyPresets,
    focusUtilities,
    otherUtilities,
    neonUtilities: extractUtilities(parseCss(sources.neonCss)),
  };
}
