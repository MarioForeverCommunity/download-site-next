import { tFor } from "../i18n/index.js";

const ENGINE_NAMES = new Map([
  ["better-engine", "Better Engine"],
  ["cauldron-engine", "Cauldron Engine"],
  ["cloud-engine", "Cloud Engine"],
  ["decasamsara-editor", "Decasamsara Editor"],
  ["dunami-mario-forever-engine", "Dunami Mario Forever Engine"],
  ["factory-engine", "Factory Engine"],
  ["feather-engine", "Feather Engine"],
  ["flash", "Flash"],
  ["geography-engine", "Geography Engine"],
  ["klawiatura-engine", "Klawiatura Engine"],
  ["lake-thorn-engine", "Lake Thorn Engine"],
  ["mario-forever-berry-editor", "Mario Forever Berry Editor"],
  ["mario-forever-engine-reworked", "Mario Forever Engine Reworked"],
  ["mario-forever-mole-editor", "Mario Forever Mole Editor"],
  ["mario-stg-engine", "Mario STG Engine"],
  ["neverland-engine", "Neverland Engine"],
  ["rainbow-engine", "Rainbow Engine"],
  ["rainbow-engine-mod", "Rainbow Engine Mod"],
  ["rainbow-engine-pro", "Rainbow Engine Pro"],
  ["storm-engine", "Mario Forever Storm Engine"],
  ["super-mario-vandal-editor", "Super Mario Vandal Editor"],
  ["thunder-engine", "Thunder Engine"],
  ["ultra-edition", "Super Mario Ultra Edition"],
  ["ultra-engine", "Super Mario Ultra Engine"],
  ["vanilla-engine", "Vanilla Engine"],
  ["world-10-engine", "World 10 Engine"],
]);

export function mfEngineLabel(engine, locale) {
  if (engine === "other") return tFor(locale, "software.other");
  if (engine === "mfeditor-based") return tFor(locale, "mfEditorBased");
  return ENGINE_NAMES.get(engine) || engine;
}

export function formatMfEngines(engine, locale) {
  return [engine].flat().map((value) => mfEngineLabel(value, locale)).join(" / ");
}
