const KEY = 'logitrack.prefs';
const DEFAULTS = { pageSize: 10 };

export function getPreferences() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return { ...DEFAULTS };
  }
}

export function savePreferences(patch) {
  const next = { ...getPreferences(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable: preference only lasts for this session */
  }
  return next;
}
