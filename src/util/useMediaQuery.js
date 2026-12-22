import { onBeforeUnmount, onMounted, ref } from "vue";

export function useMediaQuery(query) {
  const matches = ref(false);
  let media = null;
  const sync = () => {
    matches.value = media ? media.matches : false;
  };

  if (typeof window !== "undefined" && window.matchMedia) {
    media = window.matchMedia(query);
    matches.value = media.matches;
  }

  onMounted(() => {
    if (!media) return;
    sync();
    media.addEventListener("change", sync);
  });

  onBeforeUnmount(() => {
    if (media) media.removeEventListener("change", sync);
  });

  return matches;
}
