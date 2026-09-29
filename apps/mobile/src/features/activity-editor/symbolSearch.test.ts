import { describe, expect, it } from 'vitest';
import { filterSymbolGroups } from './symbolSearch';
import type { SymbolGroup } from './symbols';

const groups: SymbolGroup[] = [
  { title: 'Sport', symbols: ['figure.run', 'bicycle', 'dumbbell.fill'] },
  { title: 'Food', symbols: ['fork.knife', 'cup.and.saucer.fill'] },
];

describe('filterSymbolGroups', () => {
  it('keeps everything for an empty query', () => {
    expect(filterSymbolGroups(groups, '  ')).toEqual(groups);
  });

  it('matches words inside symbol names and drops empty groups', () => {
    expect(filterSymbolGroups(groups, 'Run')).toEqual([{ title: 'Sport', symbols: ['figure.run'] }]);
  });

  it('needs every word to match', () => {
    expect(filterSymbolGroups(groups, 'cup fill')).toEqual([
      { title: 'Food', symbols: ['cup.and.saucer.fill'] },
    ]);
  });

  it('keeps a whole group when its name matches', () => {
    expect(filterSymbolGroups(groups, 'food')).toEqual([groups[1]]);
  });
});
