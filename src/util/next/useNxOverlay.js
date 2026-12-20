import { onBeforeUnmount, onMounted, watch } from "vue";
import { pushBackGuard } from "../backGuard.js";
import { lockScroll, releaseScroll } from "./scrollLock.js";

/**
 * Shared lifecycle for redesigned overlays: scroll lock, Android back guard and
 * Escape-to-close. Visual structure, gestures and focus remain component-owned.
 */
export function useNxOverlay(options) {
  const {
    open,
    onClose,
    onOpen,
    onClosed,
    lock = true,
    closeOnEscape = true,
    escape = onClose,
  } = options;

  let active = false;
  let locked = false;
  let releaseBack = null;

  function disarmBackGuard() {
    if (!releaseBack) return;
    releaseBack();
    releaseBack = null;
  }

  function armBackGuard() {
    if (!active) return;
    disarmBackGuard();
    releaseBack = pushBackGuard(options.onBack || onClose);
  }

  function onKeydown(event) {
    if (event.key === "Escape" && active) escape(event);
  }

  watch(open, (nextOpen) => {
    if (nextOpen && !active) {
      active = true;
      if (lock) {
        lockScroll(true);
        locked = true;
      }
      onOpen?.();
      armBackGuard();
      return;
    }

    if (!nextOpen && active) {
      active = false;
      disarmBackGuard();
      if (locked) {
        lockScroll(false);
        locked = false;
      }
      onClosed?.();
    }
  }, { immediate: true });

  if (closeOnEscape) onMounted(() => document.addEventListener("keydown", onKeydown));

  onBeforeUnmount(() => {
    if (closeOnEscape) document.removeEventListener("keydown", onKeydown);
    disarmBackGuard();
    if (locked) {
      releaseScroll();
      locked = false;
    }
    active = false;
  });

  return {
    armBackGuard,
    disarmBackGuard,
    isOpen: () => active,
  };
}
