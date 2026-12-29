import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Loader2,
  Lock,
  Plus,
  Trash2,
} from 'lucide-react';
import { WorkspaceLayout } from './components/WorkspaceLayout';
import { ClassroomRulesCanvas } from './components/ClassroomRulesCanvas';
import type {
  ClassroomRule,
  HostContext,
  HostTier,
  PaperSize,
  RulePreset,
  ThemeId,
  ToastNotice,
} from './types/print';
import {
  DEFAULT_RULES,
  MAX_BANNER_LINE_CHARS,
  MAX_FOOTER_CHARS,
  MAX_RULES,
  MAX_RULE_DESC_CHARS,
  MAX_RULE_TITLE_CHARS,
  MIN_RULES,
  RULE_PRESETS,
  THEME_OPTIONS,
  TOOL_SLUG,
  TOOL_SUBTITLE,
  TOOL_TITLE,
  createRulesFromPreset,
} from './data/presets';
import {
  DEFAULT_HOST_CONTEXT,
  EXPORT_FALLBACK_TIMEOUT_MS,
  PAPER_CONFIGS,
  createExportRequestId,
  exportSvgStream,
  formatBytes,
  hasReceivedHostInit,
  isStandaloneWindow,
  subscribeExportComplete,
  subscribeHostInit,
} from './utils/printBridge';
import { buildStorageKey, usePersistedFormState } from './utils/formStorage';

interface ClassroomFlyerFormState extends Record<string, unknown> {
  bannerLine1: string;
  bannerLine2: string;
  classroomFooter: string;
  rules: ClassroomRule[];
  paperSize: PaperSize;
  themeId: ThemeId;
}

const FORM_STORAGE_KEY = buildStorageKey(TOOL_SLUG, 1);
const SHEET_PAGE_COUNT = 1;

const DEFAULT_FORM_STATE: ClassroomFlyerFormState = {
  bannerLine1: 'Classroom',
  bannerLine2: 'Rules',
  classroomFooter: '',
  rules: DEFAULT_RULES,
  paperSize: 'letter',
  themeId: 'ink-saver',
};

const VALID_THEME_IDS = new Set<ThemeId>(THEME_OPTIONS.map((option) => option.id));

function sanitizeRules(rawRules: unknown, fallback: ClassroomRule[]): ClassroomRule[] {
  if (!Array.isArray(rawRules)) {
    return fallback;
  }
  const cleaned: ClassroomRule[] = [];
  for (let i = 0; i < rawRules.length && cleaned.length < MAX_RULES; i++) {
    const item = rawRules[i];
    if (!item || typeof item !== 'object') {
      continue;
    }
    const record = item as Record<string, unknown>;
    const rawId =
      typeof record.id === 'string' && record.id.trim().length > 0
        ? record.id.trim().slice(0, 40)
        : `rule-${cleaned.length + 1}`;
    const title =
      typeof record.title === 'string'
        ? record.title.slice(0, MAX_RULE_TITLE_CHARS)
        : `Rule ${cleaned.length + 1}`;
    const description =
      typeof record.description === 'string'
        ? record.description.slice(0, MAX_RULE_DESC_CHARS)
        : '';
    cleaned.push({ id: rawId, title, description });
  }

  if (cleaned.length < MIN_RULES) {
    return fallback;
  }
  return cleaned;
}

function sanitizeFormState(
  raw: Record<string, unknown>,
  defaults: ClassroomFlyerFormState
): ClassroomFlyerFormState {
  const bannerLine1 =
    typeof raw.bannerLine1 === 'string'
      ? raw.bannerLine1.slice(0, MAX_BANNER_LINE_CHARS)
      : defaults.bannerLine1;
  const bannerLine2 =
    typeof raw.bannerLine2 === 'string'
      ? raw.bannerLine2.slice(0, MAX_BANNER_LINE_CHARS)
      : defaults.bannerLine2;
  const classroomFooter =
    typeof raw.classroomFooter === 'string'
      ? raw.classroomFooter.slice(0, MAX_FOOTER_CHARS)
      : defaults.classroomFooter;
  const rules = sanitizeRules(raw.rules, defaults.rules);
  const paperSize: PaperSize =
    raw.paperSize === 'letter' || raw.paperSize === 'a4'
      ? raw.paperSize
      : defaults.paperSize;
  const themeId: ThemeId =
    typeof raw.themeId === 'string' && VALID_THEME_IDS.has(raw.themeId as ThemeId)
      ? (raw.themeId as ThemeId)
      : defaults.themeId;

  return {
    bannerLine1,
    bannerLine2,
    classroomFooter,
    rules,
    paperSize,
    themeId,
  };
}

function toSafeFilename(line1: string, line2: string): string {
  const combined = `${line1.trim()} ${line2.trim()}`.trim();
  const slug = combined
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return `${slug || TOOL_SLUG}.pdf`;
}

function matchesPreset(preset: RulePreset, state: ClassroomFlyerFormState): boolean {
  if (state.rules.length !== preset.rules.length) {
    return false;
  }
  return preset.rules.every(
    (pRule, idx) =>
      state.rules[idx]?.title === pRule.title &&
      state.rules[idx]?.description === pRule.description
  );
}

export default function App() {
  const [formState, setFormState] = usePersistedFormState(
    FORM_STORAGE_KEY,
    DEFAULT_FORM_STATE,
    sanitizeFormState
  );
  const { bannerLine1, bannerLine2, classroomFooter, rules, paperSize, themeId } =
    formState;
  const pageCount = SHEET_PAGE_COUNT;

  const updateFormField = useCallback(
    <K extends keyof ClassroomFlyerFormState>(
      field: K,
      value: ClassroomFlyerFormState[K]
    ) => {
      setFormState((prev) =>
        prev[field] === value ? prev : { ...prev, [field]: value }
      );
    },
    [setFormState]
  );

  const [hostContext, setHostContext] = useState<HostContext>(DEFAULT_HOST_CONTEXT);
  const showDevTierToggle = useMemo(
    () => import.meta.env.DEV && isStandaloneWindow(),
    []
  );
  const [devTierOverride, setDevTierOverride] = useState<HostTier | null>(null);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const svgRefs = useRef<(SVGSVGElement | null)[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const isExportingRef = useRef(false);
  const activeExportRef = useRef<{
    requestId: string;
    filename: string;
    pageCount: number;
    paperLabel: string;
  } | null>(null);
  const exportTimerRef = useRef<number | null>(null);
  const exportRafRef = useRef<number | null>(null);
  const afterPrintCleanupRef = useRef<(() => void) | null>(null);

  const clearExportPending = useCallback(() => {
    if (exportTimerRef.current !== null) {
      window.clearTimeout(exportTimerRef.current);
      exportTimerRef.current = null;
    }
    if (exportRafRef.current !== null) {
      window.cancelAnimationFrame(exportRafRef.current);
      exportRafRef.current = null;
    }
    if (afterPrintCleanupRef.current) {
      afterPrintCleanupRef.current();
      afterPrintCleanupRef.current = null;
    }
  }, []);

  useEffect(() => {
    return subscribeHostInit((incoming) => {
      setHostContext(incoming);
    });
  }, []);

  useEffect(() => {
    svgRefs.current.length = pageCount;
  }, [pageCount]);

  useEffect(() => {
    return () => {
      clearExportPending();
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, [clearExportPending]);

  const showToast = useCallback((notice: Omit<ToastNotice, 'id'>) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ id: Date.now(), ...notice });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 5500);
  }, []);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const finishExport = useCallback(
    (notice?: Omit<ToastNotice, 'id'>) => {
      clearExportPending();
      activeExportRef.current = null;
      isExportingRef.current = false;
      setIsExporting(false);
      if (notice) {
        showToast(notice);
      }
    },
    [clearExportPending, showToast]
  );

  useEffect(() => {
    return subscribeExportComplete((event) => {
      if (!isExportingRef.current) {
        return;
      }
      const active = activeExportRef.current;
      if (event.requestId && active?.requestId && event.requestId !== active.requestId) {
        return;
      }

      if (event.status === 'error') {
        finishExport({
          tone: 'error',
          title: 'PDF export failed',
          detail:
            event.message ?? 'Unable to generate your vector PDF. Please try again.',
        });
        return;
      }

      if (event.status === 'cancelled') {
        finishExport(
          event.message
            ? {
                tone: 'info',
                title: 'Export cancelled',
                detail: event.message,
              }
            : undefined
        );
        return;
      }

      const pageWord = active?.pageCount === 1 ? 'page' : 'pages';
      finishExport({
        tone: 'success',
        title: 'Vector PDF downloaded',
        detail:
          event.message ??
          (active
            ? `${active.filename} · ${active.pageCount} ${pageWord} · ${active.paperLabel}`
            : 'Your vector PDF is ready.'),
      });
    });
  }, [finishExport]);

  const handleRegisterSvg = useCallback((pageIndex: number, el: SVGSVGElement | null) => {
    svgRefs.current[pageIndex] = el;
  }, []);

  const handleReset = useCallback(() => {
    setFormState({
      ...DEFAULT_FORM_STATE,
      rules: createRulesFromPreset(RULE_PRESETS[0]),
    });
    showToast({
      tone: 'info',
      title: 'Flyer reset',
      detail: 'Restored default classroom rules, US Letter paper size, and Ink Saver theme.',
    });
  }, [setFormState, showToast]);

  const handleApplyPreset = useCallback(
    (preset: RulePreset) => {
      setFormState((prev) => ({
        ...prev,
        bannerLine1: preset.bannerLine1,
        bannerLine2: preset.bannerLine2,
        rules: createRulesFromPreset(preset),
      }));
      showToast({
        tone: 'info',
        title: `Loaded ${preset.label} preset`,
        detail: `${preset.rules.length} classroom rules ready to customize.`,
      });
    },
    [setFormState, showToast]
  );

  const handleUpdateRule = useCallback(
    (ruleId: string, field: 'title' | 'description', value: string) => {
      setFormState((prev) => ({
        ...prev,
        rules: prev.rules.map((rule) =>
          rule.id === ruleId ? { ...rule, [field]: value } : rule
        ),
      }));
    },
    [setFormState]
  );

  const handleMoveRule = useCallback(
    (index: number, direction: -1 | 1) => {
      setFormState((prev) => {
        const target = index + direction;
        if (target < 0 || target >= prev.rules.length) {
          return prev;
        }
        const nextRules = [...prev.rules];
        const [moved] = nextRules.splice(index, 1);
        nextRules.splice(target, 0, moved);
        return { ...prev, rules: nextRules };
      });
    },
    [setFormState]
  );

  const handleRemoveRule = useCallback(
    (ruleId: string) => {
      setFormState((prev) => {
        if (prev.rules.length <= MIN_RULES) {
          return prev;
        }
        return {
          ...prev,
          rules: prev.rules.filter((rule) => rule.id !== ruleId),
        };
      });
    },
    [setFormState]
  );

  const handleAddRule = useCallback(() => {
    setFormState((prev) => {
      if (prev.rules.length >= MAX_RULES) {
        return prev;
      }
      const nextNum = prev.rules.length + 1;
      const newRule: ClassroomRule = {
        id: `custom-${Date.now()}-${nextNum}`,
        title: 'Keep Spaces Tidy',
        description: 'Put away materials and leave your workspace clean each day',
      };
      return {
        ...prev,
        rules: [...prev.rules, newRule],
      };
    });
  }, [setFormState]);

  const paper = PAPER_CONFIGS[paperSize];
  const activeTheme =
    THEME_OPTIONS.find((option) => option.id === themeId) ?? THEME_OPTIONS[0];
  const effectiveTier: HostTier =
    showDevTierToggle && devTierOverride !== null ? devTierOverride : hostContext.tier;
  const showProLock = activeTheme.isPro && effectiveTier === 'free';

  const handleExport = () => {
    if (isExportingRef.current) {
      return;
    }

    const requestId = createExportRequestId();
    const filename = toSafeFilename(bannerLine1, bannerLine2);
    const activePaper = paper;
    const isProTheme = activeTheme.isPro;

    isExportingRef.current = true;
    setIsExporting(true);
    activeExportRef.current = {
      requestId,
      filename,
      pageCount,
      paperLabel: activePaper.shortLabel,
    };

    exportRafRef.current = window.requestAnimationFrame(() => {
      exportRafRef.current = window.requestAnimationFrame(() => {
        exportRafRef.current = null;
        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        let result;
        try {
          const activeRefs = svgRefs.current.slice(0, pageCount);
          result = exportSvgStream(activeRefs, {
            pageSize: activePaper.id,
            widthPt: activePaper.widthPt,
            heightPt: activePaper.heightPt,
            filename,
            isProTheme,
            requestId,
          });
        } catch {
          finishExport({
            tone: 'error',
            title: 'PDF export failed',
            detail: 'Unable to serialize vector sheets for export. Please try again.',
          });
          return;
        }

        if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
          return;
        }

        if (result.pageCount === 0) {
          finishExport({
            tone: 'error',
            title: 'No printable vector sheets found',
            detail: 'Unable to serialize SVG stream from the preview stage.',
          });
          return;
        }

        const sizeLabel = formatBytes(result.totalBytes);
        const proFlag = isProTheme ? 'Pro theme' : 'Free theme';
        const pageWord = result.pageCount === 1 ? 'page' : 'pages';

        const shouldUseDevPdfDownload =
          import.meta.env.DEV &&
          (result.mode === 'standalone' ||
            (result.mode === 'iframe' && !hasReceivedHostInit()));

        if (import.meta.env.DEV && shouldUseDevPdfDownload) {
          void (async () => {
            try {
              const { exportDevVectorPdf } = await import('./utils/devPdfExport');
              const pdfResult = await exportDevVectorPdf(result.payload);
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'success',
                title: 'Vector PDF downloaded',
                detail: `${pdfResult.filename} · ${pdfResult.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${formatBytes(pdfResult.pdfBytes)}`,
              });
            } catch {
              if (!isExportingRef.current || activeExportRef.current?.requestId !== requestId) {
                return;
              }
              finishExport({
                tone: 'error',
                title: 'PDF export failed',
                detail: 'Unable to compile your vector PDF in dev mode. Please try again.',
              });
            }
          })();
          return;
        }

        if (result.mode === 'standalone') {
          const completeStandalone = () => {
            finishExport({
              tone: 'success',
              title: 'Vector SVG stream generated',
              detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${proFlag} · ${sizeLabel}`,
            });
          };

          const handleAfterPrint = () => {
            completeStandalone();
          };
          window.addEventListener('afterprint', handleAfterPrint, { once: true });
          afterPrintCleanupRef.current = () => {
            window.removeEventListener('afterprint', handleAfterPrint);
          };

          if (typeof window.print === 'function') {
            window.print();
          }

          exportTimerRef.current = window.setTimeout(() => {
            completeStandalone();
          }, 500);
          return;
        }

        const bridgeTitle =
          result.mode === 'iframe'
            ? 'Sent to PrintReady host'
            : result.mode === 'android'
              ? 'Sent to Android print bridge'
              : 'Sent to iOS print bridge';

        exportTimerRef.current = window.setTimeout(() => {
          finishExport({
            tone: 'info',
            title: bridgeTitle,
            detail: `${result.pageCount} ${pageWord} · ${activePaper.shortLabel} · ${sizeLabel}`,
          });
        }, EXPORT_FALLBACK_TIMEOUT_MS);
      });
    });
  };

  const headerActions = (
    <>
      <span className="text-xs font-medium text-slate-500 sm:hidden">Paper Size</span>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {showDevTierToggle ? (
          <div
            role="group"
            aria-label="Simulate host tier"
            className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
          >
            {(['free', 'pro'] as const).map((tierValue) => {
              const active = effectiveTier === tierValue;
              return (
                <button
                  key={tierValue}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setDevTierOverride(tierValue)}
                  className={`min-h-[28px] sm:min-h-[30px] px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    active
                      ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tierValue}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Paper Size Selector */}
        <div
          role="group"
          aria-label="Paper size"
          className="inline-flex items-center gap-0.5 p-1 bg-slate-200/70 sm:bg-slate-100 border border-slate-200/90 sm:border-slate-200/80 rounded-xl shrink-0"
        >
          {(['letter', 'a4'] as PaperSize[]).map((sizeKey) => {
            const cfg = PAPER_CONFIGS[sizeKey];
            const isSelected = paperSize === sizeKey;
            return (
              <button
                key={sizeKey}
                type="button"
                aria-pressed={isSelected}
                onClick={() => updateFormField('paperSize', sizeKey)}
                className={`min-h-[28px] sm:min-h-[30px] px-2.5 sm:px-3 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cfg.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );

  const primaryAction = (
    <button
      type="button"
      onClick={handleExport}
      disabled={isExporting}
      aria-busy={isExporting}
      className="w-full lg:w-auto lg:min-w-[204px] min-h-[42px] lg:min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 active:bg-slate-950 disabled:bg-slate-900/75 disabled:text-white/90 disabled:hover:bg-slate-900/75 disabled:cursor-not-allowed shadow-xs transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap touch-manipulation cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
    >
      {isExporting ? (
        <Loader2 className="w-4 h-4 text-slate-200 shrink-0 animate-spin" aria-hidden="true" />
      ) : showProLock ? (
        <Lock className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
      ) : (
        <Download className="w-4 h-4 text-slate-200 shrink-0" aria-hidden="true" />
      )}
      <span className="truncate">
        {isExporting ? 'Generating PDF...' : 'Download Vector PDF'}
      </span>
    </button>
  );

  const controls = (
    <>
      {/* 1. Flyer Header & Grade Presets */}
      <section aria-labelledby="section-header" className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-header" className="text-xs font-semibold text-slate-900">
            1. Flyer Header &amp; Presets
          </h2>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-medium text-slate-400 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 rounded px-1 py-0.5"
          >
            Reset
          </button>
        </div>

        {/* Grade-Level Quick Presets */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-700">Quick Presets</span>
            <span className="text-[11px] text-slate-400">Replaces rules below</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {RULE_PRESETS.map((preset) => {
              const isActive = matchesPreset(preset, formState);
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => handleApplyPreset(preset)}
                  className={`px-2.5 py-2 rounded-xl border text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                    isActive
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-slate-200 bg-slate-50/70 text-slate-800 hover:border-slate-300 hover:bg-slate-100/70'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-xs font-semibold leading-tight">
                    <span className="truncate">{preset.label}</span>
                    <span
                      className={`text-[10px] font-tabular whitespace-nowrap ${
                        isActive ? 'text-slate-300' : 'text-slate-400'
                      }`}
                    >
                      {preset.rules.length} rules
                    </span>
                  </div>
                  <p
                    className={`mt-0.5 text-[11px] leading-tight truncate ${
                      isActive ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    {preset.gradeLabel}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Two-line Organic Banner Heading */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="banner-line-1" className="text-xs font-medium text-slate-700">
                Banner Line 1
              </label>
              <span className="text-[11px] text-slate-400 font-mono font-tabular">
                {bannerLine1.length}/{MAX_BANNER_LINE_CHARS}
              </span>
            </div>
            <input
              id="banner-line-1"
              type="text"
              value={bannerLine1}
              maxLength={MAX_BANNER_LINE_CHARS}
              onChange={(e) => updateFormField('bannerLine1', e.target.value)}
              placeholder="Classroom"
              className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="banner-line-2" className="text-xs font-medium text-slate-700">
                Banner Line 2
              </label>
              <span className="text-[11px] text-slate-400 font-mono font-tabular">
                {bannerLine2.length}/{MAX_BANNER_LINE_CHARS}
              </span>
            </div>
            <input
              id="banner-line-2"
              type="text"
              value={bannerLine2}
              maxLength={MAX_BANNER_LINE_CHARS}
              onChange={(e) => updateFormField('bannerLine2', e.target.value)}
              placeholder="Rules (optional)"
              className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Optional Classroom / Teacher Footer */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="classroom-footer" className="text-xs font-medium text-slate-700">
              Classroom / Teacher Footer
            </label>
            <span className="text-[11px] text-slate-400 font-mono font-tabular">
              {classroomFooter.length}/{MAX_FOOTER_CHARS}
            </span>
          </div>
          <input
            id="classroom-footer"
            type="text"
            value={classroomFooter}
            maxLength={MAX_FOOTER_CHARS}
            onChange={(e) => updateFormField('classroomFooter', e.target.value)}
            placeholder="Optional · e.g., Room 204 · Ms. Rivera's Class"
            className="w-full min-h-[40px] px-3 py-2 text-base lg:text-sm text-slate-900 bg-slate-50/70 border border-slate-300 rounded-xl placeholder:text-slate-400 hover:border-slate-400 focus:bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
          />
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 2. Classroom Rules (3 to 6 dynamic items) */}
      <section aria-labelledby="section-rules" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 id="section-rules" className="text-xs font-semibold text-slate-900 whitespace-nowrap">
              2. Classroom Rules
            </h2>
            <span aria-hidden="true" className="text-slate-300 text-xs">
              ·
            </span>
            <span className="text-[11px] text-slate-500 font-tabular whitespace-nowrap">
              {rules.length} of {MAX_RULES}
            </span>
          </div>
          <button
            type="button"
            onClick={handleAddRule}
            disabled={rules.length >= MAX_RULES}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-800 hover:border-slate-900 hover:text-slate-900 disabled:opacity-45 disabled:hover:border-slate-200 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Add Rule</span>
          </button>
        </div>

        <div className="space-y-3">
          {rules.map((rule, idx) => {
            const numLabel = String(idx + 1).padStart(2, '0');
            const canMoveUp = idx > 0;
            const canMoveDown = idx < rules.length - 1;
            const canRemove = rules.length > MIN_RULES;

            return (
              <div
                key={rule.id}
                className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 font-tabular">
                    Rule {numLabel}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMoveRule(idx, -1)}
                      disabled={!canMoveUp}
                      aria-label={`Move rule ${numLabel} up`}
                      title="Move up"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
                    >
                      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveRule(idx, 1)}
                      disabled={!canMoveDown}
                      aria-label={`Move rule ${numLabel} down`}
                      title="Move down"
                      className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
                    >
                      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveRule(rule.id)}
                      disabled={!canRemove}
                      aria-label={`Remove rule ${numLabel}`}
                      title={
                        canRemove
                          ? 'Remove rule'
                          : `Minimum ${MIN_RULES} rules required`
                      }
                      className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-slate-500 disabled:cursor-not-allowed transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`rule-title-${rule.id}`}
                      className="text-[11px] font-medium text-slate-600"
                    >
                      Heading
                    </label>
                    <span className="text-[11px] text-slate-400 font-mono font-tabular">
                      {rule.title.length}/{MAX_RULE_TITLE_CHARS}
                    </span>
                  </div>
                  <input
                    id={`rule-title-${rule.id}`}
                    type="text"
                    value={rule.title}
                    maxLength={MAX_RULE_TITLE_CHARS}
                    onChange={(e) => handleUpdateRule(rule.id, 'title', e.target.value)}
                    placeholder={`Classroom Rule ${idx + 1}`}
                    className="w-full min-h-[38px] px-2.5 py-1.5 text-base lg:text-sm text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 hover:border-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`rule-desc-${rule.id}`}
                      className="text-[11px] font-medium text-slate-600"
                    >
                      Description
                    </label>
                    <span className="text-[11px] text-slate-400 font-mono font-tabular">
                      {rule.description.length}/{MAX_RULE_DESC_CHARS}
                    </span>
                  </div>
                  <textarea
                    id={`rule-desc-${rule.id}`}
                    rows={2}
                    value={rule.description}
                    maxLength={MAX_RULE_DESC_CHARS}
                    onChange={(e) =>
                      handleUpdateRule(rule.id, 'description', e.target.value)
                    }
                    placeholder="Describe this classroom expectation clearly"
                    className="w-full px-2.5 py-1.5 text-base lg:text-sm text-slate-900 bg-white border border-slate-300 rounded-lg placeholder:text-slate-400 hover:border-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-colors resize-none leading-snug"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <div className="border-t border-slate-100" />

      {/* 3. Print Themes */}
      <section aria-labelledby="section-theme" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 id="section-theme" className="text-xs font-semibold text-slate-900">
            3. Print Themes
          </h2>
          <span className="text-[11px] text-slate-500 whitespace-nowrap">
            Live preview
          </span>
        </div>

        <div role="radiogroup" aria-label="Print theme" className="space-y-2.5">
          {THEME_OPTIONS.map((option) => {
            const isSelected = themeId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => updateFormField('themeId', option.id)}
                className={`w-full p-3 rounded-xl border-2 text-left transition-colors flex items-center gap-3 cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                  isSelected
                    ? 'border-slate-900 bg-slate-50/90 shadow-[0_1px_2px_rgba(15,23,42,0.06)]'
                    : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                }`}
              >
                {/* Left Swatch Preview Tile */}
                <div
                  className="w-10 h-10 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0"
                  aria-hidden="true"
                >
                  <div className="flex items-center gap-1">
                    {option.swatchClasses.map((bgClass, idx) => (
                      <span
                        key={idx}
                        className={`w-2 h-5 rounded-xs border border-slate-900/10 block ${bgClass}`}
                      />
                    ))}
                  </div>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-slate-900 whitespace-nowrap">
                      {option.name}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span
                      className={`text-[11px] font-medium whitespace-nowrap ${
                        option.isPro ? 'text-slate-700' : 'text-slate-500'
                      }`}
                    >
                      {option.isPro ? 'Pro' : 'Free'}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );

  const proNotice = showProLock ? (
    <div className="bg-amber-50/90 border-b border-amber-200/90 px-4 sm:px-6 py-2 flex items-center gap-2 text-xs text-amber-950">
      <Lock className="w-3.5 h-3.5 text-amber-700 shrink-0" aria-hidden="true" />
      <p className="leading-snug min-w-0">
        <span className="font-semibold">Pro Theme</span>
        <span aria-hidden="true" className="mx-1.5 text-amber-400">
          ·
        </span>
        <span>Free to preview, Pro required to download.</span>
      </p>
    </div>
  ) : undefined;

  const printGuide = (
    <section
      aria-labelledby="print-guide-heading"
      className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-xs text-slate-600"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
        <h2 id="print-guide-heading" className="text-sm font-semibold text-slate-900">
          Classroom Poster Print Guide
        </h2>
        <span className="text-[11px] text-slate-500 font-tabular">
          Recommended · 65–110 lb (176–300 gsm) cardstock
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 leading-relaxed">
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            1. Print at Actual Size (100%)
          </strong>
          Select &ldquo;Actual Size&rdquo; or 100% scale in your PDF viewer so the cloud cards,
          safe text margins, and border illustrations stay balanced.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            2. Laminate for Year-Long Display
          </strong>
          Print full-color Pro flyers on bright matte cardstock and laminate with 3–5 mil pouches
          for bulletin boards, classroom doors, and learning stations.
        </div>
        <div>
          <strong className="text-slate-900 font-semibold block mb-0.5">
            3. Crisp Vector Scaling
          </strong>
          Every illustration, cloud card, and letter exports as 100% scalable vector geometry—ideal
          for both student binder sheets and enlarged 11 × 17 in posters.
        </div>
      </div>
    </section>
  );

  return (
    <WorkspaceLayout
      toolTitle={TOOL_TITLE}
      toolSubtitle={TOOL_SUBTITLE}
      paper={paper}
      pageCount={pageCount}
      controls={controls}
      headerActions={headerActions}
      primaryAction={primaryAction}
      proNotice={proNotice}
      printGuide={printGuide}
      toast={toast}
      onDismissToast={dismissToast}
      renderPreview={(sheetWidthClass) => (
        <ClassroomRulesCanvas
          bannerLine1={bannerLine1}
          bannerLine2={bannerLine2}
          classroomFooter={classroomFooter}
          rules={rules}
          paper={paper}
          themeId={themeId}
          hostTier={effectiveTier}
          sheetWidthClass={sheetWidthClass}
          onRegisterSvg={handleRegisterSvg}
        />
      )}
    />
  );
}
