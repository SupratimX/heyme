import { DEFAULT_CONFIG } from '../data/defaultConfig';

const STORAGE_KEY = 'heyme_config_v1';

export function loadConfig() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CONFIG };
    const parsed = JSON.parse(raw);
    const migratedTimestamp =
      !parsed.lastMetTimestamp || parsed.lastMetTimestamp === '2026-02-11T18:30:00+05:30'
        ? DEFAULT_CONFIG.lastMetTimestamp
        : parsed.lastMetTimestamp;
    return {
      ...DEFAULT_CONFIG,
      ...parsed,
      lastMetTimestamp: migratedTimestamp,
      geminiApiKey:
        parsed.geminiApiKey && parsed.geminiApiKey.trim()
          ? parsed.geminiApiKey.trim()
          : DEFAULT_CONFIG.geminiApiKey,
      moodCards:
        Array.isArray(parsed.moodCards) && parsed.moodCards.length > 0
          ? parsed.moodCards
          : DEFAULT_CONFIG.moodCards
    };
  } catch {
    return { ...DEFAULT_CONFIG };
  }
}

export function saveConfig(nextConfig) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextConfig));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) return '00:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
