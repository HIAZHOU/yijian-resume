/**
 * Persistence module (placeholder — full implementation in V1.0).
 * Handles localStorage draft save/load and embedded state.
 */

/**
 * Initialize persistence layer.
 */
function initPersistence() {
  // Will be implemented in V1.0
}

/**
 * Load state on startup: embedded state first, then check localStorage.
 * @returns {object|null}
 */
function loadInitialState() {
  // Try embedded state (from saved HTML)
  const embedded = loadEmbeddedState();
  if (embedded) {
    return normalizeState(embedded);
  }

  // Otherwise return default state
  return createDefaultState();
}

/**
 * Normalize a state loaded from old drafts or old exported HTML:
 * fill in fields that did not exist in earlier versions.
 * @param {object} state
 * @returns {object}
 */
function normalizeState(state) {
  const defaults = createDefaultState();
  if (!state) return defaults;
  if (!state.profile || typeof state.profile !== "object") state.profile = {};
  ["nativePlace", "politicalStatus", "age", "availability"].forEach((field) => {
    if (typeof state.profile[field] !== "string") state.profile[field] = "";
  });
  if (!state.logo || typeof state.logo !== "object") state.logo = defaults.logo;
  ["scale", "frameScale", "frameOffsetX", "frameOffsetY", "offsetX", "offsetY"].forEach((key) => {
    if (typeof state.logo[key] !== "number") state.logo[key] = defaults.logo[key];
  });
  return state;
}
