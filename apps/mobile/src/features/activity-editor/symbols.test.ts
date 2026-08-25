import { ACTIVITY_PRESETS } from '@scheduler/core';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { ALL_SYMBOLS, DEFAULT_SYMBOL } from './symbols';

/**
 * The catalogue in `symbols.ts` is typed, so a bad name there fails the build.
 * These presets live in `@scheduler/core`, which stays platform-agnostic and
 * cannot import an iOS-only type — so they are checked here instead.
 */
function validSymbolNames(): Set<string> {
  const require = createRequire(import.meta.url);
  const declaration = require.resolve('sf-symbols-typescript/dist/index.d.ts');
  const source = readFileSync(declaration, 'utf8');
  return new Set([...source.matchAll(/'([a-z0-9][a-zA-Z0-9._]*)'/g)].map((match) => match[1]!));
}

describe('SF Symbol names', () => {
  const valid = validSymbolNames();

  it('reads a plausible catalogue', () => {
    expect(valid.size).toBeGreaterThan(5000);
  });

  it('accepts every activity preset', () => {
    const unknown = ACTIVITY_PRESETS.map((preset) => preset.symbol).filter(
      (symbol) => !valid.has(symbol),
    );
    expect(unknown).toEqual([]);
  });

  it('accepts the picker catalogue and its default', () => {
    expect(ALL_SYMBOLS.filter((symbol) => !valid.has(symbol))).toEqual([]);
    expect(valid.has(DEFAULT_SYMBOL)).toBe(true);
  });

  it('lists no duplicates in the picker', () => {
    expect(new Set(ALL_SYMBOLS).size).toBe(ALL_SYMBOLS.length);
  });
});
