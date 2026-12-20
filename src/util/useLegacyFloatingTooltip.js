import { ref, shallowRef } from "vue";
import { autoUpdate, flip, offset, shift, useFloating } from "@floating-ui/vue";

export function useLegacyFloatingTooltip() {
  const reference = shallowRef(null);
  const floating = shallowRef(null);
  const floatingText = ref(null);
  const { floatingStyles } = useFloating(reference, floating, {
    middleware: [flip(), shift(), offset(10)],
    whileElementsMounted: autoUpdate,
  });

  function tooltipMouseEnter(payload) {
    if (payload[0] !== reference.value) {
      reference.value = payload[0];
      floatingText.value = payload[1];
    }
  }

  function tooltipMouseLeave(anchor) {
    if (anchor === reference.value) {
      reference.value = null;
      floatingText.value = null;
    }
  }

  return {
    floating,
    floatingText,
    floatingStyles,
    tooltipMouseEnter,
    tooltipMouseLeave,
  };
}
