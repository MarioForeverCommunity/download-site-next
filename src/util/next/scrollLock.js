// Page-scroll locking shared by every overlay (details, changelog, settings,
// catalog write-up, the filter panel and the navigation drawer).
//
// While an overlay is open the page behind must not scroll — from the wheel,
// touch, keyboard, or by scroll chaining when the overlay's own content reaches
// its end. The viewport must also not reflow: hiding the scrollbar widens the
// layout box, so its width is reserved as body padding.
//
// Deliberately *not* used: pinning the body with `position: fixed`, and
// `overflow: hidden` on the root. This layout keeps the rail and the topbar
// `position: sticky` against the document scroller; both of those take that
// scroller away, which dropped the two bars out of view by exactly the scroll
// offset whenever an overlay opened. Scrolling is blocked with listeners
// instead, which leave the scroller intact.
//
// The browser's own pull-to-refresh is the one gesture that is let through, but
// it only exists while the *document* scroller sits at its top. See
// resetHiddenScroll() for how a full-window drawer makes that true again.
let lockCount = 0;
let savedScrollY = 0;
let savedPaddingRight = "";
let hiddenScrollTimer = null;

// The scrollable element an event should scroll, if any. Overlays put their
// scroll on an inner container (`.nx-drawer-body`), so matching only the overlay
// shell would always report "not scrollable" and let the chain through.
const SCROLLER_SELECTOR = ".nx-drawer-body, .nx-drawer, .nx-pane, .nx-rail";

function scrollerFor(target) {
  if (!target || !target.closest) return null;
  // `closest` only walks up to the scroll container; an event whose target is a
  // child of that container (a list item, a paragraph) resolves to it correctly.
  return target.closest(SCROLLER_SELECTOR);
}

// True when `scroller` can still move in the direction of `delta` (positive =
// content scrolls down). At an edge, the gesture must be consumed rather than
// passed on to the document.
function canScrollFurther(scroller, delta) {
  if (!scroller) return false;
  const max = scroller.scrollHeight - scroller.clientHeight;
  if (max <= 1) return false;
  if (delta < 0) return scroller.scrollTop > 0;
  return scroller.scrollTop < max - 1;
}

function blockWheel(event) {
  const scroller = scrollerFor(event.target);
  if (canScrollFurther(scroller, event.deltaY)) return;
  event.preventDefault();
}

// True for a downward pull that has nothing left to scroll: the overlay's own
// content is at its top and so is the page. That is exactly the gesture the
// browser turns into a pull-to-refresh, and the page cannot move for it.
//
// Every overlay counts — the detail and documentation drawers, the changelog and
// settings panels, the phone's navigation rail and its full-window filter pane.
// Only full-window drawers may send the page back to its top behind them. The
// rail and filter pane deliberately leave the hidden page where it is, so closing
// them never reveals a jump; a pull on them therefore refreshes only when the
// page was already at its top (the `scrollY` check below).
function isRefreshPull(target) {
  if (lastTouchDelta > 0) return false;
  if ((window.scrollY || window.pageYOffset || 0) > 0) return false;
  return !canScrollFurther(scrollerFor(target), lastTouchDelta);
}

// Does an open drawer hide the page completely? Phones give some drawers the
// whole window (`--nx-drawer-w: min(600px, 100vw)`); a wide window keeps a side
// panel with the page still visible beside it. The navigation rail and filter
// pane are intentionally excluded: their hidden page must stay put so closing
// them cannot expose a scroll jump.
function overlayCoversWindow() {
  const overlays = document.querySelectorAll(".nx-drawer");
  for (const overlay of overlays) {
    const rect = overlay.getBoundingClientRect();
    if (Math.abs(rect.left) > 1 || rect.top > 1) continue;
    if (rect.width >= window.innerWidth - 1 && rect.height >= window.innerHeight - 1) return true;
  }
  return false;
}

// How long the drawer's entrance takes (`nx-slide`: 0.2s). The page is put back
// at its top only after that, so the move is never seen through the fading-in
// panel.
const DRAWER_ENTER_MS = 240;

// Bring the hidden document back to its top.
//
// The browser's pull-to-refresh only fires while the document scroller is at its
// own top, so a record opened from halfway down a page had no refresh gesture at
// all — entry cards in the documentation are always far down, which made this the
// normal case rather than an edge one. When the overlay covers the window the page
// behind cannot be seen, so it can be scrolled back to the top for the rest of the
// session and `removeLock()` returns to the reading position on close.
function resetHiddenScroll() {
  hiddenScrollTimer = null;
  if (!overlayCoversWindow()) return;
  if ((window.scrollY || window.pageYOffset || 0) <= 0) return;
  window.scrollTo(0, 0);
}

function blockTouchMove(event) {
  const scroller = scrollerFor(event.target);
  // Touch deltas come from the gesture, not the event; use the last known
  // direction so an edge swipe is still consumed.
  if (canScrollFurther(scroller, lastTouchDelta)) return;
  if (isRefreshPull(event.target)) return;
  if (event.cancelable) event.preventDefault();
}

// Track the vertical direction of the current touch gesture.
let lastTouchY = null;
let lastTouchDelta = 0;

function onTouchStart(event) {
  const t = event.touches && event.touches[0];
  lastTouchY = t ? t.clientY : null;
  lastTouchDelta = 0;
}

function onTouchMove(event) {
  const t = event.touches && event.touches[0];
  if (t && lastTouchY != null) {
    // Finger moving up scrolls content down, so invert for a scroll delta.
    lastTouchDelta = lastTouchY - t.clientY;
    lastTouchY = t.clientY;
  }
  blockTouchMove(event);
}

// Keys that scroll the document.
const SCROLL_KEYS = new Set(["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "]);

function blockKeys(event) {
  if (!SCROLL_KEYS.has(event.key)) return;
  const target = event.target;
  // Never swallow typing in a field.
  if (target && target.closest && target.closest("input, textarea, select, [contenteditable='true']")) return;
  event.preventDefault();
}

function applyLock() {
  const body = document.body;
  const root = document.documentElement;
  savedScrollY = window.scrollY || window.pageYOffset || 0;
  savedPaddingRight = body.style.paddingRight;

  // `html.nx-locked` hides the scrollbar (see assets/next/base.css). On desktop
  // engines with a classic scrollbar that widens the layout box, so the width
  // lost is reserved as body padding. Measuring after the class is applied
  // keeps this correct whether or not the engine keeps the gutter reserved.
  const widthBefore = root.clientWidth;
  root.classList.add("nx-locked");
  const grown = root.clientWidth - widthBefore;
  if (grown > 0) body.style.paddingRight = `${grown}px`;

  window.addEventListener("wheel", blockWheel, { passive: false });
  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("touchmove", onTouchMove, { passive: false });
  window.addEventListener("keydown", blockKeys, { capture: true });

  // Sleep the hidden page at its top once the drawer has arrived, so the refresh
  // gesture exists from the first pull (see resetHiddenScroll).
  hiddenScrollTimer = setTimeout(resetHiddenScroll, DRAWER_ENTER_MS);
}

function removeLock() {
  const body = document.body;
  const root = document.documentElement;
  root.classList.remove("nx-locked");
  body.style.paddingRight = savedPaddingRight;
  window.removeEventListener("wheel", blockWheel);
  window.removeEventListener("touchstart", onTouchStart);
  window.removeEventListener("touchmove", onTouchMove);
  window.removeEventListener("keydown", blockKeys, { capture: true });
  if (hiddenScrollTimer) {
    clearTimeout(hiddenScrollTimer);
    hiddenScrollTimer = null;
  }
  lastTouchY = null;
  lastTouchDelta = 0;
  // The page may have been sent to its top behind a full-window drawer, so the
  // reading position has to be handed back. This runs while the panel is still
  // covering the window during its exit, which keeps the jump out of sight.
  if (Math.abs((window.scrollY || 0) - savedScrollY) > 1) {
    window.scrollTo(0, savedScrollY);
  }
}

export function lockScroll(locked) {
  if (typeof document === "undefined") return;

  if (locked) {
    if (lockCount === 0) applyLock();
    lockCount++;
    return;
  }

  lockCount = Math.max(0, lockCount - 1);
  if (lockCount === 0) removeLock();
}

// Force-release everything (used on unmount, so a crashed overlay cannot leave
// the page permanently unscrollable).
export function releaseScroll() {
  if (typeof document === "undefined") return;
  if (lockCount === 0 && !document.documentElement.classList.contains("nx-locked")) return;
  lockCount = 0;
  removeLock();
}
