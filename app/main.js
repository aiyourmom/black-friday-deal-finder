// DealSieve: the app shell. Hash routes only, no network, no framework.
//
//   #/            the board: top picks, search, filters, sorted deals
//   #/deal/<id>   one deal, with its verdict and evidence
//
// The board re-renders on every keystroke and filter change, so search and
// filters visibly work. window.__shotReady is false while a page renders
// and true once it is on screen, so a screenshot script knows when to
// capture. The state lives in the URL hash's query part where it can, so a
// filtered view is a link you can share.

import { deals, CHECKED_AT } from "./deals.js";
import { listPage, dealPage, missingPage, applyFilters } from "./views.js";

const app = document.getElementById("app");

function defaultState() {
  return { q: "", category: "All", store: "All", minOff: 0, sort: "best" };
}

function readState() {
  const state = defaultState();
  const hash = location.hash.replace(/^#\//, "");
  const query = hash.split("?")[1] ?? "";
  for (const pair of query.split("&")) {
    const [key, value] = pair.split("=");
    if (!key || value === undefined) continue;
    const decoded = decodeURIComponent(value);
    if (key === "q") state.q = decoded;
    if (key === "cat") state.category = decoded;
    if (key === "store") state.store = decoded;
    if (key === "off") state.minOff = Number(decoded) || 0;
    if (key === "sort") state.sort = decoded;
  }
  return state;
}

function writeState(state) {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.category !== "All") params.set("cat", state.category);
  if (state.store !== "All") params.set("store", state.store);
  if (state.minOff) params.set("off", String(state.minOff));
  if (state.sort !== "best") params.set("sort", state.sort);
  const suffix = params.toString();
  history.replaceState(null, "", "#/" + (suffix ? "?" + suffix : ""));
}

function wireFilters(state) {
  const search = document.getElementById("q");
  if (search) {
    // No auto-focus here: focusing on every render pops the keyboard on a
    // phone on first load and puts a focus ring in screenshots. Focus is
    // restored by renderList only when the search had it (typing) or when
    // the caller asked for it (chip/select change).
    search.addEventListener("input", () => {
      state.q = search.value;
      writeState(state);
      renderList(state, false);
    });
  }
  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      state.category = chip.dataset.category;
      writeState(state);
      renderList(state, true);
    });
  });
  for (const [id, key] of [
    ["store", "store"],
    ["minoff", "minOff"],
    ["sort", "sort"],
  ]) {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener("change", () => {
        state[key] = key === "minOff" ? Number(el.value) : el.value;
        writeState(state);
        renderList(state, true);
      });
    }
  }
}

function renderList(state, refocus) {
  window.__shotReady = false;
  document.title = "DealSieve — Black Friday deals, checked today";
  // Re-rendering replaces the search input, so remember whether it held
  // focus: typing must keep it, but a fresh load must not steal it.
  const hadFocus = document.activeElement && document.activeElement.id === "q";
  app.innerHTML = listPage(deals, state);
  wireFilters(state);
  if (refocus || hadFocus) {
    const search = document.getElementById("q");
    if (search) {
      search.focus();
      search.setSelectionRange(search.value.length, search.value.length);
    }
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

function render() {
  window.__shotReady = false;
  const match = location.hash.match(/^#\/deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : "Not found"} | DealSieve`;
    app.innerHTML = found ? dealPage(found, deals) : missingPage();
    window.scrollTo(0, 0);
    window.__shotReady = true;
    return;
  }
  renderList(readState(), false);
}

window.addEventListener("hashchange", render);
render();

// A tiny self-check for the footer: how many deals the board holds and when
// they were last checked. It runs once at load and never touches the page
// the screenshots show.
window.__dealCount = deals.length;
window.__checkedAt = CHECKED_AT;
window.__applyFilters = (state) => applyFilters(deals, state).length;
