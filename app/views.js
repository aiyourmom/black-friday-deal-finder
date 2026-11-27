// HTML for each page, built from the deal data. Every value is escaped
// before it goes into the page, so a deal's own text can never break the
// layout. Prices are formatted as US dollars; discounts are computed from
// the two prices, never typed by hand, so the numbers always add up.

import { VERDICTS, percentOff, dollarsSaved, dealScore, sortDeals, categoriesOf, storesOf, totalSaved } from "./verdict.js";

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) => `$${n.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
const checkedWhen = (iso) =>
  new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" }) + " UTC";

function badge(deal) {
  const v = VERDICTS[deal.verdict];
  return `<span class="badge badge-${deal.verdict}" title="${escape(v.note)}">${v.label} · ${percentOff(deal)}% off</span>`;
}

export function card(deal) {
  return `<article class="card">
  <div class="card-top"><span class="store">${escape(deal.store)}</span>${badge(deal)}</div>
  <h3><a href="#/deal/${encodeURIComponent(deal.id)}">${escape(deal.title)}</a></h3>
  <p class="cat">${escape(deal.category)}</p>
  <p class="price"><strong>${usd(deal.price)}</strong> <s>${usd(deal.was)}</s> <span class="save">save ${usd(dollarsSaved(deal))}</span></p>
  <p class="blurb">${escape(deal.blurb)}</p>
  <p class="meta">Checked ${checkedWhen(deal.checked)} · ${escape(deal.source)}</p>
  <p class="actions"><a class="deal-link" href="${escape(deal.url)}" target="_blank" rel="noopener">See it at ${escape(deal.store)} ↗</a>
  <a class="details" href="#/deal/${encodeURIComponent(deal.id)}">Why this verdict →</a></p>
</article>`;
}

function filterBar(state, list) {
  const cats = categoriesOf(list);
  const stores = storesOf(list);
  const catButtons = [{ name: "All", count: list.length }, ...cats]
    .map(
      (c) =>
        `<button type="button" class="chip${state.category === c.name ? " active" : ""}" data-category="${escape(c.name)}">${escape(c.name)} (${c.count})</button>`,
    )
    .join(" ");
  const storeOptions = [`<option value="All">All stores</option>`]
    .concat(stores.map((s) => `<option value="${escape(s.name)}"${state.store === s.name ? " selected" : ""}>${escape(s.name)} (${s.count})</option>`))
    .join("");
  const discountOptions = [
    ["0", "Any discount"],
    ["20", "20% off or more"],
    ["30", "30% off or more"],
    ["40", "40% off or more"],
    ["50", "50% off or more"],
  ]
    .map(([v, label]) => `<option value="${v}"${state.minOff === Number(v) ? " selected" : ""}>${label}</option>`)
    .join("");
  const sortOptions = [
    ["best", "Best deals first"],
    ["biggest-off", "Biggest % off"],
    ["most-saved", "Most dollars saved"],
    ["lowest-price", "Lowest price"],
    ["name", "Name A–Z"],
  ]
    .map(([v, label]) => `<option value="${v}"${state.sort === v ? " selected" : ""}>${label}</option>`)
    .join("");
  return `<section class="filters" aria-label="Search and filters">
  <label class="search">Search deals <input id="q" type="search" placeholder="Try “TV”, “AirPods”, “Dyson”…" value="${escape(state.q)}"></label>
  <div class="chips" role="group" aria-label="Category">${catButtons}</div>
  <div class="selects">
    <label>Store <select id="store">${storeOptions}</select></label>
    <label>Discount <select id="minoff">${discountOptions}</select></label>
    <label>Sort <select id="sort">${sortOptions}</select></label>
  </div>
</section>`;
}

export function applyFilters(list, state) {
  const q = state.q.trim().toLowerCase();
  return list.filter((d) => {
    if (state.category !== "All" && d.category !== state.category) return false;
    if (state.store !== "All" && d.store !== state.store) return false;
    if (percentOff(d) < state.minOff) return false;
    if (q !== "" && `${d.title} ${d.store} ${d.category} ${d.verdict}`.toLowerCase().indexOf(q) === -1) return false;
    return true;
  });
}

export function listPage(list, state) {
  const shown = sortDeals(applyFilters(list, state), state.sort);
  const top = sortDeals(list, "best").slice(0, 5);
  const saved = totalSaved(list);
  const topHtml = top.map((d) => `<li><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a> — <strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> ${badge(d)}</li>`).join("");
  const cards = shown.length === 0 ? `<p class="empty">No deal matches those filters. <a href="#/">Clear the filters</a>.</p>` : shown.map(card).join("");
  return `<section class="hero">
  <h1>Black Friday deals, checked today</h1>
  <p class="lede">${list.length} real deals at ${storesOf(list).length} stores — every price read at the store or in a deals roundup that names it, on 27 Nov 2026. <strong>$${Math.round(saved).toLocaleString("en-US")} of savings</strong> if you bought one of each.</p>
  <p class="method">How we check: each deal lists its store, its sale and usual price, when the price was checked and where it was read — plus an honest verdict on whether it is really a deal. Prices move; always check the store page before you buy.</p>
</section>
<section class="top-picks">
  <h2>Top 5 — the real lows</h2>
  <ol>${topHtml}</ol>
</section>
${filterBar(state, list)}
<p class="count" aria-live="polite">Showing <strong>${shown.length}</strong> of ${list.length} deals</p>
<div class="grid">${cards}</div>`;
}

export function dealPage(deal, list) {
  const v = VERDICTS[deal.verdict];
  const same = list
    .filter((d) => d.category === deal.category && d.id !== deal.id)
    .sort((a, b) => dealScore(b) - dealScore(a))
    .slice(0, 3);
  const sameHtml =
    same.length === 0
      ? ""
      : `<section class="also"><h2>More in ${escape(deal.category)}</h2><div class="grid">${same.map(card).join("")}</div></section>`;
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <div class="card-top"><span class="store">${escape(deal.store)}</span>${badge(deal)}</div>
  <h1>${escape(deal.title)}</h1>
  <p class="price big"><strong>${usd(deal.price)}</strong> <s>${usd(deal.was)}</s> <span class="save">save ${usd(dollarsSaved(deal))} (${percentOff(deal)}% off)</span></p>
  <p class="blurb">${escape(deal.blurb)}</p>
  <section class="verdict-box">
    <h2>Is it really a deal? ${v.label}</h2>
    <p>${escape(v.note)}. ${escape(deal.evidence)}</p>
  </section>
  <dl class="facts">
    <dt>Store</dt><dd>${escape(deal.store)}</dd>
    <dt>Category</dt><dd>${escape(deal.category)}</dd>
    <dt>Sale price</dt><dd>${usd(deal.price)}</dd>
    <dt>Usual price</dt><dd>${usd(deal.was)}</dd>
    <dt>Discount</dt><dd>${percentOff(deal)}% off — ${usd(dollarsSaved(deal))} saved</dd>
    <dt>Price checked</dt><dd>${checkedWhen(deal.checked)}</dd>
    <dt>Read in</dt><dd>${escape(deal.source)}</dd>
  </dl>
  <p class="actions"><a class="deal-link big" href="${escape(deal.url)}" target="_blank" rel="noopener">See it at ${escape(deal.store)} ↗</a></p>
  <p class="fineprint">The link opens the store's search for this product, so you can check the live price and stock before you buy. Prices were read on 27 Nov 2026 and can move.</p>
</article>
${sameHtml}`;
}

export function missingPage() {
  return `<h1>Not found</h1><p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
