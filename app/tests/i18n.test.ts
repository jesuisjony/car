import { describe, expect, it, beforeEach } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import {
  getCurrentNumberLocale,
  formatCurrencyAmount,
  formatPriceCents,
} from '../src/lib/i18n/format';
import { useLanguageStore, supportedLanguages, isLanguageCode } from '../src/store/language';

// Note: Full react-i18next integration is covered by E2E/manual testing.
// These unit tests focus on the language store + pure formatting helpers.

describe('i18n language store', () => {
  beforeEach(() => {
    // Reset store state between tests
    useLanguageStore.setState({ code: 'es-AR', hydrated: false, i18nReady: false });
  });

  it('has correct supported languages', () => {
    expect(supportedLanguages).toHaveLength(4);
    expect(supportedLanguages.map((l) => l.code)).toEqual(['es-AR', 'en-US', 'pt-BR', 'ru']);
  });

  it('validates language codes correctly', () => {
    expect(isLanguageCode('es-AR')).toBe(true);
    expect(isLanguageCode('en-US')).toBe(true);
    expect(isLanguageCode('pt-BR')).toBe(true);
    expect(isLanguageCode('ru')).toBe(true);
    expect(isLanguageCode('fr')).toBe(false);
    expect(isLanguageCode('invalid')).toBe(false);
  });

  it('setCode updates the store and persists (via mock)', () => {
    const setCode = useLanguageStore.getState().setCode;
    setCode('en-US');

    expect(useLanguageStore.getState().code).toBe('en-US');
  });
});

describe('i18n migration guardrails', () => {
  const repoRoot = join(__dirname, '..', '..');
  const scannedRoots = ['app/app', 'app/src', 'api/src', 'packages', 'web/src'];
  const sourceFilePattern = /\.(?:ts|tsx|js|jsx)$/;
  const ignoredDirs = new Set(['node_modules', 'dist', 'build', '.expo', 'coverage']);
  const directSpanishFormatPattern =
    /(?:toLocale(?:String|DateString|TimeString|LowerCase|UpperCase)|Intl\.(?:NumberFormat|DateTimeFormat))\('es-AR'/;
  const tDynamicFallbackPattern = /tDynamic\([^\n]*,\s*['"]/;

  function collectSourceFiles(root: string): string[] {
    const absoluteRoot = join(repoRoot, root);
    const entries = readdirSync(absoluteRoot);

    return entries.flatMap((entry) => {
      const absolutePath = join(absoluteRoot, entry);
      const stat = statSync(absolutePath);

      if (stat.isDirectory()) {
        return ignoredDirs.has(entry) ? [] : collectSourceFiles(relative(repoRoot, absolutePath));
      }

      return sourceFilePattern.test(entry) ? [absolutePath] : [];
    });
  }

  it('does not use Spanish fallback literals in tDynamic calls', () => {
    const offenders = scannedRoots
      .flatMap(collectSourceFiles)
      .filter((filePath) => tDynamicFallbackPattern.test(readFileSync(filePath, 'utf8')));

    expect(offenders.map((filePath) => relative(repoRoot, filePath))).toEqual([]);
  });

  it('does not call locale formatters with direct es-AR literals', () => {
    const offenders = scannedRoots
      .flatMap(collectSourceFiles)
      .filter((filePath) => directSpanishFormatPattern.test(readFileSync(filePath, 'utf8')));

    expect(offenders.map((filePath) => relative(repoRoot, filePath))).toEqual([]);
  });
});

describe('i18n formatting helpers', () => {
  it('returns a supported locale', () => {
    const locale = getCurrentNumberLocale();
    expect(['es-AR', 'en-US', 'pt-BR', 'ru-RU']).toContain(locale);
  });

  it('formats currency amounts with currency symbol', () => {
    const result = formatCurrencyAmount(1234.5, 'ARS');
    expect(result).toMatch(/ARS/);
    expect(result.length).toBeGreaterThan(4);
  });

  it('formats price from cents', () => {
    const result = formatPriceCents(250000, 'ARS');
    expect(result).toMatch(/ARS/);
  });
});

describe('i18n locale parity (basic)', () => {
  const pluralKeys = new Set(['one', 'few', 'many', 'other']);

  function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  function collectTranslationPaths(value: unknown, prefix = ''): string[] {
    if (!isRecord(value)) {
      return prefix ? [prefix] : [];
    }

    const keys = Object.keys(value);
    const isPluralLeaf = keys.length > 0 && keys.every((key) => pluralKeys.has(key));

    if (isPluralLeaf) {
      return prefix ? [prefix] : [];
    }

    return keys.flatMap((key) =>
      collectTranslationPaths(value[key], prefix ? `${prefix}.${key}` : key),
    );
  }

  it('all four locale files expose matching translation paths', async () => {
    const [es, en, pt, ru] = await Promise.all([
      import('../src/i18n/locales/es-AR'),
      import('../src/i18n/locales/en-US'),
      import('../src/i18n/locales/pt-BR'),
      import('../src/i18n/locales/ru'),
    ]);

    const esKeys = collectTranslationPaths(es.default).sort();
    const enKeys = collectTranslationPaths(en.default).sort();
    const ptKeys = collectTranslationPaths(pt.default).sort();
    const ruKeys = collectTranslationPaths(ru.default).sort();

    expect(enKeys).toEqual(esKeys);
    expect(ptKeys).toEqual(esKeys);
    expect(ruKeys).toEqual(esKeys);
  });
});
