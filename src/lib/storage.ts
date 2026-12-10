import {
  createDefaultSettings,
  CUSTOM_COLOR_SWATCHES,
  PATTERN_OPTIONS,
} from "@/lib/defaults";
import { isValidDateKey, seedFromDateKey } from "@/lib/dateGrid";
import type {
  CustomTrackerConfig,
  CustomTrackerOption,
  DateKey,
  DayEntry,
  JournalExportPayload,
  JournalSettings,
  LockShape,
  PatternId,
  PlacedDecoration,
} from "@/types/journal";

const VALID_PATTERN_IDS = new Set<PatternId>(PATTERN_OPTIONS.map((p) => p.id));

function sanitizeCoverLockPattern(raw: unknown): LockShape[] | undefined {
  if (!Array.isArray(raw) || raw.length !== 3) return undefined;
  const valid = raw.every((s) => s === "star" || s === "heart" || s === "triangle");
  return valid ? ([...raw] as LockShape[]) : undefined;
}

function sanitizeCustomTrackers(rawList: unknown): CustomTrackerConfig[] {
  if (!Array.isArray(rawList)) return [];
  return rawList
    .filter((t): t is CustomTrackerConfig => Boolean(t && typeof t === "object"))
    .slice(0, 3)
    .map((t, tIdx) => {
      const options: CustomTrackerOption[] = Array.isArray(t.options)
        ? t.options
            .filter((o): o is CustomTrackerOption => Boolean(o && typeof o === "object"))
            .slice(0, 6)
            .map((o, oIdx) => ({
              id: typeof o.id === "string" && o.id ? o.id : `opt-${tIdx}-${oIdx}`,
              label: typeof o.label === "string" ? o.label : `Option ${oIdx + 1}`,
              color:
                typeof o.color === "string" && o.color
                  ? o.color
                  : CUSTOM_COLOR_SWATCHES[oIdx % CUSTOM_COLOR_SWATCHES.length],
              pattern:
                o.pattern && VALID_PATTERN_IDS.has(o.pattern)
                  ? o.pattern
                  : PATTERN_OPTIONS[oIdx % PATTERN_OPTIONS.length].id,
            }))
        : [];

      return {
        id:
          t.id === "custom-1" || t.id === "custom-2" || t.id === "custom-3"
            ? t.id
            : (`custom-${tIdx + 1}` as CustomTrackerConfig["id"]),
        name: typeof t.name === "string" && t.name.trim() ? t.name : `Category ${tIdx + 1}`,
        enabled: Boolean(t.enabled),
        options,
      };
    });
}

const DB_NAME = "yearpatch-journal";
const DB_VERSION = 1;
const STORE_KV = "journal_kv";
const STATE_KEY = "workspace_v1";

export interface PersistedJournalState {
  settings: JournalSettings;
  entries: Record<DateKey, DayEntry>;
  decorations: PlacedDecoration[];
  initialized: boolean;
}

function hasIndexedDB(): boolean {
  return typeof indexedDB !== "undefined";
}

function openJournalDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Failed to open IndexedDB"));
  });
}

export async function loadJournalFromIndexedDB(): Promise<PersistedJournalState> {
  if (!hasIndexedDB()) {
    return {
      settings: createDefaultSettings(),
      entries: {},
      decorations: [],
      initialized: true,
    };
  }

  const db = await openJournalDB();
  try {
    const saved = await new Promise<PersistedJournalState | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, "readonly");
      const store = tx.objectStore(STORE_KV);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => resolve(req.result as PersistedJournalState | undefined);
      req.onerror = () => reject(req.error ?? new Error("Failed to read IndexedDB"));
    });

    if (saved && saved.initialized) {
      const legacyDefaultNames = new Set(["Drinks", "Creative", "Social"]);
      const cleanedTrackers = sanitizeCustomTrackers(saved.settings.customTrackers).filter(
        (t) => {
          const isUnusedLegacyDefault =
            !t.enabled &&
            legacyDefaultNames.has(t.name) &&
            !Object.values(saved.entries ?? {}).some(
              (e) => Boolean(e.custom?.[t.id]) || Boolean(e.customStrokes?.[t.id]?.length)
            );
          return !isUnusedLegacyDefault;
        }
      );
      return {
        ...saved,
        settings: {
          ...saved.settings,
          hasDoodledCover: Boolean(
            saved.settings.hasDoodledCover || saved.settings.coverDoodle?.length
          ),
          coverLockPattern: sanitizeCoverLockPattern(saved.settings.coverLockPattern),
          customTrackers: cleanedTrackers,
        },
      };
    }

    const starter: PersistedJournalState = {
      settings: createDefaultSettings(),
      entries: {},
      decorations: [],
      initialized: true,
    };
    await saveJournalToIndexedDB(starter);
    return starter;
  } finally {
    db.close();
  }
}

export async function requestPersistentStorage(): Promise<void> {
  if (typeof navigator === "undefined" || !navigator.storage?.persist) return;
  try {
    await navigator.storage.persist();
  } catch {
    // Best-effort only; IndexedDB still stores normally without prompt
  }
}

export async function saveJournalToIndexedDB(state: PersistedJournalState): Promise<void> {
  if (!hasIndexedDB()) return;
  const db = await openJournalDB();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, "readwrite");
      const store = tx.objectStore(STORE_KV);
      const req = store.put(state, STATE_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error("Failed to write IndexedDB"));
    });
  } finally {
    db.close();
  }
}

export async function formatJournalIndexedDB(): Promise<void> {
  if (!hasIndexedDB()) return;
  await new Promise<void>((resolve) => {
    const req = indexedDB.deleteDatabase(DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
}

export function buildExportPayload(state: {
  settings: JournalSettings;
  entries: Record<DateKey, DayEntry>;
  decorations: PlacedDecoration[];
}): JournalExportPayload {
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    settings: state.settings,
    entries: state.entries,
    decorations: state.decorations,
  };
}

export function serializeJournalExport(state: {
  settings: JournalSettings;
  entries: Record<DateKey, DayEntry>;
  decorations: PlacedDecoration[];
}): string {
  return JSON.stringify(buildExportPayload(state), null, 2);
}

export interface ImportValidationResult {
  ok: true;
  payload: JournalExportPayload;
  warnings: string[];
}

export interface ImportValidationError {
  ok: false;
  error: string;
}

export function parseAndValidateJournalImport(
  rawJson: string
): ImportValidationResult | ImportValidationError {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: "File is not valid JSON." };
  }

  if (!parsed || typeof parsed !== "object") {
    return { ok: false, error: "Backup root must be a JSON object." };
  }

  const record = parsed as Record<string, unknown>;
  if (record.schemaVersion !== 1) {
    return {
      ok: false,
      error: `Unsupported backup schemaVersion (${String(record.schemaVersion)}). Expected 1.`,
    };
  }

  if (!record.settings || typeof record.settings !== "object") {
    return { ok: false, error: "Backup is missing settings." };
  }

  const rawSettings = record.settings as Record<string, unknown>;
  const defaults = createDefaultSettings();
  const moods = Array.isArray(rawSettings.moods) && rawSettings.moods.length >= 2
    ? (rawSettings.moods as JournalSettings["moods"]).slice(0, 8)
    : defaults.moods;

  const settings: JournalSettings = {
    title: typeof rawSettings.title === "string" && rawSettings.title.trim()
      ? rawSettings.title.trim()
      : defaults.title,
    ownerName: typeof rawSettings.ownerName === "string" && rawSettings.ownerName.trim()
      ? rawSettings.ownerName.trim()
      : defaults.ownerName,
    activeYear:
      typeof rawSettings.activeYear === "number" &&
      rawSettings.activeYear >= 1970 &&
      rawSettings.activeYear <= 2100
        ? rawSettings.activeYear
        : defaults.activeYear,
    coverTheme:
      rawSettings.coverTheme === "kraft" ||
      rawSettings.coverTheme === "sage" ||
      rawSettings.coverTheme === "rose" ||
      rawSettings.coverTheme === "navy" ||
      rawSettings.coverTheme === "plum" ||
      rawSettings.coverTheme === "espresso"
        ? rawSettings.coverTheme
        : "kraft",
    coverDoodle: Array.isArray(rawSettings.coverDoodle)
      ? (rawSettings.coverDoodle as JournalSettings["coverDoodle"])
      : undefined,
    hasDoodledCover: Boolean(
      rawSettings.hasDoodledCover ||
        (Array.isArray(rawSettings.coverDoodle) && rawSettings.coverDoodle.length > 0)
    ),
    coverLockPattern: sanitizeCoverLockPattern(rawSettings.coverLockPattern),
    themeMode: rawSettings.themeMode === "dark" ? "dark" : "light",
    patternAccessibilityMode: Boolean(rawSettings.patternAccessibilityMode),
    moods,
    optionalPages:
      rawSettings.optionalPages && typeof rawSettings.optionalPages === "object"
        ? {
            energy: Boolean((rawSettings.optionalPages as Record<string, unknown>).energy ?? true),
            focus: Boolean((rawSettings.optionalPages as Record<string, unknown>).focus ?? true),
            media: Boolean((rawSettings.optionalPages as Record<string, unknown>).media ?? true),
            highlights: Boolean(
              (rawSettings.optionalPages as Record<string, unknown>).highlights ?? true
            ),
          }
        : defaults.optionalPages,
    customTrackers: Array.isArray(rawSettings.customTrackers)
      ? sanitizeCustomTrackers(rawSettings.customTrackers)
      : defaults.customTrackers,
  };

  if (!record.entries || typeof record.entries !== "object" || Array.isArray(record.entries)) {
    return { ok: false, error: "Backup is missing valid entries map." };
  }

  const cleanEntries: Record<DateKey, DayEntry> = {};
  const warnings: string[] = [];

  for (const [key, val] of Object.entries(record.entries as Record<string, unknown>)) {
    if (!isValidDateKey(key)) {
      warnings.push(`Skipped invalid date key "${key}".`);
      continue;
    }
    if (!val || typeof val !== "object") {
      warnings.push(`Skipped malformed entry for ${key}.`);
      continue;
    }
    const raw = val as Record<string, unknown>;
    const rawStrokes = Array.isArray(raw.strokes)
      ? (raw.strokes as unknown[])
          .filter(
            (st): st is { moodId: string; points: [number, number][] } =>
              Boolean(st) &&
              typeof st === "object" &&
              typeof (st as { moodId?: unknown }).moodId === "string" &&
              Array.isArray((st as { points?: unknown }).points)
          )
          .map((st) => ({
            moodId: st.moodId,
            points: st.points
              .filter(
                (p): p is [number, number] =>
                  Array.isArray(p) &&
                  p.length === 2 &&
                  typeof p[0] === "number" &&
                  typeof p[1] === "number"
              )
              .slice(0, 120),
          }))
          .filter((st) => st.points.length > 0)
      : undefined;

    cleanEntries[key] = {
      date: key,
      moodId: typeof raw.moodId === "string" ? raw.moodId : undefined,
      strokes: rawStrokes && rawStrokes.length > 0 ? rawStrokes : undefined,
      weather: typeof raw.weather === "string" ? (raw.weather as DayEntry["weather"]) : undefined,
      energy:
        typeof raw.energy === "number" && raw.energy >= 1 && raw.energy <= 5
          ? (raw.energy as DayEntry["energy"])
          : undefined,
      focus:
        raw.focus === "done" || raw.focus === "partly" || raw.focus === "rest"
          ? raw.focus
          : undefined,
      focusHours: typeof raw.focusHours === "number" ? raw.focusHours : undefined,
      media:
        raw.media && typeof raw.media === "object"
          ? {
              type: (raw.media as DayEntry["media"])!.type,
              title:
                typeof (raw.media as Record<string, unknown>).title === "string"
                  ? ((raw.media as Record<string, unknown>).title as string)
                  : "",
              rating: (raw.media as DayEntry["media"])?.rating,
              imageUrl:
                typeof (raw.media as Record<string, unknown>).imageUrl === "string" &&
                ((raw.media as Record<string, unknown>).imageUrl as string).startsWith("https://")
                  ? ((raw.media as Record<string, unknown>).imageUrl as string)
                  : undefined,
            }
          : undefined,
      highlightWord: typeof raw.highlightWord === "string" ? raw.highlightWord : undefined,
      highlightNote: typeof raw.highlightNote === "string" ? raw.highlightNote : undefined,
      noteStickerId: typeof raw.noteStickerId === "string" ? raw.noteStickerId : undefined,
      custom:
        raw.custom && typeof raw.custom === "object"
          ? (raw.custom as Record<string, string>)
          : undefined,
      customStrokes:
        raw.customStrokes && typeof raw.customStrokes === "object"
          ? (raw.customStrokes as DayEntry["customStrokes"])
          : undefined,
      scribbleSeed:
        typeof raw.scribbleSeed === "number" ? raw.scribbleSeed : seedFromDateKey(key),
      updatedAt:
        typeof raw.updatedAt === "string" ? raw.updatedAt : new Date().toISOString(),
    };
  }

  const decorations: PlacedDecoration[] = Array.isArray(record.decorations)
    ? (record.decorations as PlacedDecoration[]).filter(
        (d) =>
          d &&
          typeof d.id === "string" &&
          typeof d.pageKey === "string" &&
          (d.kind === "sticker" || d.kind === "washi") &&
          typeof d.assetId === "string"
      )
    : [];

  return {
    ok: true,
    payload: {
      schemaVersion: 1,
      exportedAt:
        typeof record.exportedAt === "string"
          ? record.exportedAt
          : new Date().toISOString(),
      settings,
      entries: cleanEntries,
      decorations,
    },
    warnings,
  };
}
