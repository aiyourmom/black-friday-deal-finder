// The "is it really a deal" signal. Every deal carries a verdict with the
// evidence behind it, so a shopper can tell a true low from a routine sale.
//
//   new-low  — a source calls it a record or all-time low price.
//   strong   — a deep cut (about 40% or more off list, or a headline saving).
//   good     — a solid cut on a current model, worth buying if you need it.
//   routine  — a real but modest saving; buy only if you need it now.
//
// A deal's score ranks it for "best first": the verdict's weight, then the
// percentage off, then the dollars saved. Sorting never hides a deal — it
// only orders the board.

export const VERDICTS = {
  "new-low": { rank: 4, label: "NEW LOW", note: "Lowest price ever recorded" },
  strong: { rank: 3, label: "STRONG DEAL", note: "A deep cut off list price" },
  good: { rank: 2, label: "GOOD DEAL", note: "A solid cut on a current model" },
  routine: { rank: 1, label: "ROUTINE SALE", note: "A real but modest saving" },
};

export function percentOff(deal) {
  return Math.round((1 - deal.price / deal.was) * 100);
}

export function dollarsSaved(deal) {
  return Math.round((deal.was - deal.price) * 100) / 100;
}

export function dealScore(deal) {
  // Verdict first, then percentage, then dollars — so a 67% cut on a $50
  // item does not outrank a new low on a $250 one.
  return VERDICTS[deal.verdict].rank * 10000 + percentOff(deal) * 10 + Math.min(9, Math.floor(dollarsSaved(deal) / 100));
}

export function sortDeals(list, mode) {
  const copy = [...list];
  switch (mode) {
    case "biggest-off":
      return copy.sort((a, b) => percentOff(b) - percentOff(a) || dealScore(b) - dealScore(a));
    case "most-saved":
      return copy.sort((a, b) => dollarsSaved(b) - dollarsSaved(a));
    case "lowest-price":
      return copy.sort((a, b) => a.price - b.price);
    case "name":
      return copy.sort((a, b) => a.title.localeCompare(b.title));
    case "best":
    default:
      return copy.sort((a, b) => dealScore(b) - dealScore(a));
  }
}

export function categoriesOf(list) {
  const seen = new Map();
  for (const d of list) seen.set(d.category, (seen.get(d.category) ?? 0) + 1);
  return [...seen.entries()].map(([name, count]) => ({ name, count }));
}

export function storesOf(list) {
  const seen = new Map();
  for (const d of list) seen.set(d.store, (seen.get(d.store) ?? 0) + 1);
  return [...seen.entries()].map(([name, count]) => ({ name, count }));
}

export function totalSaved(list) {
  return list.reduce((sum, d) => sum + (d.was - d.price), 0);
}
