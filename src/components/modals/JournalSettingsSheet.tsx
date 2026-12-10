"use client";

import React, { useRef, useState } from "react";
import { Download, Eye, Lock, Moon, Plus, RotateCcw, Sun, Trash2, Upload, X } from "lucide-react";
import { ColorWheelPicker } from "@/components/craft/ColorWheelPicker";
import { PatternSwatch } from "@/components/craft/PatternOverlay";
import { ShapeLockModal } from "@/components/craft/ShapeLockModal";
import { CUSTOM_COLOR_SWATCHES, PATTERN_OPTIONS } from "@/lib/defaults";
import { useJournalStore } from "@/store/useJournalStore";
import type { OptionalPagesEnabled, PatternId } from "@/types/journal";

const EXTRA_MOOD_PRESETS: { color: string; label: string; pattern: PatternId }[] = [
  { color: "#F6C86E", label: "Excited", pattern: "dots" },
  { color: "#7CC6C4", label: "Chill", pattern: "diagonal" },
  { color: "#D98CB3", label: "Creative", pattern: "crosshatch" },
];

export function JournalSettingsSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const settings = useJournalStore((s) => s.settings);
  const updateSettings = useJournalStore((s) => s.updateSettings);
  const setCoverLockPattern = useJournalStore((s) => s.setCoverLockPattern);
  const updateMood = useJournalStore((s) => s.updateMood);
  const addMood = useJournalStore((s) => s.addMood);
  const removeMood = useJournalStore((s) => s.removeMood);
  const toggleOptionalPage = useJournalStore((s) => s.toggleOptionalPage);
  const addCustomTracker = useJournalStore((s) => s.addCustomTracker);
  const removeCustomTracker = useJournalStore((s) => s.removeCustomTracker);
  const updateCustomTracker = useJournalStore((s) => s.updateCustomTracker);
  const exportBackupJson = useJournalStore((s) => s.exportBackupJson);
  const importBackupJson = useJournalStore((s) => s.importBackupJson);
  const resetBlankJournal = useJournalStore((s) => s.resetBlankJournal);
  const formatAllMemory = useJournalStore((s) => s.formatAllMemory);

  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");
  const [confirmFormat, setConfirmFormat] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [openColorOptionId, setOpenColorOptionId] = useState<string | null>(null);
  const [lockSetupOpen, setLockSetupOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const hasCoverLock = Boolean(
    settings.coverLockPattern && settings.coverLockPattern.length === 3
  );

  const handleDownloadBackup = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `yearpatch-${settings.activeYear}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage("Backup JSON downloaded.");
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importBackupJson(text, importMode);
    setStatusMessage(res.message);
    e.target.value = "";
  };

  const optionalLabels: { key: keyof OptionalPagesEnabled; label: string }[] = [
    { key: "energy", label: "Energy Battery (1–5)" },
    { key: "focus", label: "Focus / Study" },
    { key: "media", label: "Media & Outings" },
    { key: "highlights", label: "Notes" },
  ];

  return (
    <div
      className="absolute inset-0 z-50 flex items-end justify-center bg-[#1F1811]/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-h-[88%] flex flex-col rounded-t-3xl border-t border-[#CBBBA0] bg-[#FAF5EA] paper-surface shadow-2xl overflow-hidden"
      >
        <div className="shrink-0 px-4 pt-3 pb-3 border-b border-[#E4D9C3] flex items-center justify-between">
          <div>
            <h3 className="font-hand text-3xl font-bold text-[#2F261E] leading-none">
              Settings &amp; Backup
            </h3>
            <p className="text-[11px] text-[#766859]">
              Saved locally in IndexedDB — no account, no cloud.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-8 h-8 rounded-full bg-[#2F261E] text-[#FAF5EA] flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain touch-pan-y px-4 pt-3 pb-8 space-y-5">

        {/* Cover Details & Theme */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#5A4C3E]">
              Cover &amp; Theme
            </h4>
            <button
              type="button"
              onClick={() =>
                updateSettings({
                  themeMode: settings.themeMode === "dark" ? "light" : "dark",
                })
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CBB4] bg-[#FFFDF7] px-3 py-1 text-[11px] font-bold text-[#2F261E]"
            >
              {settings.themeMode === "dark" ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#F4A261]" />
                  Light Paper
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[#6C8EAD]" />
                  Evening Dark
                </>
              )}
            </button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              value={settings.title}
              onChange={(e) => updateSettings({ title: e.target.value })}
              placeholder="Journal Title"
              className="rounded-xl border border-[#D8CBB4] bg-[#FFFDF7] px-3 py-2 text-xs font-semibold"
            />
            <input
              type="text"
              value={settings.ownerName}
              onChange={(e) => updateSettings({ ownerName: e.target.value })}
              placeholder="Your Name"
              className="rounded-xl border border-[#D8CBB4] bg-[#FFFDF7] px-3 py-2 text-xs font-semibold"
            />
          </div>
        </section>

        {/* Diary Shape Lock */}
        <section className="rounded-xl border border-[#D8CBB4] bg-[#FFFDF7]/90 p-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Lock className="w-4 h-4 text-[#C85A32] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#2F261E]">
                Diary Shape Lock
              </p>
              <p className="text-[10px] text-[#766859]">
                {hasCoverLock
                  ? "On — asks for your 3-shape combo every time you open."
                  : "Optional 3-press star, heart & triangle lock."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setLockSetupOpen(true)}
              className="rounded-full bg-[#2F261E] px-3 py-1 text-[11px] font-bold text-[#FAF5EA] hover:bg-[#43372C] transition"
            >
              {hasCoverLock ? "Change" : "Set Lock"}
            </button>
            {hasCoverLock && (
              <button
                type="button"
                onClick={() => {
                  setCoverLockPattern(undefined);
                  setStatusMessage("Diary shape lock turned off.");
                }}
                className="rounded-full bg-[#EFE6D5] px-2.5 py-1 text-[11px] font-bold text-[#5A4C3E] hover:bg-[#E4D9C3] transition"
              >
                Turn Off
              </button>
            )}
          </div>
        </section>

        {/* Pattern Accessibility Mode */}
        <section className="rounded-xl border border-[#D8CBB4] bg-[#FFFDF7]/90 p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-[#6C8EAD]" />
              <div>
                <p className="text-xs font-bold text-[#2F261E]">
                  Color-Blind Pattern Overlay
                </p>
                <p className="text-[10px] text-[#766859]">
                  Adds distinct dots, stripes, waves &amp; hatching over colors.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                updateSettings({
                  patternAccessibilityMode: !settings.patternAccessibilityMode,
                })
              }
              className={[
                "rounded-full px-3 py-1 text-xs font-bold transition",
                settings.patternAccessibilityMode
                  ? "bg-[#2F261E] text-[#FAF5EA]"
                  : "bg-[#EFE6D5] text-[#5A4C3E]",
              ].join(" ")}
            >
              {settings.patternAccessibilityMode ? "On" : "Off"}
            </button>
          </div>

          <div className="space-y-1.5 pt-1">
            {settings.moods.map((mood) => (
              <div key={mood.id} className="flex items-center gap-2">
                <input
                  type="color"
                  value={mood.color}
                  onChange={(e) => updateMood(mood.id, { color: e.target.value })}
                  aria-label={`Color for ${mood.label}`}
                  className="w-7 h-7 rounded cursor-pointer border border-[#D8CBB4] bg-transparent"
                />
                <input
                  type="text"
                  value={mood.label}
                  onChange={(e) => updateMood(mood.id, { label: e.target.value })}
                  className="flex-1 rounded-lg border border-[#D8CBB4] bg-[#FAF5EA] px-2 py-1 text-xs font-semibold"
                />
                <select
                  value={mood.pattern}
                  onChange={(e) =>
                    updateMood(mood.id, { pattern: e.target.value as PatternId })
                  }
                  className="rounded-lg border border-[#D8CBB4] bg-[#FAF5EA] px-2 py-1 text-[11px] font-medium"
                >
                  {PATTERN_OPTIONS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
                {settings.moods.length > 2 && (
                  <button
                    type="button"
                    onClick={() => removeMood(mood.id)}
                    aria-label={`Remove ${mood.label}`}
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[#9E4F4F] hover:bg-[#FCEAEA] transition shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {settings.moods.length < 8 && (
            <button
              type="button"
              onClick={() => {
                const preset =
                  EXTRA_MOOD_PRESETS[settings.moods.length % EXTRA_MOOD_PRESETS.length];
                addMood({
                  id: `mood-${Date.now().toString(36)}`,
                  label: preset.label,
                  color: preset.color,
                  pattern: preset.pattern,
                });
              }}
              className="mt-1 inline-flex items-center gap-1 rounded-full border border-dashed border-[#C7B79D] px-3 py-1 text-[11px] font-bold text-[#5A4C3E] hover:bg-[#EFE6D5] transition"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Mood ({settings.moods.length}/8)
            </button>
          )}
        </section>

        {/* Turn Pages On/Off */}
        <section className="space-y-2">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#5A4C3E]">
            Optional Pages (Mood &amp; Weather stay on)
          </h4>
          <div className="grid grid-cols-2 gap-1.5">
            {optionalLabels.map(({ key, label }) => {
              const on = settings.optionalPages[key];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleOptionalPage(key)}
                  className={[
                    "rounded-xl border px-3 py-2 text-left text-xs font-semibold transition",
                    on
                      ? "border-[#2F261E] bg-[#FFFDF7] text-[#2F261E]"
                      : "border-dashed border-[#D8CBB4] bg-[#F4EDE0]/60 text-[#8A7865]",
                  ].join(" ")}
                >
                  {on ? "✓ " : "○ "}
                  {label}
                </button>
              );
            })}
          </div>
        </section>

        {/* Custom Categories (max 3, max 6 options each) */}
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#5A4C3E]">
              Custom Categories ({settings.customTrackers.length}/3)
            </h4>
            {settings.customTrackers.length < 3 && (
              <button
                type="button"
                onClick={() => {
                  const beforeIds = new Set(settings.customTrackers.map((t) => t.id));
                  addCustomTracker();
                  const created = useJournalStore
                    .getState()
                    .settings.customTrackers.find((t) => !beforeIds.has(t.id));
                  if (created?.options[0]) {
                    setOpenColorOptionId(created.options[0].id);
                  }
                }}
                className="inline-flex items-center gap-1 rounded-full bg-[#2F261E] px-2.5 py-1 text-[11px] font-bold text-[#FAF5EA] hover:bg-[#43372C] transition"
              >
                <Plus className="w-3 h-3" />
                Add Category
              </button>
            )}
          </div>

          {settings.customTrackers.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[#D8CBB4] bg-[#F4EDE0]/50 px-3 py-2.5 text-[11px] text-[#766859]">
              Make up to 3 custom categories (max 6 options each) with a color wheel and patterns.
            </p>
          ) : (
            <div className="space-y-2.5">
              {settings.customTrackers.map((tracker) => (
                <div
                  key={tracker.id}
                  className="rounded-xl border border-[#DDD0B8] bg-[#FFFDF7] p-2.5 space-y-2"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={tracker.name}
                      onChange={(e) =>
                        updateCustomTracker(tracker.id, { name: e.target.value })
                      }
                      placeholder="Category name"
                      aria-label={`Category name for ${tracker.name}`}
                      className="flex-1 rounded-lg border border-[#D8CBB4] bg-[#FAF5EA] px-2.5 py-1 text-xs font-bold text-[#2F261E]"
                    />
                    <button
                      type="button"
                      onClick={() => removeCustomTracker(tracker.id)}
                      aria-label={`Remove category ${tracker.name}`}
                      className="w-7 h-7 rounded-full flex items-center justify-center text-[#9E4F4F] hover:bg-[#FCEAEA] transition shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {tracker.options.map((opt, idx) => {
                      const pickerOpen = openColorOptionId === opt.id;
                      const optPattern: PatternId = opt.pattern ?? "solid";
                      return (
                        <div key={opt.id} className="space-y-1.5">
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setOpenColorOptionId(pickerOpen ? null : opt.id)
                              }
                              aria-label={`Open color wheel for ${opt.label || `option ${idx + 1}`}`}
                              aria-expanded={pickerOpen}
                              title="Color wheel"
                              className={[
                                "inline-flex items-center gap-1 rounded-lg border px-1 py-0.5 shrink-0 transition",
                                pickerOpen
                                  ? "border-[#2F261E] bg-[#EFE5D2]"
                                  : "border-[#CBBBA0] bg-[#FAF5EA] hover:bg-[#EFE5D2]",
                              ].join(" ")}
                            >
                              <PatternSwatch
                                color={opt.color}
                                pattern={optPattern}
                                className="w-5 h-5 rounded-[4px] block"
                              />
                              <span
                                aria-hidden="true"
                                className="w-3.5 h-3.5 rounded-full relative inline-flex items-center justify-center shrink-0"
                                style={{
                                  background:
                                    "conic-gradient(from 90deg, #ff3b30, #ffcc00, #34c759, #00c7be, #007aff, #af52de, #ff3b30)",
                                }}
                              >
                                <span className="w-1.5 h-1.5 rounded-full bg-white" />
                              </span>
                            </button>

                            <input
                              type="text"
                              value={opt.label}
                              onChange={(e) => {
                                const nextOpts = tracker.options.map((o, i) =>
                                  i === idx ? { ...o, label: e.target.value } : o
                                );
                                updateCustomTracker(tracker.id, { options: nextOpts });
                              }}
                              placeholder={`Option ${idx + 1}`}
                              className="flex-1 min-w-0 rounded-lg border border-[#D8CBB4] bg-[#FAF5EA] px-2 py-1 text-[11px] font-semibold"
                            />

                            <select
                              value={optPattern}
                              onChange={(e) => {
                                const nextOpts = tracker.options.map((o, i) =>
                                  i === idx
                                    ? { ...o, pattern: e.target.value as PatternId }
                                    : o
                                );
                                updateCustomTracker(tracker.id, { options: nextOpts });
                              }}
                              aria-label={`Pattern for ${opt.label || `option ${idx + 1}`}`}
                              className="rounded-lg border border-[#D8CBB4] bg-[#FAF5EA] px-1.5 py-1 text-[10px] font-medium shrink-0"
                            >
                              {PATTERN_OPTIONS.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.label}
                                </option>
                              ))}
                            </select>

                            {tracker.options.length > 2 && (
                              <button
                                type="button"
                                onClick={() => {
                                  const nextOpts = tracker.options.filter((_, i) => i !== idx);
                                  updateCustomTracker(tracker.id, { options: nextOpts });
                                  if (openColorOptionId === opt.id) {
                                    setOpenColorOptionId(null);
                                  }
                                }}
                                aria-label={`Remove option ${opt.label}`}
                                className="w-6 h-6 rounded-full flex items-center justify-center text-[#9E4F4F] hover:bg-[#FCEAEA] transition shrink-0"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>

                          {pickerOpen && (
                            <ColorWheelPicker
                              color={opt.color}
                              pattern={optPattern}
                              presets={CUSTOM_COLOR_SWATCHES}
                              optionLabel={opt.label || `option ${idx + 1}`}
                              onChange={(hex) => {
                                const nextOpts = tracker.options.map((o, i) =>
                                  i === idx ? { ...o, color: hex } : o
                                );
                                updateCustomTracker(tracker.id, { options: nextOpts });
                              }}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {tracker.options.length < 6 && (
                    <button
                      type="button"
                      onClick={() => {
                        const nextIdx = tracker.options.length;
                        const nextColor =
                          CUSTOM_COLOR_SWATCHES[nextIdx % CUSTOM_COLOR_SWATCHES.length];
                        const nextPattern =
                          PATTERN_OPTIONS[nextIdx % PATTERN_OPTIONS.length].id;
                        const newOptId = `${tracker.id}-opt-${Date.now().toString(36)}`;
                        updateCustomTracker(tracker.id, {
                          options: [
                            ...tracker.options,
                            {
                              id: newOptId,
                              label: `Option ${nextIdx + 1}`,
                              color: nextColor,
                              pattern: nextPattern,
                            },
                          ],
                        });
                        setOpenColorOptionId(newOptId);
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#C7B79D] px-2.5 py-1 text-[11px] font-bold text-[#5A4C3E] hover:bg-[#EFE6D5] transition"
                    >
                      <Plus className="w-3 h-3" />
                      Add Option ({tracker.options.length}/6)
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>

        {/* JSON Export / Import */}
        <section className="rounded-xl border border-[#DDD0B8] bg-[#FFFDF7] p-3 space-y-2.5">
          <h4 className="text-xs font-bold uppercase tracking-wider text-[#5A4C3E]">
            JSON Backup &amp; Restore
          </h4>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2F261E] px-3 py-2 text-xs font-bold text-[#FAF5EA]"
            >
              <Download className="w-3.5 h-3.5" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#CBBBA0] bg-[#FAF5EA] px-3 py-2 text-xs font-bold text-[#2F261E]"
            >
              <Upload className="w-3.5 h-3.5" />
              Import JSON
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-[#766859]">
            <span>Import mode:</span>
            <div className="flex gap-1">
              {(["merge", "replace"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setImportMode(m)}
                  className={[
                    "rounded-md px-2 py-0.5 font-semibold capitalize",
                    importMode === m
                      ? "bg-[#2F261E] text-[#FAF5EA]"
                      : "bg-[#EFE6D5] text-[#5A4C3E]",
                  ].join(" ")}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {statusMessage && (
            <p className="rounded-lg bg-[#DCECE5] px-2.5 py-1.5 text-[11px] font-semibold text-[#23493E]">
              {statusMessage}
            </p>
          )}
        </section>

        {/* Blank / Full Memory Format */}
        <section className="space-y-2">
          <button
            type="button"
            onClick={() => {
              resetBlankJournal();
              setStatusMessage("Cleared to a blank journal.");
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E4C2C2] bg-[#FFF7F7] py-2 text-xs font-semibold text-[#9E4F4F]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Blank Journal
          </button>

          {!confirmFormat ? (
            <button
              type="button"
              onClick={() => setConfirmFormat(true)}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D98888] bg-[#FCEAEA] py-2 text-xs font-bold text-[#8E2F2F] hover:bg-[#F9DADA] transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Format Diary Memory
            </button>
          ) : (
            <div className="rounded-xl border border-[#C95A5A] bg-[#FCEAEA] p-2.5 space-y-2">
              <p className="text-[11px] font-bold text-[#7C2222] text-center">
                Wipe all entries, stickers, and settings from device memory?
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmFormat(false)}
                  className="flex-1 rounded-lg border border-[#D8CBB4] bg-[#FFFDF7] py-1.5 text-xs font-semibold text-[#5A4C3E]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await formatAllMemory();
                    setConfirmFormat(false);
                    setStatusMessage("All diary memory formatted.");
                  }}
                  className="flex-1 rounded-lg bg-[#A33333] py-1.5 text-xs font-bold text-[#FAF5EA]"
                >
                  Yes, Format All
                </button>
              </div>
            </div>
          )}
        </section>

        <div className="pt-1">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-[#2F261E] py-2.5 text-xs font-bold text-[#FAF5EA] hover:bg-[#43372C] transition"
          >
            Done
          </button>
        </div>
        </div>
      </div>

      <ShapeLockModal
        open={lockSetupOpen}
        mode="setup"
        isDark={settings.themeMode === "dark"}
        hasExistingLock={hasCoverLock}
        onClose={() => setLockSetupOpen(false)}
        onSavePattern={(pattern) => {
          setCoverLockPattern(pattern);
          setLockSetupOpen(false);
          setStatusMessage("Diary shape lock saved.");
        }}
      />
    </div>
  );
}
