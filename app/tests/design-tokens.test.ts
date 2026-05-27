import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

import {
  designTokenSnapshots,
  designTokens,
  paperOfferColors,
  paperRequestColors,
} from '../../packages/ui/src/theme/tokens';

const appRoot = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const HEX_COLOR = /#[0-9A-Fa-f]{6}\b/g;
const SCAN_ROOTS = [join(appRoot, 'app'), join(appRoot, 'src')];
const EXCLUDED_PATH_PARTS = [
  `${join('app', 'request')}${join('', '/')}`,
  `${join('app', 'offer')}${join('', '/')}`,
  'PaperAuthFlow.tsx',
  'PaperRequestFlow.tsx',
  'PaperOfferFlow.tsx',
  'DevScreenFileOverlay.tsx',
  'diditSdk.ts',
  'app.config.ts',
];

function shouldScanFile(filePath: string): boolean {
  if (!/\.(tsx?|jsx?)$/.test(filePath)) {
    return false;
  }

  return !EXCLUDED_PATH_PARTS.some((part) => filePath.includes(part));
}

function collectSourceFiles(directory: string, files: string[] = []): string[] {
  for (const entry of readdirSync(directory)) {
    const fullPath = join(directory, entry);
    const stats = statSync(fullPath);

    if (stats.isDirectory()) {
      collectSourceFiles(fullPath, files);
      continue;
    }

    if (shouldScanFile(fullPath)) {
      files.push(fullPath);
    }
  }

  return files;
}

describe('design tokens', () => {
  it('locks critical shipped color values', () => {
    expect(designTokenSnapshots.productAccent).toBe('#ECF39E');
    expect(designTokenSnapshots.bannerAccent).toBe('#E9F56E');
    expect(designTokenSnapshots.bannerAccentBorder).toBe('#DCE979');
    expect(designTokenSnapshots.darkBg).toBe('#151512');
    expect(designTokenSnapshots.darkPrimaryText).toBe('#F8F6F0');
  });

  it('keeps banner accent separate from product accent', () => {
    expect(designTokens.light.bannerAccent).not.toBe(designTokens.light.accent);
    expect(designTokens.light.bannerAccent).toBe('#E9F56E');
  });

  it('preserves Paper flow legacy palettes from light tokens', () => {
    expect(paperOfferColors.accent).toBe(designTokens.light.accent);
    expect(paperOfferColors.app).toBe(designTokens.light.app);
    expect(paperRequestColors.accentBorder).toBe(designTokens.light.accentBorder);
    expect(paperRequestColors.border).toBe(designTokens.light.border);
  });

  it('rejects new raw hex colors outside paper-frozen paths', () => {
    const violations: string[] = [];

    for (const scanRoot of SCAN_ROOTS) {
      for (const filePath of collectSourceFiles(scanRoot)) {
        const matches = readFileSync(filePath, 'utf8').match(HEX_COLOR);
        if (matches?.length) {
          violations.push(
            `${filePath.replace(`${appRoot}/`, '')}: ${[...new Set(matches)].join(', ')}`,
          );
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
