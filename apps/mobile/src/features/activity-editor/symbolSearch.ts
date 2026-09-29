import type { SymbolGroup } from './symbols';

/** Symbol names read as words once the dots go: "figure.run" matches "run". */
function words(symbol: string): string {
  return symbol.replace(/\./g, ' ');
}

/** Groups narrowed to the symbols matching every word typed; a group name match keeps it whole. */
export function filterSymbolGroups(groups: readonly SymbolGroup[], query: string): SymbolGroup[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [...groups];

  return groups.flatMap((group) => {
    if (terms.every((term) => group.title.toLowerCase().includes(term))) return [group];
    const symbols = group.symbols.filter((symbol) =>
      terms.every((term) => words(symbol).includes(term)),
    );
    return symbols.length > 0 ? [{ ...group, symbols }] : [];
  });
}
