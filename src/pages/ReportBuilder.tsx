import { useState, useEffect, useCallback, useMemo, useRef, useLayoutEffect, type ChangeEvent, type ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { GripVertical, Check, X, Plus, Eye } from 'lucide-react';
import JSZip, { type JSZipObject } from 'jszip';
import { API_HOST } from '../config/api';
import { getFeedbackStatusHint } from './reportFeedbackStatus';

// 鍙敤妯″潡瀹氫箟
interface ModuleConfig {
    id: string;
    name: string;
    icon: string;
    description: string;
    isDefault: boolean;
}

const AVAILABLE_MODULES: ModuleConfig[] = [
    { id: 'score_overview', name: '总分概览', icon: '??', description: '圆环图 + 四维分数', isDefault: true },
    { id: 'text_highlight', name: '朗读对照', icon: '??', description: '带颜色标注的朗读文本', isDefault: true },
    { id: 'pronunciation_diagnosis', name: '发音诊断', icon: '??', description: '弱读词及音素问题', isDefault: true },
    { id: 'ai_feedback', name: '综合反馈', icon: '?????', description: '基于事实的表扬与建议', isDefault: true },
    { id: 'fluency_analysis', name: '流利度分析', icon: '??', description: '停顿/语速/迟疑', isDefault: false },
    { id: 'intonation_analysis', name: '语调分析', icon: '???', description: '重音与节奏可视化', isDefault: false },
    { id: 'completeness', name: '完整度分析', icon: '??', description: '漏词统计', isDefault: false },
    { id: 'hesitation', name: '迟疑分析', icon: '??', description: '填充词与长停顿', isDefault: false },
];

const DEFAULT_EXPORT_MODULE_IDS = ['score_overview', 'text_highlight', 'pronunciation_diagnosis', 'ai_feedback'];

// 鍩轰簬瀹為檯 JSON 缁撴瀯鐨勬帴鍙ｅ畾涔?
interface ReportData {
    script_text?: string;
    meta: {
        student_id: string;
        student_name: string;
        timestamp: string;
    };
    scores: {
        overall_100: number;
        pronunciation_100: number;
        fluency_100: number;
        intonation_100: number;
        completeness_100: number;
    };
    alignment: {
        words: Array<{
            word: string;
            tag: string;
            score: number;
            stress?: number;
            expected_stress?: number;
            start?: number;
            end?: number;
            pause?: {
                type: 'good' | 'optional' | 'bad' | 'missed';
                duration: number;
            };
        }>;
        phonemes?: Array<{
            phoneme?: string;
            score?: number;
            in_word?: string;
            tag?: string;
        }>;
    };
    analysis: {
        weak_words: string[];
        weak_phonemes: string[];
        missing_words: string[];
        missing_indices?: number[];
        mistakes: Array<{
            type: string;
            target: string;
            word: string;
            desc: string;
            severity: string;
            score: number;
        }>;
        hesitations?: {
            total_count: number;
            filler_count: number;
            long_pause_count: number;
            filler_words: string[];
        };
        completeness?: {
            coverage?: number;
            missing_stats?: {
                total?: number;
                keywords?: number;
                function_words?: number;
            };
            expected_words?: number;
            spoken_words?: number;
            missing_count?: number;
        };
        intonation_analysis?: {
            best_sentence?: {
                sentence: string;
                words: Array<{ word: string; is_stressed: boolean; stress_correct: boolean }>;
                stress_accuracy: number;
                tip: string;
            };
            problem_sentences: Array<{
                sentence: string;
                words: Array<{ word: string; is_stressed: boolean; stress_correct: boolean }>;
                stress_accuracy: number;
                tip: string;
            }>;
        };
    };
    engine_raw: {
        source?: string;
        annotation_source?: string;
        feedback_source_tag?: string;
        detected_transcript?: string;
        gemini_detected_transcript?: string;
        gemini_missing_indices?: number[];
        pause_count?: number;
        total_pause_duration?: number;
        wpm?: number;
        pause_profile?: {
            synthetic_timeline?: number;
            low_confidence_timing?: number;
            timing_confidence?: string;
        };
        fluency_components?: {
            pausing_score?: number;
            pace_score?: number;
            hesitation_score?: number;
            final_fluency_score?: number;
        };
        integrated_feedback?: {
            overall_comment: string;
            specific_suggestions: string[];
            practice_tips: string[];
            fun_challenge: string;
        };
    };
    feedback_override?: {
        integrated_feedback_text?: string;
        updated_at?: number;
        updated_by?: string;
    };
    feedback_optimization?: {
        status?: 'pending' | 'optimizing' | 'frozen' | 'final';
        version?: number;
        current_provider?: string;
        current_text?: string;
        updated_at?: number;
        last_error?: string;
        freeze_reason?: string;
    };
}

type ReportListItem = {
    id: string;
    student_name: string;
    score: number;
    display_name?: string;
    original_filename?: string;
    timestamp?: number;
};

type FeedbackPhraseCategory = 'praise' | 'issue' | 'advice' | 'encourage';
type TeacherPhraseItem = {
    id: string;
    text: string;
    category: FeedbackPhraseCategory;
    use_count?: number;
    created_at?: number;
    updated_at?: number;
    last_used_at?: number;
    builtin?: boolean;
};
type AiFeedbackSuggestion = {
    id: string;
    category: FeedbackPhraseCategory;
    label: string;
    text: string;
};

type IntonationWordView = { word: string; is_stressed: boolean; stress_correct: boolean };
type IntonationSentenceView = { sentence: string; words: IntonationWordView[]; stress_accuracy: number; tip: string };
type IntonationAnalysisView = { best_sentence?: IntonationSentenceView; problem_sentences: IntonationSentenceView[] };
type ActionNotice = {
    type: 'success' | 'error' | 'info';
    message: string;
    title?: string;
    detail?: string;
    copyValue?: string;
    copyLabel?: string;
    openValue?: string;
    openLabel?: string;
};
type DetachedExportStage = {
    stage: HTMLDivElement;
    clonedReport: HTMLDivElement;
    cleanup: () => void;
};
type CaptureTemplate = 'classic' | 'aurora' | 'card' | 'mint' | 'sunset' | 'ink' | 'imported';
type ImportedTemplateAssets = {
    name: string;
    topDataUrl: string;
    middleDataUrl: string;
    bottomDataUrl: string;
    topHeightPx: number;
    bottomHeightPx: number;
    contentPaddingPx: number;
};
type ImportedTemplateManifest = {
    name?: string;
    top_height_px?: number;
    bottom_height_px?: number;
    content_padding_px?: number;
    files?: {
        top?: string;
        middle?: string;
        bottom?: string;
    };
};
type PronunciationChipSeverity = 'high' | 'medium' | 'low';
type ReportDensityMode = 'normal' | 'sparse';

const CAPTURE_TEMPLATE_LABEL: Record<CaptureTemplate, string> = {
    classic: '经典白底',
    aurora: '柔彩渐变',
    card: '卡片海报',
    mint: '薄荷清新',
    sunset: '暖阳橙金',
    ink: '墨蓝课堂',
    imported: '导入模板',
};
const CAPTURE_TEMPLATE_STORAGE_KEY = 'score_reading.capture_template';
const PRONUNCIATION_CHIP_TONE_CLASS: Record<PronunciationChipSeverity, string> = {
    high: 'pronunciation-focus-chip-high border border-rose-200 bg-gradient-to-r from-rose-50 via-white to-amber-50',
    medium: 'pronunciation-focus-chip-medium border border-amber-200 bg-gradient-to-r from-amber-50 via-white to-yellow-50',
    low: 'pronunciation-focus-chip-low border border-sky-200 bg-gradient-to-r from-sky-50 via-white to-cyan-50',
};

const PRONUNCIATION_WORD_TONE_CLASS: Record<PronunciationChipSeverity, string> = {
    high: 'bg-rose-100 text-rose-700',
    medium: 'bg-amber-100 text-amber-700',
    low: 'bg-sky-100 text-sky-700',
};

type ReportSectionTone = 'indigo' | 'emerald' | 'amber' | 'rose' | 'slate' | 'violet';

const REPORT_SECTION_TONE_CLASS: Record<ReportSectionTone, string> = {
    indigo: 'from-indigo-400 via-blue-400 to-cyan-300',
    emerald: 'from-emerald-400 via-green-400 to-lime-300',
    amber: 'from-amber-400 via-orange-400 to-yellow-300',
    rose: 'from-rose-400 via-pink-400 to-amber-300',
    slate: 'from-slate-400 via-slate-500 to-slate-300',
    violet: 'from-violet-400 via-fuchsia-400 to-purple-300',
};

type ReportSectionHeaderProps = {
    title: string;
    tone?: ReportSectionTone;
    meta?: ReactNode;
    className?: string;
};

function ReportSectionHeader({ title, tone = 'slate', meta, className = '' }: ReportSectionHeaderProps) {
    return (
        <div className={`report-section-header mb-3 flex items-start justify-between gap-3 ${className}`.trim()}>
            <div className="min-w-0 flex items-center gap-2.5">
                <span
                    className={`report-section-header-marker mt-0.5 h-6 w-1.5 shrink-0 rounded-full bg-gradient-to-b ${REPORT_SECTION_TONE_CLASS[tone]}`}
                ></span>
                <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold tracking-[0.01em] text-slate-900">{title}</h3>
                </div>
            </div>
            {meta ? <div className="report-section-header-meta flex shrink-0 flex-wrap items-center justify-end gap-2">{meta}</div> : null}
        </div>
    );
}

type ReportSectionSubtitleProps = {
    children: ReactNode;
    className?: string;
};

function ReportSectionSubtitle({ children, className = '' }: ReportSectionSubtitleProps) {
    return (
        <div className={`report-section-subtitle text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400 ${className}`.trim()}>
            {children}
        </div>
    );
}

type ReportSectionBodyStackProps = {
    children: ReactNode;
    className?: string;
};

function ReportSectionBodyStack({ children, className = '' }: ReportSectionBodyStackProps) {
    return (
        <div className={`report-section-body-stack space-y-3 ${className}`.trim()}>
            {children}
        </div>
    );
}

function isCaptureTemplate(raw: unknown): raw is CaptureTemplate {
    if (typeof raw !== 'string') return false;
    return Object.prototype.hasOwnProperty.call(CAPTURE_TEMPLATE_LABEL, raw);
}

function readCaptureTemplateFromStorage(): CaptureTemplate {
    if (typeof window === 'undefined') return 'classic';
    try {
        const raw = window.localStorage.getItem(CAPTURE_TEMPLATE_STORAGE_KEY);
        if (isCaptureTemplate(raw) && raw !== 'imported') return raw;
    } catch {
        // ignore
    }
    return 'classic';
}

const getErrorMessage = (value: unknown, fallback: string): string => {
    if (value instanceof Error && value.message) return value.message;
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (value && typeof value === 'object' && 'message' in value) {
        const message = String((value as { message?: unknown }).message || '').trim();
        if (message) return message;
    }
    return fallback;
};

const formatActionError = (action: string, value: unknown, fallback: string): string => {
    return `${action} failed: ${getErrorMessage(value, fallback)}`;
};

function formatScoreCompact(value: number, digits = 1): string {
    const n = Number(value);
    if (!Number.isFinite(n)) return '--';
    const factor = Math.pow(10, digits);
    const rounded = Math.round(n * factor) / factor;
    if (Number.isInteger(rounded)) return String(Math.trunc(rounded));
    return rounded.toFixed(digits).replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1');
}

function formatReportTimestamp(value: string | number | undefined): string {
    if (typeof value === 'string' && value.trim()) {
        const trimmed = value.trim();
        const compactMatch = trimmed.match(/^\d{14}$/);
        if (compactMatch) {
            return `${trimmed.slice(0, 4)}-${trimmed.slice(4, 6)}-${trimmed.slice(6, 8)} ${trimmed.slice(8, 10)}:${trimmed.slice(10, 12)}`;
        }
        const d = new Date(trimmed);
        if (!Number.isNaN(d.getTime())) {
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        }
    }
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
        const d = new Date(value * 1000);
        if (!Number.isNaN(d.getTime())) {
            return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
        }
    }
    return '--';
}

function shortSubmissionId(value: string | null | undefined): string {
    const raw = String(value || '').trim();
    if (!raw) return '--';
    if (raw.length <= 12) return raw;
    return raw.slice(0, 12);
}

function selectorSubmissionId(value: string | null | undefined): string {
    const raw = String(value || '').trim();
    if (!raw) return '--';
    const parts = raw.split('_');
    if (parts.length >= 2 && parts[0] && parts[1]) {
        return `${parts[0]}_${parts[1]}`;
    }
    if (raw.length <= 20) return raw;
    return raw.slice(0, 20);
}

function parseClassNameFromReportItem(report?: Partial<ReportListItem> | null): string {
    const candidates = [
        String(report?.display_name || '').trim(),
        String(report?.original_filename || '').replace(/\.[^.]+$/, '').trim(),
        String(report?.student_name || '').trim(),
    ];
    for (const candidate of candidates) {
        const match = candidate.match(/([一二三四五六]年级\d+班)/);
        if (match?.[1]) return match[1];
    }
    return '';
}

function parseGradeNameFromClassName(className: string): string {
    const match = String(className || '').match(/([一二三四五六]年级)/);
    return match?.[1] || '';
}

function buildIntegratedFeedbackText(integrated: ReportData['engine_raw']['integrated_feedback'] | undefined): string {
    if (!integrated) return '';
    const lines: string[] = [];
    const overall = String(integrated.overall_comment || '').trim();
    if (overall) lines.push(overall);

    const suggestion = Array.isArray(integrated.specific_suggestions) && integrated.specific_suggestions.length > 0
        ? String(integrated.specific_suggestions[0] || '').trim()
        : '';
    if (suggestion) {
        const normalized = /^建议[:：]/.test(suggestion) ? suggestion : `建议：${suggestion}`;
        lines.push(normalized);
    }

    return lines.join('\n\n').trim();
}

function sanitizeExportFeedbackText(text: string): string {
    return text.replace(/^\s*\[ge\]\s*/i, '');
}

type GradeThresholds = {
    cMin: number;
    bMin: number;
    aMin: number;
    aPlusMin: number;
};

const DEFAULT_GRADE_THRESHOLDS: GradeThresholds = {
    // Default: 0-74 C, 75-84 B, 85-94 A, 95-100 A+
    cMin: 0,
    bMin: 75,
    aMin: 85,
    aPlusMin: 95,
};
const SCORE_VIEW_MODE_STORAGE_KEY = 'score_reading.score_view_mode';
const GRADE_THRESHOLDS_STORAGE_KEY = 'score_reading.grade_thresholds';
const FEEDBACK_PHRASE_CATEGORY_LABEL: Record<FeedbackPhraseCategory, string> = {
    praise: '表扬',
    issue: '问题',
    advice: '建议',
    encourage: '鼓励',
};
const FEEDBACK_PHRASE_CHIP_CLASS: Record<FeedbackPhraseCategory, string> = {
    praise: 'border-emerald-300 text-emerald-700 bg-emerald-50 hover:bg-emerald-100',
    issue: 'border-rose-300 text-rose-700 bg-rose-50 hover:bg-rose-100',
    advice: 'border-amber-300 text-amber-700 bg-amber-50 hover:bg-amber-100',
    encourage: 'border-sky-300 text-sky-700 bg-sky-50 hover:bg-sky-100',
};
const EXPORT_A4_WIDTH_PX = 1240;
const EXPORT_A4_PRINTABLE_HEIGHT_PX = Math.ceil(EXPORT_A4_WIDTH_PX * (281 / 194));
const EXPORT_PIXEL_RATIO = 2;
const BATCH_EXPORT_REQUEST_CHUNK_SIZE = 8;
const TEMPLATE_ZIP_MAX_MB = 20;
const TEMPLATE_DEFAULT_TOP_HEIGHT_PX = 220;
const TEMPLATE_DEFAULT_BOTTOM_HEIGHT_PX = 160;
const TEMPLATE_DEFAULT_CONTENT_PADDING_PX = 72;

const pickZipEntry = (zip: JSZip, names: string[]): JSZipObject | null => {
    for (const name of names) {
        const direct = zip.file(name);
        if (direct) return direct;
        const bySuffix = zip.file(new RegExp(`${name.replace('.', '\\.')}$`, 'i'));
        if (bySuffix && bySuffix.length > 0) return bySuffix[0];
    }
    return null;
};

const imageDataUrlFromZipEntry = async (entry: JSZipObject): Promise<string> => {
    const base64 = await entry.async('base64');
    const lower = entry.name.toLowerCase();
    const mime = lower.endsWith('.jpg') || lower.endsWith('.jpeg')
        ? 'image/jpeg'
        : lower.endsWith('.webp')
            ? 'image/webp'
            : 'image/png';
    return `data:${mime};base64,${base64}`;
};

const fileToDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error(`读取文件失败: ${file.name}`));
        reader.onload = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(file);
    });
};

const blobToBase64 = async (blob: Blob): Promise<string> => {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const chunkSize = 0x8000;
    let binary = '';
    for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
};

const clamp = (value: number, min: number, max: number): number => {
    return Math.min(max, Math.max(min, value));
};

const loadImageFromDataUrl = (dataUrl: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error('图片加载失败'));
        img.src = dataUrl;
    });
};

const cropImageToDataUrl = (
    image: HTMLImageElement,
    sx: number,
    sy: number,
    sw: number,
    sh: number,
): string => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(sw));
    canvas.height = Math.max(1, Math.round(sh));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context unavailable');
    ctx.drawImage(
        image,
        Math.round(sx),
        Math.round(sy),
        Math.round(sw),
        Math.round(sh),
        0,
        0,
        canvas.width,
        canvas.height,
    );
    return canvas.toDataURL('image/png');
};

type RowProfile = {
    r: number;
    g: number;
    b: number;
    edge: number;
};

const mean = (values: number[]): number => {
    if (!values.length) return 0;
    return values.reduce((sum, value) => sum + value, 0) / values.length;
};

const buildRowProfiles = (image: HTMLImageElement): { rows: RowProfile[]; sampleHeight: number; sourceHeight: number } => {
    const sourceWidth = Math.max(1, image.naturalWidth || image.width);
    const sourceHeight = Math.max(1, image.naturalHeight || image.height);
    const sampleWidth = Math.min(320, sourceWidth);
    const ratio = sampleWidth / sourceWidth;
    const sampleHeight = Math.max(240, Math.min(1800, Math.round(sourceHeight * ratio)));

    const canvas = document.createElement('canvas');
    canvas.width = sampleWidth;
    canvas.height = sampleHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas context unavailable');
    ctx.drawImage(image, 0, 0, sampleWidth, sampleHeight);

    const data = ctx.getImageData(0, 0, sampleWidth, sampleHeight).data;
    const rows: RowProfile[] = [];
    for (let y = 0; y < sampleHeight; y++) {
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let edge = 0;
        let prevR = 0;
        let prevG = 0;
        let prevB = 0;
        for (let x = 0; x < sampleWidth; x++) {
            const idx = (y * sampleWidth + x) * 4;
            const r = data[idx];
            const g = data[idx + 1];
            const b = data[idx + 2];
            sumR += r;
            sumG += g;
            sumB += b;
            if (x > 0) {
                edge += Math.abs(r - prevR) + Math.abs(g - prevG) + Math.abs(b - prevB);
            }
            prevR = r;
            prevG = g;
            prevB = b;
        }
        rows.push({
            r: sumR / sampleWidth,
            g: sumG / sampleWidth,
            b: sumB / sampleWidth,
            edge: edge / Math.max(1, (sampleWidth - 1) * 3 * 255),
        });
    }
    return { rows, sampleHeight, sourceHeight };
};

const findAutoSliceCuts = (image: HTMLImageElement): { topCutPx: number; bottomCutPx: number } => {
    const { rows, sampleHeight, sourceHeight } = buildRowProfiles(image);
    const edges = rows.map((row) => row.edge);
    const smoothEdges = edges.map((_, y) => {
        const win = [
            edges[Math.max(0, y - 2)],
            edges[Math.max(0, y - 1)],
            edges[y],
            edges[Math.min(sampleHeight - 1, y + 1)],
            edges[Math.min(sampleHeight - 1, y + 2)],
        ];
        return mean(win);
    });

    const topMin = Math.round(sampleHeight * 0.1);
    const topMax = Math.round(sampleHeight * 0.42);
    const bottomMin = Math.round(sampleHeight * 0.56);
    const bottomMax = Math.round(sampleHeight * 0.92);
    const topTarget = Math.round(sampleHeight * 0.22);
    const bottomTarget = Math.round(sampleHeight * 0.82);
    const middleTarget = Math.round(sampleHeight * 0.58);
    const minMiddle = Math.max(50, Math.round(sampleHeight * 0.26));

    let bestTop = topTarget;
    let bestBottom = bottomTarget;
    let bestScore = Number.POSITIVE_INFINITY;

    for (let top = topMin; top <= topMax; top++) {
        for (let bottom = bottomMin; bottom <= bottomMax; bottom++) {
            const middle = bottom - top;
            if (middle < minMiddle) continue;

            const a = rows[top];
            const b = rows[bottom];
            const colorDiff =
                (Math.abs(a.r - b.r) + Math.abs(a.g - b.g) + Math.abs(a.b - b.b)) / (3 * 255);
            const edgePenalty = smoothEdges[top] + smoothEdges[bottom];
            const positionPenalty =
                Math.abs(top - topTarget) / sampleHeight +
                Math.abs(bottom - bottomTarget) / sampleHeight;
            const middlePenalty = Math.abs(middle - middleTarget) / sampleHeight;
            const score = colorDiff * 0.62 + edgePenalty * 0.2 + positionPenalty * 0.1 + middlePenalty * 0.08;

            if (score < bestScore) {
                bestScore = score;
                bestTop = top;
                bestBottom = bottom;
            }
        }
    }

    const sampleToSource = (y: number) => Math.round((y / Math.max(1, sampleHeight - 1)) * Math.max(1, sourceHeight - 1));
    let topCutPx = sampleToSource(bestTop);
    let bottomCutPx = sampleToSource(bestBottom);

    const minTopPx = Math.max(80, Math.round(sourceHeight * 0.1));
    const minBottomPx = Math.max(80, Math.round(sourceHeight * 0.1));
    const minMiddlePx = Math.max(120, Math.round(sourceHeight * 0.22));

    topCutPx = clamp(topCutPx, minTopPx, sourceHeight - minBottomPx - minMiddlePx);
    bottomCutPx = clamp(bottomCutPx, topCutPx + minMiddlePx, sourceHeight - minBottomPx);

    return { topCutPx, bottomCutPx };
};

const getTemplateCaptureStyle = (
    template: CaptureTemplate,
    _importedTemplate: ImportedTemplateAssets | null,
): { backgroundColor: string; style: Record<string, string> } => {
    if (template === 'imported') {
        return {
            backgroundColor: '#ffffff',
            style: {
                background: '#ffffff',
                padding: '0px',
                borderRadius: '0px',
            },
        };
    }
    if (template === 'aurora') {
        return {
            backgroundColor: '#f4f7ff',
            style: {
                background: 'radial-gradient(90% 80% at 12% 8%, rgba(56,189,248,0.22), transparent 60%), radial-gradient(90% 80% at 92% 10%, rgba(251,113,133,0.18), transparent 58%), linear-gradient(160deg, #f8fbff 0%, #eef4ff 100%)',
                padding: '72px',
                borderRadius: '24px',
            },
        };
    }
    if (template === 'card') {
        return {
            backgroundColor: '#eef2f7',
            style: {
                background: 'linear-gradient(160deg, #f7f9fc 0%, #edf2f8 100%)',
                padding: '64px',
                borderRadius: '22px',
            },
        };
    }
    if (template === 'mint') {
        return {
            backgroundColor: '#f2fbf8',
            style: {
                background: 'radial-gradient(95% 85% at 10% 8%, rgba(45, 212, 191, 0.20), transparent 62%), radial-gradient(85% 78% at 92% 12%, rgba(16, 185, 129, 0.16), transparent 60%), linear-gradient(170deg, #f4fffb 0%, #edf8f5 100%)',
                padding: '66px',
                borderRadius: '24px',
            },
        };
    }
    if (template === 'sunset') {
        return {
            backgroundColor: '#fff7ef',
            style: {
                background: 'radial-gradient(88% 82% at 14% 10%, rgba(251, 146, 60, 0.18), transparent 60%), radial-gradient(90% 84% at 90% 12%, rgba(234, 179, 8, 0.18), transparent 62%), linear-gradient(165deg, #fff9f1 0%, #fff1de 100%)',
                padding: '66px',
                borderRadius: '24px',
            },
        };
    }
    if (template === 'ink') {
        return {
            backgroundColor: '#edf3ff',
            style: {
                background: 'radial-gradient(90% 80% at 12% 9%, rgba(37, 99, 235, 0.16), transparent 62%), radial-gradient(88% 76% at 90% 11%, rgba(30, 64, 175, 0.18), transparent 60%), linear-gradient(160deg, #f6f9ff 0%, #eaf1ff 100%)',
                padding: '66px',
                borderRadius: '24px',
            },
        };
    }
    return {
        backgroundColor: '#ffffff',
        style: {
            background: '#ffffff',
            padding: '54px',
            borderRadius: '0px',
        },
    };
};

const waitForNextFrame = async (): Promise<void> => {
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
};

function getReportDensityMode({
    readingLineCount,
    focusItemCount,
    feedbackLength,
    visibleModuleCount,
}: {
    readingLineCount: number;
    focusItemCount: number;
    feedbackLength: number;
    visibleModuleCount: number;
}): ReportDensityMode {
    const sparseSignals = [
        readingLineCount <= 5,
        focusItemCount <= 4,
        feedbackLength <= 90,
        visibleModuleCount <= 4,
    ];
    const sparseHitCount = sparseSignals.filter(Boolean).length;
    return sparseHitCount >= 3 ? 'sparse' : 'normal';
}

const createDetachedExportStage = (
    sourceNode: HTMLDivElement,
    widthPx: number,
    templateStyle: { backgroundColor: string; style: Record<string, string> },
): DetachedExportStage => {
    const stageHeightPx = EXPORT_A4_PRINTABLE_HEIGHT_PX;
    const stage = document.createElement('div');
    stage.setAttribute('data-export-stage', 'report-builder');
    Object.assign(stage.style, {
        position: 'fixed',
        left: '-20000px',
        top: '0',
        width: `${widthPx}px`,
        height: `${stageHeightPx}px`,
        minHeight: `${stageHeightPx}px`,
        margin: '0',
        padding: '0',
        zIndex: '-1',
        opacity: '1',
        pointerEvents: 'none',
        overflow: 'hidden',
        background: templateStyle.backgroundColor,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'flex-start',
    });

    const clonedReport = sourceNode.cloneNode(true) as HTMLDivElement;
    Object.assign(clonedReport.style, {
        width: `${widthPx}px`,
        maxWidth: `${widthPx}px`,
        minWidth: `${widthPx}px`,
        height: `${stageHeightPx}px`,
        minHeight: `${stageHeightPx}px`,
        margin: '0 auto',
        transform: 'none',
        boxSizing: 'border-box',
        ...templateStyle.style,
    });

    clonedReport.querySelectorAll('.export-hidden').forEach((node) => {
        if (node instanceof HTMLElement) {
            node.style.display = 'none';
        }
    });

    clonedReport.querySelectorAll('[data-export-feedback-content]').forEach((node) => {
        if (node instanceof HTMLElement) {
            node.textContent = sanitizeExportFeedbackText(node.textContent || '');
        }
    });

    const contentSurface = clonedReport.querySelector('.report-content-surface') as HTMLDivElement | null;
    if (contentSurface) {
        const verticalPaddingPx = Number.parseFloat(String(templateStyle.style.padding || '0')) * 2 || 0;
        const contentMinHeightPx = Math.max(0, stageHeightPx - verticalPaddingPx);
        Object.assign(contentSurface.style, {
            minHeight: `${contentMinHeightPx}px`,
            height: `${contentMinHeightPx}px`,
        });
    }

    stage.appendChild(clonedReport);
    document.body.appendChild(stage);

    return {
        stage,
        clonedReport,
        cleanup: () => {
            stage.remove();
        },
    };
};

function normalizeFeedbackPhraseCategory(raw: unknown): FeedbackPhraseCategory {
    const value = String(raw || '').trim().toLowerCase();
    if (value === 'issue' || value === 'advice' || value === 'encourage' || value === 'praise') return value;
    return 'praise';
}

function parseTeacherPhraseItem(raw: unknown): TeacherPhraseItem | null {
    if (!raw || typeof raw !== 'object') return null;
    const source = raw as {
        id?: unknown;
        text?: unknown;
        category?: unknown;
        use_count?: unknown;
        created_at?: unknown;
        updated_at?: unknown;
        last_used_at?: unknown;
        builtin?: unknown;
    };
    const id = String(source.id || '').trim();
    const text = String(source.text || '').trim();
    if (!id || !text) return null;
    return {
        id,
        text,
        category: normalizeFeedbackPhraseCategory(source.category),
        use_count: Number(source.use_count ?? 0),
        created_at: Number(source.created_at ?? 0),
        updated_at: Number(source.updated_at ?? 0),
        last_used_at: Number(source.last_used_at ?? 0),
        builtin: Boolean(source.builtin),
    };
}

function sortTeacherPhraseItems(items: TeacherPhraseItem[]): TeacherPhraseItem[] {
    return [...items].sort((a, b) => {
        const useDiff = Number(b.use_count || 0) - Number(a.use_count || 0);
        if (useDiff !== 0) return useDiff;
        const recentDiff = Number(b.last_used_at || 0) - Number(a.last_used_at || 0);
        if (recentDiff !== 0) return recentDiff;
        const updateDiff = Number(b.updated_at || 0) - Number(a.updated_at || 0);
        if (updateDiff !== 0) return updateDiff;
        return a.text.localeCompare(b.text);
    });
}

function readScoreViewModeFromStorage(): 'score' | 'grade' {
    if (typeof window === 'undefined') return 'score';
    try {
        return window.localStorage.getItem(SCORE_VIEW_MODE_STORAGE_KEY) === 'grade' ? 'grade' : 'score';
    } catch {
        return 'score';
    }
}

function readGradeThresholdsFromStorage(): GradeThresholds {
    if (typeof window === 'undefined') return DEFAULT_GRADE_THRESHOLDS;
    try {
        const raw = window.localStorage.getItem(GRADE_THRESHOLDS_STORAGE_KEY);
        if (!raw) return DEFAULT_GRADE_THRESHOLDS;
        const parsed = JSON.parse(raw) as Partial<GradeThresholds>;
        const normalized = normalizeGradeThresholds(parsed);
        return isLegacyDefaultThresholds(normalized) ? DEFAULT_GRADE_THRESHOLDS : normalized;
    } catch {
        return DEFAULT_GRADE_THRESHOLDS;
    }
}

function parseReportDisplayPayload(raw: unknown): { mode: 'score' | 'grade'; thresholds: GradeThresholds } {
    if (!raw || typeof raw !== 'object') {
        return {
            mode: readScoreViewModeFromStorage(),
            thresholds: readGradeThresholdsFromStorage(),
        };
    }
    const source = raw as {
        score_view_mode?: unknown;
        scoreViewMode?: unknown;
        grade_thresholds?: unknown;
        gradeThresholds?: unknown;
    };
    const mode: 'score' | 'grade' = String(source.score_view_mode ?? source.scoreViewMode ?? '').trim().toLowerCase() === 'grade'
        ? 'grade'
        : 'score';
    const thresholdRaw = (source.grade_thresholds ?? source.gradeThresholds ?? {}) as {
        c_min?: unknown;
        b_min?: unknown;
        a_min?: unknown;
        a_plus_min?: unknown;
        cMin?: unknown;
        bMin?: unknown;
        aMin?: unknown;
        aPlusMin?: unknown;
    };
    const thresholds = normalizeGradeThresholds({
        cMin: Number(thresholdRaw.c_min ?? thresholdRaw.cMin),
        bMin: Number(thresholdRaw.b_min ?? thresholdRaw.bMin),
        aMin: Number(thresholdRaw.a_min ?? thresholdRaw.aMin),
        aPlusMin: Number(thresholdRaw.a_plus_min ?? thresholdRaw.aPlusMin),
    });
    return { mode, thresholds: isLegacyDefaultThresholds(thresholds) ? DEFAULT_GRADE_THRESHOLDS : thresholds };
}

function clampInt(value: number, min: number, max: number): number {
    if (!Number.isFinite(value)) return min;
    return Math.min(max, Math.max(min, Math.round(value)));
}

function normalizeGradeThresholds(raw: Partial<GradeThresholds>): GradeThresholds {
    const cMin = clampInt(Number(raw.cMin), 0, 97);
    const bMin = clampInt(Number(raw.bMin), cMin + 1, 98);
    const aMin = clampInt(Number(raw.aMin), bMin + 1, 99);
    const aPlusMin = clampInt(Number(raw.aPlusMin), aMin + 1, 100);
    return { cMin, bMin, aMin, aPlusMin };
}

function isLegacyDefaultThresholds(thresholds: GradeThresholds): boolean {
    return thresholds.cMin === 61 && thresholds.bMin === 71 && thresholds.aMin === 81 && thresholds.aPlusMin === 86;
}

function getGradeInfo(score: number, thresholds: GradeThresholds): { label: string; color: string } {
    const n = Number(score);
    if (!Number.isFinite(n)) return { label: '--', color: '#6B7280' };
    if (n >= thresholds.aPlusMin) return { label: 'A+', color: '#A855F7' };
    if (n >= thresholds.aMin) return { label: 'A', color: '#22C55E' };
    if (n >= thresholds.bMin) return { label: 'B', color: '#3B82F6' };
    return { label: 'C', color: '#F59E0B' };
}

function isLowConfidenceTimeline(words: ReportData['alignment']['words']): boolean {
    if (!Array.isArray(words) || words.length < 7) return false;
    const gaps: number[] = [];
    for (let i = 0; i < words.length - 1; i += 1) {
        const left = Number(words[i]?.end);
        const right = Number(words[i + 1]?.start);
        if (!Number.isFinite(left) || !Number.isFinite(right)) continue;
        gaps.push(Math.max(0, right - left));
    }
    if (gaps.length < 6) return false;
    const sorted = [...gaps].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    const near = gaps.filter((g) => Math.abs(g - median) <= 0.02).length / Math.max(1, gaps.length);
    const mean = gaps.reduce((s, g) => s + g, 0) / gaps.length;
    const variance = gaps.reduce((s, g) => s + (g - mean) * (g - mean), 0) / Math.max(1, gaps.length);
    const std = Math.sqrt(variance);
    if (median >= 0.07 && median <= 0.16 && near >= 0.65) return true;
    if (median <= 0.20 && std <= 0.02 && near >= 0.55) return true;
    return false;
}

function inferExpectedStress(wordText: string): boolean {
    const token = String(wordText || '').toLowerCase().replace(/[^a-z']/g, '');
    if (!token) return false;
    const functionWords = new Set([
        'a', 'an', 'the', 'of', 'in', 'on', 'at', 'to', 'for', 'with', 'by',
        'is', 'are', 'am', 'was', 'were', 'be', 'been', 'being',
        'and', 'or', 'but', 'so', 'if', 'as', 'than', 'that', 'this', 'these', 'those',
        'i', 'you', 'he', 'she', 'it', 'we', 'they', 'me', 'him', 'her', 'us', 'them',
        'my', 'your', 'his', 'its', 'our', 'their',
        'do', 'does', 'did', 'can', 'could', 'will', 'would', 'shall', 'should',
        'have', 'has', 'had', 'not', 'no', 'yes', 'oh', 'too',
    ]);
    return !functionWords.has(token);
}

function normalizeDisplayWord(rawText: string): string {
    const raw = String(rawText || '');
    if (!raw) return '';
    return raw
        .replace(/([A-Za-z'])([,.;:!?]+)(?=[A-Za-z'])/g, '$1 ')
        .replace(/\s+/g, ' ')
        .trim();
}

function isMergedPunctuationToken(rawText: string): boolean {
    const raw = String(rawText || '');
    if (!raw) return false;
    return /[A-Za-z'][,.;:!?]+[A-Za-z']/.test(raw);
}

function normalizeWordToken(rawText: string): string {
    return String(rawText || '').toLowerCase().replace(/[^a-z']/g, '');
}

function extractNormalizedWordTokens(rawText: string): string[] {
    const matches = String(rawText || '').match(/[A-Za-z']+/g) || [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const token of matches) {
        const normalized = normalizeWordToken(token);
        if (!normalized || seen.has(normalized)) continue;
        seen.add(normalized);
        out.push(normalized);
    }
    return out;
}

function normalizePhonemeToken(rawText: string): string {
    return String(rawText || '')
        .trim()
        .replace(/^\/+|\/+$/g, '')
        .replace(/[0-2]$/g, '')
        .toUpperCase();
}

function buildScriptAnchoredWords(
    scriptText: string,
    words: ReportData['alignment']['words'],
    missingIndices: number[] = []
): ReportData['alignment']['words'] {
    const scriptTokens = String(scriptText || '').match(/[A-Za-z']+/g) || [];
    if (!scriptTokens.length) return words;
    const missingSet = new Set<number>();
    missingIndices.forEach((raw) => {
        const idx = Number(raw);
        if (Number.isInteger(idx) && idx >= 0 && idx < scriptTokens.length) {
            missingSet.add(idx);
        }
    });

    const normalizedWords = words.map((w) => normalizeWordToken(w.word));
    const used = new Set<number>();
    let cursor = 0;

    return scriptTokens.map((token, sIdx) => {
        const norm = normalizeWordToken(token);
        let match = -1;
        for (let j = cursor; j < normalizedWords.length; j += 1) {
            if (used.has(j)) continue;
            if (normalizedWords[j] === norm) {
                match = j;
                break;
            }
            if (j - cursor > 6) break;
        }
        if (match < 0 && sIdx < words.length && !used.has(sIdx)) {
            match = sIdx;
        }

        if (match >= 0) {
            used.add(match);
            cursor = Math.max(cursor, match + 1);
            const base = words[match];
            if (missingSet.has(sIdx)) {
                return { ...base, word: token, tag: 'missing', score: 0 };
            }
            return { ...base, word: token };
        }

        if (missingSet.has(sIdx)) {
            return { word: token, tag: 'missing', score: 0 };
        }
        return { word: token, tag: 'ok', score: 100 };
    });
}

function quantile(values: number[], q: number): number {
    if (!Array.isArray(values) || values.length === 0) return 0;
    const sorted = [...values].sort((a, b) => a - b);
    const pos = Math.max(0, Math.min(sorted.length - 1, Math.round((sorted.length - 1) * q)));
    return sorted[pos];
}

function splitIntonationSentences(words: ReportData['alignment']['words']): ReportData['alignment']['words'][] {
    const chunks: ReportData['alignment']['words'][] = [];
    let current: ReportData['alignment']['words'] = [];
    words.forEach((w, idx) => {
        current.push(w);
        const pauseDuration = Number(w.pause?.duration || 0);
        const shouldCut = pauseDuration >= 0.38 || current.length >= 16 || idx === words.length - 1;
        if (shouldCut) {
            if (current.length >= 4) chunks.push(current);
            current = [];
        }
    });
    if (!chunks.length && words.length) chunks.push(words);
    return chunks;
}

function deriveIntonationFallback(words: ReportData['alignment']['words']): IntonationAnalysisView | null {
    if (!Array.isArray(words) || words.length < 4) return null;

    const sentenceChunks = splitIntonationSentences(words);
    if (!sentenceChunks.length) return null;

    const evaluated = sentenceChunks.map((chunk) => {
        const stressValues = chunk.map((w) => {
            const stress = Number(w.stress ?? 0);
            const score = Number(w.score ?? 0);
            return stress > 0.01 ? Math.max(0, Math.min(1, stress)) : Math.max(0, Math.min(1, score / 100));
        });
        const cutoff = Math.max(0.56, Math.min(0.82, quantile(stressValues, 0.68)));

        let stressTargets = 0;
        let stressCorrect = 0;
        const issueWords: string[] = [];
        const tokenViews: IntonationWordView[] = chunk.map((w, idx) => {
            const expected = Number.isFinite(Number(w.expected_stress))
                ? Number(w.expected_stress) >= 0.62
                : inferExpectedStress(w.word);
            const tag = String(w.tag || '').toLowerCase();
            const blocked = tag === 'missing' || tag === 'poor';
            const actual = (stressValues[idx] || 0) >= cutoff;
            if (expected) {
                stressTargets += 1;
                const ok = actual && !blocked;
                if (ok) stressCorrect += 1;
                if (!ok) issueWords.push(w.word);
                return { word: w.word, is_stressed: true, stress_correct: ok };
            }
            const overStress = actual && !blocked;
            if (overStress) issueWords.push(w.word);
            return { word: w.word, is_stressed: false, stress_correct: !overStress };
        });

        const accuracy = stressTargets > 0 ? Math.round((stressCorrect / stressTargets) * 100) : 0;
        return {
            sentence: chunk.map((w) => w.word).join(' '),
            words: tokenViews,
            stress_accuracy: accuracy,
            issueWords: [...new Set(issueWords)].slice(0, 3),
        };
    });

    const sorted = [...evaluated].sort((a, b) => b.stress_accuracy - a.stress_accuracy);
    const best = sorted[0];
    const worst = [...evaluated].sort((a, b) => a.stress_accuracy - b.stress_accuracy)[0];
    if (!best || !worst) return null;

    const bestSentence: IntonationSentenceView = {
        sentence: best.sentence,
        words: best.words,
        stress_accuracy: best.stress_accuracy,
        tip: '这句关键词比较突出，重弱分布较自然。继续保持这个节奏。',
    };

    const issueText = worst.issueWords.length
        ? `重点改进：${worst.issueWords.join(' / ')}`
        : '重点改进：加强重弱对比。';
    const worstSentence: IntonationSentenceView = {
        sentence: worst.sentence,
        words: worst.words,
        stress_accuracy: worst.stress_accuracy,
        tip: `${issueText} 做法：让关键词更突出，连接词更轻一些。`,
    };

    return {
        best_sentence: bestSentence,
        problem_sentences: [worstSentence],
    };
}

export default function ReportBuilder() {
    const REQUEST_TIMEOUT_MS = 15000;
    const [searchParams] = useSearchParams();
    const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
    const [reportData, setReportData] = useState<ReportData | null>(null);
    const [reports, setReports] = useState<ReportListItem[]>([]);
    const [selectedModules, setSelectedModules] = useState<string[]>(
        AVAILABLE_MODULES.filter(m => m.isDefault).map(m => m.id)
    );
    const [draggedModule, setDraggedModule] = useState<string | null>(null);
    const [isCapturing, setIsCapturing] = useState(false);
    const [singleExportStatus, setSingleExportStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
    const [localSaveStatus, setLocalSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
    const [captureTemplate, setCaptureTemplate] = useState<CaptureTemplate>(() => readCaptureTemplateFromStorage());
    const [importedTemplate, setImportedTemplate] = useState<ImportedTemplateAssets | null>(null);
    const [scoreViewMode, setScoreViewMode] = useState<'score' | 'grade'>(() => readScoreViewModeFromStorage());
    const [gradeThresholds, setGradeThresholds] = useState<GradeThresholds>(() => readGradeThresholdsFromStorage());

    // 鎵归噺鐢熸垚鐩稿叧鐘舵€?
    const [selectedReportIds, setSelectedReportIds] = useState<Set<string>>(new Set());
    const [batchExportScope, setBatchExportScope] = useState<'all' | 'grade' | 'class'>('all');
    const [selectedExportGrade, setSelectedExportGrade] = useState('');
    const [selectedExportClass, setSelectedExportClass] = useState('');
    const [batchProgress, setBatchProgress] = useState({ current: 0, total: 0, name: '' });
    const [batchExportStatus, setBatchExportStatus] = useState<'idle' | 'saving' | 'saved' | 'partial' | 'error'>('idle');
    const [batchExportSavedCount, setBatchExportSavedCount] = useState(0);
    const [actionNotice, setActionNotice] = useState<ActionNotice | null>(null);
    const [noticeCopyState, setNoticeCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');
    const [noticeOpenState, setNoticeOpenState] = useState<'idle' | 'opening' | 'opened' | 'failed'>('idle');
    const [isEditingFeedback, setIsEditingFeedback] = useState(false);
    const [feedbackDraft, setFeedbackDraft] = useState('');
    const [isSavingFeedback, setIsSavingFeedback] = useState(false);
    const [teacherPhrases, setTeacherPhrases] = useState<TeacherPhraseItem[]>([]);
    const [isLoadingTeacherPhrases, setIsLoadingTeacherPhrases] = useState(false);
    const [isAddingTeacherPhrase, setIsAddingTeacherPhrase] = useState(false);
    const [isDeletingTeacherPhraseId, setIsDeletingTeacherPhraseId] = useState('');
    const [newTeacherPhraseText, setNewTeacherPhraseText] = useState('');
    const [newTeacherPhraseCategory, setNewTeacherPhraseCategory] = useState<FeedbackPhraseCategory>('praise');

    const reportRef = useRef<HTMLDivElement>(null);
    const reportBodyRef = useRef<HTMLDivElement | null>(null);
    const templateZipInputRef = useRef<HTMLInputElement>(null);
    const templateImageInputRef = useRef<HTMLInputElement>(null);
    const templateSingleImageInputRef = useRef<HTMLInputElement>(null);
    const feedbackEditorRef = useRef<HTMLTextAreaElement>(null);
    const [measuredContentFillRatio, setMeasuredContentFillRatio] = useState<number | null>(null);
    const fetchWithTimeout = useCallback(async (
        input: RequestInfo | URL,
        init?: RequestInit,
        timeoutMs: number = REQUEST_TIMEOUT_MS
    ): Promise<Response> => {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), timeoutMs);
        try {
            return await fetch(input, {
                ...(init || {}),
                signal: controller.signal,
            });
        } catch (err: unknown) {
            const errorName = err && typeof err === 'object' && 'name' in err
                ? String((err as { name?: unknown }).name || '')
                : '';
            if (errorName === 'AbortError') {
                throw new Error('Request timeout');
            }
            throw err;
        } finally {
            window.clearTimeout(timer);
        }
    }, [REQUEST_TIMEOUT_MS]);

    const reportsWithClassMeta = useMemo(() => (
        reports.map((report) => {
            const class_name = parseClassNameFromReportItem(report);
            const grade_name = parseGradeNameFromClassName(class_name);
            return { ...report, class_name, grade_name };
        })
    ), [reports]);

    const availableGrades = useMemo(() => (
        Array.from(new Set(reportsWithClassMeta.map((report) => report.grade_name).filter(Boolean))).sort()
    ), [reportsWithClassMeta]);

    const availableClasses = useMemo(() => (
        Array.from(new Set(reportsWithClassMeta.map((report) => report.class_name).filter(Boolean))).sort()
    ), [reportsWithClassMeta]);

    const batchExportTargetReports = useMemo(() => {
        if (batchExportScope === 'grade') {
            return reportsWithClassMeta
                .filter((report) => report.grade_name && report.grade_name === selectedExportGrade);
        }
        if (batchExportScope === 'class') {
            return reportsWithClassMeta
                .filter((report) => report.class_name && report.class_name === selectedExportClass);
        }
        return reportsWithClassMeta;
    }, [batchExportScope, reportsWithClassMeta, selectedExportClass, selectedExportGrade]);

    const batchExportTargetIds = useMemo(() => (
        batchExportTargetReports.map((report) => report.id)
    ), [batchExportTargetReports]);

    const batchExportScopeSummary = useMemo(() => {
        if (batchExportScope === 'grade') {
            const classCount = new Set(
                batchExportTargetReports.map((report) => report.class_name).filter(Boolean),
            ).size;
            if (!selectedExportGrade) return '按年级';
            return classCount > 0 ? `${selectedExportGrade}（${classCount}个班）` : selectedExportGrade;
        }
        if (batchExportScope === 'class') {
            return selectedExportClass || '按班级';
        }
        return '全部';
    }, [batchExportScope, batchExportTargetReports, selectedExportClass, selectedExportGrade]);

    const lowConfidenceTimeline = useMemo(() => {
        if (!reportData) return false;
        const profile = reportData.engine_raw?.pause_profile;
        if (profile) {
            if (Number(profile.synthetic_timeline || 0) >= 0.5) return true;
            if (Number(profile.low_confidence_timing || 0) >= 0.5) return true;
            if (String(profile.timing_confidence || '').toLowerCase() === 'low') return true;
        }
        return isLowConfidenceTimeline(reportData.alignment?.words || []);
    }, [reportData]);

    const displayWords = useMemo(() => {
        const words = reportData?.alignment?.words || [];
        if (!lowConfidenceTimeline) return words;
        return words.map((w) => {
            if (!w.pause || w.pause.type !== 'missed') return w;
            return { ...w, pause: { ...w.pause, type: 'optional' as const } };
        });
    }, [reportData, lowConfidenceTimeline]);

    const syncScoreDisplaySettings = useCallback(async () => {
        try {
            const controller = new AbortController();
            const timer = window.setTimeout(() => controller.abort(), 6000);
            try {
                const res = await fetch(`${API_HOST}/api/report-display`, { signal: controller.signal });
                if (res.ok) {
                    const data = await res.json();
                    const parsed = parseReportDisplayPayload((data as { report_display?: unknown }).report_display);
                    setScoreViewMode(parsed.mode);
                    setGradeThresholds(parsed.thresholds);
                    try {
                        window.localStorage.setItem(SCORE_VIEW_MODE_STORAGE_KEY, parsed.mode);
                        window.localStorage.setItem(GRADE_THRESHOLDS_STORAGE_KEY, JSON.stringify(parsed.thresholds));
                    } catch {
                        // Storage write is optional; backend config is the source of truth.
                    }
                    return;
                }
            } finally {
                window.clearTimeout(timer);
            }
        } catch {
            // Fallback to local storage if backend is temporarily unavailable.
        }
        setScoreViewMode(readScoreViewModeFromStorage());
        setGradeThresholds(readGradeThresholdsFromStorage());
    }, []);

    useEffect(() => {
        void syncScoreDisplaySettings();
        const handleStorage = (event: StorageEvent) => {
            if (!event.key || event.key === SCORE_VIEW_MODE_STORAGE_KEY || event.key === GRADE_THRESHOLDS_STORAGE_KEY) {
                void syncScoreDisplaySettings();
            }
        };
        const handlePreferencesUpdated = () => {
            void syncScoreDisplaySettings();
        };
        window.addEventListener('storage', handleStorage);
        window.addEventListener('score-report-settings-updated', handlePreferencesUpdated);
        return () => {
            window.removeEventListener('storage', handleStorage);
            window.removeEventListener('score-report-settings-updated', handlePreferencesUpdated);
        };
    }, [syncScoreDisplaySettings]);

    useEffect(() => {
        if (!selectedReportId) return;
        void syncScoreDisplaySettings();
    }, [selectedReportId, syncScoreDisplaySettings]);

    useEffect(() => {
        if (captureTemplate === 'imported' && !importedTemplate) {
            setCaptureTemplate(readCaptureTemplateFromStorage());
            return;
        }
        if (captureTemplate === 'imported') return;
        try {
            window.localStorage.setItem(CAPTURE_TEMPLATE_STORAGE_KEY, captureTemplate);
        } catch {
            // ignore
        }
    }, [captureTemplate, importedTemplate]);

    const readingDisplayWords = useMemo(() => {
        const serverReadingWords = (reportData as ReportData & { reading_words?: ReportData['alignment']['words'] })?.reading_words;
        if (Array.isArray(serverReadingWords) && serverReadingWords.length > 0) {
            return serverReadingWords;
        }
        const scriptText = String(reportData?.script_text || '');
        const missingIndices = Array.isArray(reportData?.analysis?.missing_indices) ? reportData.analysis.missing_indices : [];
        return buildScriptAnchoredWords(scriptText, displayWords, missingIndices);
    }, [reportData, displayWords]);

    const completenessDisplayScore = useMemo(() => {
        const score = Number(reportData?.scores?.completeness_100);
        if (Number.isFinite(score)) {
            return score;
        }
        const coverage = Number(reportData?.analysis?.completeness?.coverage);
        return Number.isFinite(coverage) ? coverage : 0;
    }, [reportData]);

    const completenessScriptMap = useMemo(() => {
        const scriptText = String(reportData?.script_text || '');
        const missingIndices = Array.isArray(reportData?.analysis?.missing_indices) ? reportData.analysis.missing_indices : [];
        if (!scriptText.trim()) return [] as Array<{ word: string; missing: boolean }>;

        const scriptTokens = scriptText.match(/[A-Za-z']+/g) || [];

        const missingIndexSet = new Set<number>();
        missingIndices.forEach((raw) => {
            const idx = Number(raw);
            if (Number.isInteger(idx) && idx >= 0 && idx < scriptTokens.length) {
                missingIndexSet.add(idx);
            }
        });

        return scriptTokens.map((word, idx) => ({ word, missing: missingIndexSet.has(idx) }));
    }, [reportData]);

    const feedbackSourceTag = useMemo(() => {
        const rawTag = String(reportData?.engine_raw?.feedback_source_tag || '').trim().toLowerCase();
        if (rawTag === 'db' || rawTag === 'ge' || rawTag === 'az') return rawTag;
        const source = String(reportData?.engine_raw?.source || '').toLowerCase();
        const annotationSource = String(reportData?.engine_raw?.annotation_source || '').toLowerCase();
        if (source.includes('gemini')) return 'ge';
        if (source.includes('azure')) return annotationSource === 'gemini' ? 'ge' : 'az';
        return '';
    }, [reportData]);

    const baseIntegratedFeedbackText = useMemo(
        () => buildIntegratedFeedbackText(reportData?.engine_raw?.integrated_feedback),
        [reportData],
    );

    const activeIntegratedFeedbackText = useMemo(() => {
        const overrideText = String(reportData?.feedback_override?.integrated_feedback_text || '').trim();
        return overrideText || baseIntegratedFeedbackText;
    }, [reportData, baseIntegratedFeedbackText]);

    const feedbackStatusHint = useMemo(
        () => getFeedbackStatusHint({
            feedbackSourceTag,
            feedbackOptimization: reportData?.feedback_optimization,
        }),
        [feedbackSourceTag, reportData?.feedback_optimization],
    );

    const hasFeedbackOverride = useMemo(
        () => String(reportData?.feedback_override?.integrated_feedback_text || '').trim().length > 0,
        [reportData],
    );

    const feedbackOverrideUpdatedAt = useMemo(() => {
        const ts = Number(reportData?.feedback_override?.updated_at || 0);
        return Number.isFinite(ts) && ts > 0 ? ts : 0;
    }, [reportData]);

    const aiFeedbackSuggestions = useMemo<AiFeedbackSuggestion[]>(() => {
        const focusWordRaw = reportData?.analysis?.weak_words?.[0];
        const focusWord = String(focusWordRaw || '').trim();
        const coreWord = focusWord || '目标单词';
        return [
            {
                id: 'ai_praise_fact',
                category: 'praise' as const,
                label: '事实表扬',
                text: '这次朗读语气自然，整体节奏比较稳定。',
            },
            {
                id: 'ai_issue_focus',
                category: 'issue' as const,
                label: '关键问题',
                text: `最核心需要改进的是“${coreWord}”。`,
            },
            {
                id: 'ai_advice_drill',
                category: 'advice' as const,
                label: '针对性建议',
                text: `建议：把“${coreWord}”慢读3遍，再放回原句连读3遍，每次录音回听自检。`,
            },
        ];
    }, [reportData]);

    const teacherPhraseSuggestions = useMemo(() => {
        const seen = new Set<string>(aiFeedbackSuggestions.map((row) => row.text.trim().toLowerCase()));
        return teacherPhrases.filter((row) => {
            const key = row.text.trim().toLowerCase();
            if (!key || seen.has(key)) return false;
            seen.add(key);
            return true;
        });
    }, [aiFeedbackSuggestions, teacherPhrases]);

    const isAzureSource = useMemo(() => {
        const source = String(reportData?.engine_raw?.source || '').toLowerCase();
        return source.includes('azure');
    }, [reportData]);

    const focusWordPhonemePairs = useMemo(() => {
        const focusWords = Array.isArray(reportData?.analysis?.weak_words)
            ? reportData.analysis.weak_words.slice(0, 8)
            : [];
        const phonemeRows = Array.isArray(reportData?.alignment?.phonemes)
            ? reportData.alignment.phonemes
            : [];
        const okThreshold = 85;
        const mediumThreshold = 70;

        return focusWords
            .map((rawWord) => {
                const word = String(rawWord || '').trim();
                const focusTokens = new Set(extractNormalizedWordTokens(word));
                const seenPhonemes = new Set<string>();
                const matchedRows = phonemeRows
                    .filter((row) => {
                        const inWordTokens = extractNormalizedWordTokens(row?.in_word || '');
                        return inWordTokens.some((token) => focusTokens.has(token));
                    })
                    .sort((left, right) => Number(left?.score ?? 999) - Number(right?.score ?? 999));

                const phonemes = matchedRows
                    .flatMap((row) => {
                        const token = normalizePhonemeToken(row?.phoneme || '');
                        const tag = String(row?.tag || '').trim().toLowerCase();
                        const score = Number(row?.score ?? 0);
                        if (!token || seenPhonemes.has(token)) return [];
                        if (tag === 'ok' && Number.isFinite(score) && score >= okThreshold) return [];
                        seenPhonemes.add(token);
                        return [token];
                    })
                    .slice(0, 3);

                const weakestScore = matchedRows.reduce((min, row) => {
                    const score = Number(row?.score ?? 999);
                    return Number.isFinite(score) ? Math.min(min, score) : min;
                }, 999);
                const severity: PronunciationChipSeverity = !Number.isFinite(weakestScore) || weakestScore >= okThreshold
                    ? 'low'
                    : weakestScore >= mediumThreshold
                        ? 'medium'
                        : 'high';

                return { word, phonemes, severity };
            })
            .filter((item) => item.word);
    }, [reportData]);
    const heuristicReportDensityMode = useMemo<ReportDensityMode>(() => {
        const readingText = String(reportData?.script_text || reportData?.engine_raw?.detected_transcript || '').trim();
        const readingLineCount = readingText
            ? readingText.split(/\r?\n+/).map((line) => line.trim()).filter(Boolean).length
            : Math.max(1, Math.ceil((reportData?.alignment?.words?.length || 0) / 12));
        const focusItemCount = focusWordPhonemePairs.length;
        const feedbackLength = String(activeIntegratedFeedbackText || '').replace(/\s+/g, '').length;
        return getReportDensityMode({
            readingLineCount,
            focusItemCount,
            feedbackLength,
            visibleModuleCount: selectedModules.length,
        });
    }, [activeIntegratedFeedbackText, focusWordPhonemePairs.length, reportData?.alignment?.words?.length, reportData?.engine_raw?.detected_transcript, reportData?.script_text, selectedModules.length]);
    useLayoutEffect(() => {
        if (!reportData || !reportRef.current || !reportBodyRef.current) {
            setMeasuredContentFillRatio(null);
            return;
        }
        let rafId = requestAnimationFrame(() => {
            if (!reportRef.current || !reportBodyRef.current) return;
            const printableHeightPx = reportRef.current.clientWidth * (281 / 194);
            const contentHeightPx = reportBodyRef.current.scrollHeight;
            if (!printableHeightPx || !contentHeightPx) {
                setMeasuredContentFillRatio(null);
                return;
            }
            setMeasuredContentFillRatio(contentHeightPx / printableHeightPx);
        });
        return () => cancelAnimationFrame(rafId);
    }, [activeIntegratedFeedbackText, captureTemplate, focusWordPhonemePairs.length, importedTemplate?.contentPaddingPx, reportData, selectedModules]);
    const reportDensityMode = useMemo<ReportDensityMode>(() => {
        if (measuredContentFillRatio !== null && measuredContentFillRatio < 0.93) return 'sparse';
        return heuristicReportDensityMode;
    }, [heuristicReportDensityMode, measuredContentFillRatio]);
    const isDefaultExportLayout = useMemo(
        () =>
            selectedModules.length === DEFAULT_EXPORT_MODULE_IDS.length &&
            selectedModules.every((moduleId) => DEFAULT_EXPORT_MODULE_IDS.includes(moduleId)),
        [selectedModules],
    );
    const reportBodySpacingClass = reportDensityMode === 'sparse' ? 'space-y-6' : 'space-y-4';
    const defaultExportSurfaceClass = isDefaultExportLayout ? 'default-export-surface min-h-full pb-2' : '';
    const defaultExportBodySpacingClass = isDefaultExportLayout ? 'default-export-body space-y-8' : reportBodySpacingClass;
    const reportHeaderPaddingClass = reportDensityMode === 'sparse' ? 'pb-5' : 'pb-3';
    const reportHeaderTitleClass = reportDensityMode === 'sparse' ? 'text-[24px]' : 'text-xl';
    const reportHeaderMetaClass = reportDensityMode === 'sparse' ? 'mt-2 text-[15px]' : 'mt-1 text-sm';
    const scoreOverviewSectionClass = reportDensityMode === 'sparse' ? 'min-h-[248px]' : '';
    const scoreOverviewShellClass = reportDensityMode === 'sparse' ? 'gap-5 print:gap-4' : 'gap-3 print:gap-2';
    const scoreOverviewCardClass = reportDensityMode === 'sparse' ? 'rounded-[18px] px-4 py-3.5' : 'rounded-xl px-3 py-2.5';
    const scoreOverviewCoreClass = reportDensityMode === 'sparse' ? 'h-[164px] w-[164px] print:h-[150px] print:w-[150px]' : 'h-32 w-32 print:h-28 print:w-28';
    const defaultExportOverviewSectionClass = isDefaultExportLayout ? 'default-export-score-overview min-h-[300px] px-5.5 py-5.5' : '';
    const defaultExportOverviewShellClass = isDefaultExportLayout ? 'gap-8 print:gap-6' : scoreOverviewShellClass;
    const defaultExportOverviewCardClass = isDefaultExportLayout ? 'rounded-[24px] px-5 py-5.5' : scoreOverviewCardClass;
    const defaultExportOverviewCoreClass = isDefaultExportLayout ? 'h-[198px] w-[198px] print:h-[184px] print:w-[184px]' : scoreOverviewCoreClass;
    const defaultExportOverviewLabelClass = isDefaultExportLayout ? 'text-[12px] tracking-[0.12em]' : 'text-[11px] tracking-wide';
    const defaultExportOverviewMetricScoreClass = isDefaultExportLayout ? 'mt-1.5 text-[22px] print:text-[20px]' : 'mt-1 text-lg print:text-base';
    const defaultExportOverallScoreClass = isDefaultExportLayout
        ? (scoreViewMode === 'grade' ? 'text-[34px] print:text-[30px]' : 'text-[44px] print:text-[38px]')
        : (scoreViewMode === 'grade' ? 'text-2xl' : 'text-3xl');
    const defaultExportOverallLabelClass = isDefaultExportLayout
        ? 'text-[11px] font-medium leading-none tracking-[0.06em] text-gray-500 whitespace-nowrap'
        : 'text-[10px] font-medium leading-none tracking-normal text-gray-500 whitespace-nowrap';
    const readingSectionClass = reportDensityMode === 'sparse' ? 'min-h-[210px]' : '';
    const readingTextClass = reportDensityMode === 'sparse' ? 'text-[15px] leading-[2.15]' : 'text-sm leading-loose';
    const defaultExportReadingSectionClass = isDefaultExportLayout ? 'default-export-reading min-h-[452px] px-6.5 py-6.5' : '';
    const defaultExportReadingTextClass = isDefaultExportLayout ? 'text-[19px] leading-[2.38]' : readingTextClass;
    const pronunciationChipWrapClass = reportDensityMode === 'sparse' ? 'mt-3 gap-2.5' : 'mt-1 gap-1.5';
    const pronunciationChipItemClass = reportDensityMode === 'sparse' ? 'gap-2 rounded-full px-4 py-2.5' : 'gap-1.5 rounded-full px-3 py-1.5';
    const defaultExportPronunciationSectionClass = isDefaultExportLayout ? 'default-export-pronunciation px-5.5 py-5' : '';
    const defaultExportPronunciationWrapClass = isDefaultExportLayout ? 'mt-2.5 gap-3' : pronunciationChipWrapClass;
    const defaultExportPronunciationItemClass = isDefaultExportLayout ? 'gap-2 rounded-full px-4.5 py-2.5' : pronunciationChipItemClass;
    const feedbackSectionClass = reportDensityMode === 'sparse' ? 'min-h-[190px] flex flex-col justify-between' : '';
    const feedbackBodyStackClass = reportDensityMode === 'sparse' ? 'space-y-4' : 'space-y-2.5';
    const feedbackTextClass = reportDensityMode === 'sparse'
        ? 'rounded-[16px] border border-gray-100 bg-white/80 px-4.5 py-3.5 text-[16px] leading-8 text-gray-700 whitespace-pre-line'
        : 'text-sm text-gray-700 whitespace-pre-line';
    const defaultExportFeedbackSectionClass = isDefaultExportLayout ? 'default-export-feedback min-h-[372px] px-6.5 py-6.5' : '';
    const defaultExportFeedbackBodyStackClass = isDefaultExportLayout ? 'space-y-3.5' : feedbackBodyStackClass;
    const defaultExportFeedbackTextClass = isDefaultExportLayout
        ? 'rounded-[18px] border border-gray-100 bg-white/85 px-6 py-5.5 text-[19px] leading-[2.26] text-gray-700 whitespace-pre-line'
        : feedbackTextClass;
    const selectedReportSummary = useMemo(() => {
        if (!selectedReportId) return null;
        return reports.find((item) => item.id === selectedReportId) || null;
    }, [reports, selectedReportId]);
    const mode = searchParams.get('mode') === 'push' ? 'push' : 'export';
    const isPushMode = mode === 'push';
    const isExportMode = mode === 'export';
    const reportCenterMode = isPushMode
        ? {
            title: '企业微信推送',
            summary: '从首页进入企业微信推送时，先选中目标报告，再继续后续分享与家校触达。',
            helper: '当前模式会把报告中心作为企业微信推送入口，同时保留报告导出能力。',
        }
        : isExportMode ? {
            title: '报告导出',
            summary: '从首页进入报告导出时，先选中报告，再执行单张导出、批量导出或打印。',
            helper: '当前模式会优先强调报告导出，同时保留企业微信推送入口的兼容承接。',
        } : {
            title: '报告中心',
            summary: '请先选中目标报告，再执行导出、打印或后续推送。',
            helper: '当前模式未指定，将按默认报告中心流程展示。',
        };
    const loadTeacherPhrases = useCallback(async (silent = true) => {
        setIsLoadingTeacherPhrases(true);
        try {
            const res = await fetchWithTimeout(`${API_HOST}/api/teacher-phrases`, undefined, 10000);
            const payload = await res.json().catch(() => ({}));
            if (!res.ok) {
                const detail = String((payload as { detail?: unknown }).detail || `HTTP ${res.status}`);
                throw new Error(detail);
            }
            const itemsRaw = (payload as { items?: unknown }).items;
            const items = Array.isArray(itemsRaw)
                ? itemsRaw.map(parseTeacherPhraseItem).filter((row): row is TeacherPhraseItem => Boolean(row))
                : [];
            setTeacherPhrases(sortTeacherPhraseItems(items));
        } catch (err) {
            if (!silent) {
                setActionNotice({
                    type: 'error',
                    message: formatActionError('Load teacher phrase bank', err, 'Unknown error'),
                });
            }
            console.error('Failed to load teacher phrase bank:', err);
        } finally {
            setIsLoadingTeacherPhrases(false);
        }
    }, [fetchWithTimeout]);

    useEffect(() => {
        void loadTeacherPhrases(true);
    }, [loadTeacherPhrases]);

    useEffect(() => {
        let cancelled = false;
        const loadReports = async () => {
            try {
                const res = await fetchWithTimeout(`${API_HOST}/api/reports`);
                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}`);
                }
                const data = await res.json();
                if (cancelled) return;
                const rows = Array.isArray(data) ? data : (Array.isArray(data?.items) ? data.items : []);
                setReports(rows as ReportListItem[]);
            } catch (err) {
                if (cancelled) return;
                console.error('Failed to load report list:', err);
                setActionNotice({
                    type: 'error',
                    message: formatActionError('Load report list', err, 'Unknown error'),
                });
            }
        };
        void loadReports();
        return () => {
            cancelled = true;
        };
    }, [fetchWithTimeout]);

    const fetchReportDataById = useCallback(async (reportId: string): Promise<ReportData> => {
        const res = await fetchWithTimeout(`${API_HOST}/api/reports/${reportId}/data`);
        if (!res.ok) {
            throw new Error(`HTTP ${res.status}`);
        }
        return await res.json() as ReportData;
    }, [fetchWithTimeout]);

    const freezeReportFeedback = useCallback(async (reportId: string) => {
        const res = await fetchWithTimeout(
            `${API_HOST}/api/reports/${reportId}/freeze-feedback`,
            { method: 'POST' },
            15000,
        );
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
            const detail = String((payload as { detail?: unknown }).detail || `HTTP ${res.status}`);
            throw new Error(detail);
        }
        return payload as {
            feedback_optimization?: ReportData['feedback_optimization'];
            feedback_override?: ReportData['feedback_override'];
        };
    }, [fetchWithTimeout]);

    const freezeBatchFeedback = useCallback(async () => {
        const res = await fetchWithTimeout(
            `${API_HOST}/api/reports/freeze-feedback-batch`,
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ reason: 'batch_export' }),
            },
            30000,
        );
        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
            const detail = String((payload as { detail?: unknown }).detail || `HTTP ${res.status}`);
            throw new Error(detail);
        }
        return payload as { frozen_count?: number };
    }, [fetchWithTimeout]);

    useEffect(() => {
        if (!selectedReportId) {
            setReportData(null);
            return;
        }
        let cancelled = false;
        const loadReportData = async () => {
            try {
                const data = await fetchReportDataById(selectedReportId);
                if (cancelled) return;
                setReportData(data);
            } catch (err) {
                if (cancelled) return;
                console.error(`Failed to load report data for ${selectedReportId}:`, err);
                setReportData(null);
                setActionNotice({
                    type: 'error',
                    message: formatActionError('Load selected report', err, 'Unknown error'),
                });
            }
        };
        void loadReportData();
        return () => {
            cancelled = true;
        };
    }, [selectedReportId, fetchReportDataById]);

    useEffect(() => {
        const status = String(reportData?.feedback_optimization?.status || '').trim().toLowerCase();
        const updatedAt = Number(reportData?.feedback_optimization?.updated_at || 0);
        if (!selectedReportId) return;
        if (isCapturing) return;
        if (!(status === 'optimizing' || (status === 'pending' && updatedAt === 0))) return;

        const timer = window.setTimeout(async () => {
            try {
                const data = await fetchReportDataById(selectedReportId);
                setReportData(data);
            } catch (err) {
                console.error(`Failed to refresh feedback optimization for ${selectedReportId}:`, err);
            }
        }, 4000);

        return () => window.clearTimeout(timer);
    }, [
        selectedReportId,
        reportData?.feedback_optimization?.status,
        reportData?.feedback_optimization?.updated_at,
        reportData?.feedback_optimization?.version,
        isCapturing,
        fetchReportDataById,
    ]);

    useEffect(() => {
        setIsEditingFeedback(false);
        setIsSavingFeedback(false);
        setFeedbackDraft(activeIntegratedFeedbackText);
    }, [selectedReportId, activeIntegratedFeedbackText]);

    useEffect(() => {
        setSingleExportStatus('idle');
        setLocalSaveStatus('idle');
        setBatchExportStatus('idle');
        setBatchExportSavedCount(0);
    }, [selectedReportId]);

    useEffect(() => {
        setBatchExportStatus('idle');
        setBatchExportSavedCount(0);
    }, [selectedReportIds]);

    useEffect(() => {
        if (batchExportScope !== 'grade') return;
        if (selectedExportGrade && availableGrades.includes(selectedExportGrade)) return;
        setSelectedExportGrade(availableGrades[0] || '');
    }, [availableGrades, batchExportScope, selectedExportGrade]);

    useEffect(() => {
        if (batchExportScope !== 'class') return;
        if (selectedExportClass && availableClasses.includes(selectedExportClass)) return;
        setSelectedExportClass(availableClasses[0] || '');
    }, [availableClasses, batchExportScope, selectedExportClass]);

    useEffect(() => {
        setBatchExportStatus('idle');
        setBatchExportSavedCount(0);
    }, [batchExportScope, selectedExportGrade, selectedExportClass]);

    useEffect(() => {
        if (!actionNotice) return;
        const timer = window.setTimeout(() => setActionNotice(null), 5000);
        return () => window.clearTimeout(timer);
    }, [actionNotice]);

    useEffect(() => {
        setNoticeCopyState('idle');
        setNoticeOpenState('idle');
    }, [actionNotice]);

    const exportStatusHint = useMemo(() => {
        if (singleExportStatus === 'saving') return '正在导出当前报告...';
        if (singleExportStatus === 'saved') return '已保存到后端输出目录';
        if (singleExportStatus === 'error') return '导出失败，请重试';
        if (batchExportStatus === 'saving' && batchProgress.total > 0) {
            return `正在导出 ${batchProgress.current}/${batchProgress.total}`;
        }
        if (batchExportStatus === 'saved') return `已保存 ${batchExportSavedCount} 份，范围：${batchExportScopeSummary}`;
        if (batchExportStatus === 'partial') return `已保存 ${batchExportSavedCount} 份，范围：${batchExportScopeSummary}；部分失败`;
        if (batchExportStatus === 'error') return '导出失败，请重试';
        return '';
    }, [batchExportSavedCount, batchExportScopeSummary, batchExportStatus, batchProgress.current, batchProgress.total, singleExportStatus]);

    const handleCopyNoticeValue = useCallback(async () => {
        if (!actionNotice?.copyValue) return;
        try {
            await navigator.clipboard.writeText(actionNotice.copyValue);
            setNoticeCopyState('copied');
        } catch (err) {
            console.error('Failed to copy export path:', err);
            setNoticeCopyState('failed');
        }
    }, [actionNotice]);

    const handleOpenNoticeDirectory = useCallback(async () => {
        if (!actionNotice?.openValue) return;
        setNoticeOpenState('opening');
        try {
            const res = await fetchWithTimeout(
                `${API_HOST}/api/report-export/open-directory`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        directory: actionNotice.openValue,
                    }),
                },
                15000,
            );
            if (!res.ok) {
                throw new Error(`Open export directory failed (${res.status})`);
            }
            setNoticeOpenState('opened');
        } catch (err) {
            console.error('Open export directory failed:', err);
            setNoticeOpenState('failed');
        }
    }, [actionNotice, fetchWithTimeout]);

    const handleDragStart = (moduleId: string) => setDraggedModule(moduleId);
    const handleDragOver = (e: React.DragEvent) => e.preventDefault();
    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        if (draggedModule && !selectedModules.includes(draggedModule)) {
            setSelectedModules([...selectedModules, draggedModule]);
        }
        setDraggedModule(null);
    };
    const removeModule = (moduleId: string) => setSelectedModules(selectedModules.filter(id => id !== moduleId));
    const addModule = (moduleId: string) => {
        if (!selectedModules.includes(moduleId)) setSelectedModules([...selectedModules, moduleId]);
    };
    const resetToDefault = () => setSelectedModules(AVAILABLE_MODULES.filter(m => m.isDefault).map(m => m.id));
    const handlePrint = useCallback(() => window.print(), []);

    const handleStartEditFeedback = () => {
        setFeedbackDraft(activeIntegratedFeedbackText);
        setIsEditingFeedback(true);
        if (teacherPhrases.length === 0) {
            void loadTeacherPhrases(true);
        }
        window.requestAnimationFrame(() => {
            feedbackEditorRef.current?.focus();
            const length = feedbackEditorRef.current?.value.length || 0;
            feedbackEditorRef.current?.setSelectionRange(length, length);
        });
    };

    const handleCancelEditFeedback = () => {
        setFeedbackDraft(activeIntegratedFeedbackText);
        setIsEditingFeedback(false);
    };

    const trackTeacherPhraseUsage = useCallback(async (phraseId: string) => {
        const id = String(phraseId || '').trim();
        if (!id) return;
        try {
            const res = await fetchWithTimeout(
                `${API_HOST}/api/teacher-phrases/use`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ phrase_id: id }),
                },
                8000,
            );
            const payload = await res.json().catch(() => ({}));
            if (!res.ok) return;
            const parsed = parseTeacherPhraseItem((payload as { item?: unknown }).item);
            if (!parsed) return;
            setTeacherPhrases((prev) => {
                const next = [...prev];
                const idx = next.findIndex((row) => row.id === parsed.id);
                if (idx >= 0) {
                    next[idx] = parsed;
                    return sortTeacherPhraseItems(next);
                }
                next.push(parsed);
                return sortTeacherPhraseItems(next);
            });
        } catch (err) {
            console.error('Failed to track teacher phrase usage:', err);
        }
    }, [fetchWithTimeout]);

    const handleAddTeacherPhrase = useCallback(async () => {
        const text = String(newTeacherPhraseText || '').trim();
        if (!text) return;
        if (text.length > 220) {
            setActionNotice({ type: 'error', message: '常用语过长（最多 220 字）。' });
            return;
        }
        setIsAddingTeacherPhrase(true);
        setActionNotice(null);
        try {
            const res = await fetchWithTimeout(
                `${API_HOST}/api/teacher-phrases`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        text,
                        category: newTeacherPhraseCategory,
                    }),
                },
                10000,
            );
            const payload = await res.json().catch(() => ({}));
            if (!res.ok) {
                const detail = String((payload as { detail?: unknown }).detail || `HTTP ${res.status}`);
                throw new Error(detail);
            }
            const parsed = parseTeacherPhraseItem((payload as { item?: unknown }).item);
            if (parsed) {
                setTeacherPhrases((prev) => {
                    const next = [...prev];
                    const idx = next.findIndex((row) => row.id === parsed.id);
                    if (idx >= 0) {
                        next[idx] = parsed;
                    } else {
                        next.push(parsed);
                    }
                    return sortTeacherPhraseItems(next);
                });
            }
            setNewTeacherPhraseText('');
            setActionNotice({ type: 'success', message: '已加入教师常用语词库。' });
        } catch (err) {
            console.error('Failed to add teacher phrase:', err);
            setActionNotice({
                type: 'error',
                message: formatActionError('Add teacher phrase', err, 'Unknown error'),
            });
        } finally {
            setIsAddingTeacherPhrase(false);
        }
    }, [fetchWithTimeout, newTeacherPhraseCategory, newTeacherPhraseText]);

    const handleDeleteTeacherPhrase = useCallback(async (phraseId: string) => {
        const id = String(phraseId || '').trim();
        if (!id) return;
        setIsDeletingTeacherPhraseId(id);
        setActionNotice(null);
        try {
            const res = await fetchWithTimeout(
                `${API_HOST}/api/teacher-phrases/${encodeURIComponent(id)}`,
                { method: 'DELETE' },
                10000,
            );
            const payload = await res.json().catch(() => ({}));
            if (!res.ok) {
                const detail = String((payload as { detail?: unknown }).detail || `HTTP ${res.status}`);
                throw new Error(detail);
            }
            setTeacherPhrases((prev) => prev.filter((row) => row.id !== id));
            setActionNotice({ type: 'success', message: '已删除教师自定义短语。' });
        } catch (err) {
            console.error('Failed to delete teacher phrase:', err);
            setActionNotice({
                type: 'error',
                message: formatActionError('Delete teacher phrase', err, 'Unknown error'),
            });
        } finally {
            setIsDeletingTeacherPhraseId('');
        }
    }, [fetchWithTimeout]);

    const insertFeedbackPhrase = (phrase: { id?: string; text: string } | string) => {
        const text = typeof phrase === 'string' ? String(phrase || '').trim() : String(phrase?.text || '').trim();
        const phraseId = typeof phrase === 'string' ? '' : String(phrase?.id || '').trim();
        if (!text) return;
        const textarea = feedbackEditorRef.current;
        if (!textarea) {
            setFeedbackDraft((prev) => `${String(prev || '').trim()}\n${text}`.trim());
            if (phraseId) void trackTeacherPhraseUsage(phraseId);
            return;
        }
        const start = Number.isFinite(textarea.selectionStart) ? textarea.selectionStart : textarea.value.length;
        const end = Number.isFinite(textarea.selectionEnd) ? textarea.selectionEnd : start;
        const current = textarea.value;
        const prefix = current.slice(0, start);
        const suffix = current.slice(end);
        const needsBreak = prefix.length > 0 && !/\s$/.test(prefix);
        const insertion = `${needsBreak ? '\n' : ''}${text}`;
        const nextValue = `${prefix}${insertion}${suffix}`;
        const caret = (prefix + insertion).length;
        setFeedbackDraft(nextValue);
        window.requestAnimationFrame(() => {
            if (!feedbackEditorRef.current) return;
            feedbackEditorRef.current.focus();
            feedbackEditorRef.current.setSelectionRange(caret, caret);
        });
        if (phraseId) void trackTeacherPhraseUsage(phraseId);
    };

    const handleSaveFeedbackOverride = async () => {
        if (!selectedReportId) return;
        const text = String(feedbackDraft || '').trim();
        if (!text) {
            setActionNotice({ type: 'error', message: '反馈内容不能为空。' });
            return;
        }
        setIsSavingFeedback(true);
        setActionNotice(null);
        try {
            const res = await fetchWithTimeout(
                `${API_HOST}/api/reports/${selectedReportId}/feedback-override`,
                {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ integrated_feedback_text: text }),
                },
                15000,
            );
            const payload = await res.json().catch(() => ({}));
            if (!res.ok) {
                const detail = String((payload as { detail?: unknown }).detail || `HTTP ${res.status}`);
                throw new Error(detail);
            }
            const override = (payload as { feedback_override?: ReportData['feedback_override'] }).feedback_override || {
                integrated_feedback_text: text,
                updated_at: Math.floor(Date.now() / 1000),
            };
            setReportData((prev) => (prev ? { ...prev, feedback_override: override } : prev));
            setIsEditingFeedback(false);
            setActionNotice({ type: 'success', message: 'Integrated Feedback 已更新。' });
        } catch (err) {
            console.error('Failed to update feedback override:', err);
            setActionNotice({
                type: 'error',
                message: formatActionError('Update feedback', err, 'Unknown error'),
            });
        } finally {
            setIsSavingFeedback(false);
        }
    };

    const handleClearFeedbackOverride = async () => {
        if (!selectedReportId || !hasFeedbackOverride) {
            setIsEditingFeedback(false);
            setFeedbackDraft(baseIntegratedFeedbackText);
            return;
        }
        setIsSavingFeedback(true);
        setActionNotice(null);
        try {
            const res = await fetchWithTimeout(
                `${API_HOST}/api/reports/${selectedReportId}/feedback-override`,
                { method: 'DELETE' },
                15000,
            );
            const payload = await res.json().catch(() => ({}));
            if (!res.ok) {
                const detail = String((payload as { detail?: unknown }).detail || `HTTP ${res.status}`);
                throw new Error(detail);
            }
            setReportData((prev) => (prev ? { ...prev, feedback_override: undefined } : prev));
            setFeedbackDraft(baseIntegratedFeedbackText);
            setIsEditingFeedback(false);
            setActionNotice({ type: 'success', message: '已恢复原始反馈。' });
        } catch (err) {
            console.error('Failed to clear feedback override:', err);
            setActionNotice({
                type: 'error',
                message: formatActionError('Reset feedback', err, 'Unknown error'),
            });
        } finally {
            setIsSavingFeedback(false);
        }
    };

    const handlePickTemplateZip = () => {
        templateZipInputRef.current?.click();
    };

    const handlePickTemplateImages = () => {
        templateImageInputRef.current?.click();
    };

    const handlePickSingleTemplateImage = () => {
        templateSingleImageInputRef.current?.click();
    };

    const handleImportTemplateImages = async (event: ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(event.target.files || []);
        event.target.value = '';
        if (files.length < 3) {
            setActionNotice({ type: 'error', message: '请至少选择 3 张图（top/middle/bottom）。' });
            return;
        }
        const totalSize = files.reduce((sum, file) => sum + file.size, 0);
        if (totalSize > TEMPLATE_ZIP_MAX_MB * 1024 * 1024) {
            setActionNotice({ type: 'error', message: `图片总大小过大，请控制在 ${TEMPLATE_ZIP_MAX_MB}MB 以内。` });
            return;
        }

        const remaining = [...files];
        const takeByKeywords = (keywords: string[]): File | null => {
            const idx = remaining.findIndex((file) => {
                const lower = file.name.toLowerCase();
                return keywords.some((key) => lower.includes(key));
            });
            if (idx < 0) return null;
            return remaining.splice(idx, 1)[0];
        };

        const topFile = takeByKeywords(['top', 'header', 'head']) || remaining.shift() || null;
        const middleFile = takeByKeywords(['middle', 'center', 'body']) || remaining.shift() || null;
        const bottomFile = takeByKeywords(['bottom', 'footer', 'foot']) || remaining.shift() || null;
        if (!topFile || !middleFile || !bottomFile) {
            setActionNotice({ type: 'error', message: '无法识别三段图，请按顺序选择 top/middle/bottom。' });
            return;
        }

        setActionNotice(null);
        setIsCapturing(true);
        try {
            const imported: ImportedTemplateAssets = {
                name: 'Canva三图模板',
                topDataUrl: await fileToDataUrl(topFile),
                middleDataUrl: await fileToDataUrl(middleFile),
                bottomDataUrl: await fileToDataUrl(bottomFile),
                topHeightPx: TEMPLATE_DEFAULT_TOP_HEIGHT_PX,
                bottomHeightPx: TEMPLATE_DEFAULT_BOTTOM_HEIGHT_PX,
                contentPaddingPx: TEMPLATE_DEFAULT_CONTENT_PADDING_PX,
            };
            setImportedTemplate(imported);
            setCaptureTemplate('imported');
            setActionNotice({ type: 'success', message: '已一键导入三图模板。' });
        } catch (err) {
            setActionNotice({ type: 'error', message: formatActionError('Import template images', err, '图片解析失败') });
        } finally {
            setIsCapturing(false);
        }
    };

    const handleAutoSliceTemplateImage = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        if (!file.type.startsWith('image/')) {
            setActionNotice({ type: 'error', message: '请上传图片文件。' });
            return;
        }
        if (file.size > TEMPLATE_ZIP_MAX_MB * 1024 * 1024) {
            setActionNotice({ type: 'error', message: `图片过大，请控制在 ${TEMPLATE_ZIP_MAX_MB}MB 以内。` });
            return;
        }

        setActionNotice(null);
        setIsCapturing(true);
        try {
            const dataUrl = await fileToDataUrl(file);
            const image = await loadImageFromDataUrl(dataUrl);
            const width = Math.max(1, image.naturalWidth || image.width);
            const height = Math.max(1, image.naturalHeight || image.height);
            if (height < 240 || width < 240) {
                throw new Error('图片尺寸过小，建议至少 800x1200。');
            }

            let topCutPx = Math.round(height * 0.23);
            let bottomCutPx = Math.round(height * 0.84);
            try {
                const cuts = findAutoSliceCuts(image);
                topCutPx = cuts.topCutPx;
                bottomCutPx = cuts.bottomCutPx;
            } catch {
                topCutPx = clamp(topCutPx, 80, Math.round(height * 0.42));
                bottomCutPx = clamp(bottomCutPx, topCutPx + 120, height - 80);
            }

            const topSourceH = topCutPx;
            const middleSourceH = Math.max(40, bottomCutPx - topCutPx);
            const bottomSourceH = Math.max(40, height - bottomCutPx);

            const topDataUrl = cropImageToDataUrl(image, 0, 0, width, topSourceH);
            const middleDataUrl = cropImageToDataUrl(image, 0, topCutPx, width, middleSourceH);
            const bottomDataUrl = cropImageToDataUrl(image, 0, bottomCutPx, width, bottomSourceH);

            const topHeightPx = Math.max(80, Math.round((topSourceH / width) * EXPORT_A4_WIDTH_PX));
            const bottomHeightPx = Math.max(80, Math.round((bottomSourceH / width) * EXPORT_A4_WIDTH_PX));

            const imported: ImportedTemplateAssets = {
                name: `${file.name.replace(/\.[^.]+$/, '') || '单图模板'}-自动切片`,
                topDataUrl,
                middleDataUrl,
                bottomDataUrl,
                topHeightPx,
                bottomHeightPx,
                contentPaddingPx: TEMPLATE_DEFAULT_CONTENT_PADDING_PX,
            };
            setImportedTemplate(imported);
            setCaptureTemplate('imported');
            setActionNotice({ type: 'success', message: '已自动切成三段并应用模板。' });
        } catch (err) {
            setActionNotice({ type: 'error', message: formatActionError('Auto-slice template', err, '自动分切失败') });
        } finally {
            setIsCapturing(false);
        }
    };

    const handleImportTemplateZip = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        if (!file.name.toLowerCase().endsWith('.zip')) {
            setActionNotice({ type: 'error', message: '模板导入仅支持 .zip 文件。' });
            return;
        }
        if (file.size > TEMPLATE_ZIP_MAX_MB * 1024 * 1024) {
            setActionNotice({ type: 'error', message: `模板包过大，请控制在 ${TEMPLATE_ZIP_MAX_MB}MB 以内。` });
            return;
        }

        setActionNotice(null);
        setIsCapturing(true);
        try {
            const zip = await JSZip.loadAsync(file);
            const manifestEntry = pickZipEntry(zip, ['template.json', 'manifest.json']);
            let manifest: ImportedTemplateManifest = {};
            if (manifestEntry) {
                try {
                    const raw = await manifestEntry.async('string');
                    const parsed = JSON.parse(raw) as ImportedTemplateManifest;
                    if (parsed && typeof parsed === 'object') manifest = parsed;
                } catch {
                    manifest = {};
                }
            }

            const topName = String(manifest.files?.top || 'top.png');
            const middleName = String(manifest.files?.middle || 'middle.png');
            const bottomName = String(manifest.files?.bottom || 'bottom.png');

            const topEntry = pickZipEntry(zip, [topName, 'top.png', 'top.jpg', 'top.jpeg', 'top.webp']);
            const middleEntry = pickZipEntry(zip, [middleName, 'middle.png', 'middle.jpg', 'middle.jpeg', 'middle.webp']);
            const bottomEntry = pickZipEntry(zip, [bottomName, 'bottom.png', 'bottom.jpg', 'bottom.jpeg', 'bottom.webp']);
            if (!topEntry || !middleEntry || !bottomEntry) {
                throw new Error('模板包缺少 top/middle/bottom 三段图片。');
            }

            const imported: ImportedTemplateAssets = {
                name: String(manifest.name || file.name.replace(/\.zip$/i, '')).trim() || '导入模板',
                topDataUrl: await imageDataUrlFromZipEntry(topEntry),
                middleDataUrl: await imageDataUrlFromZipEntry(middleEntry),
                bottomDataUrl: await imageDataUrlFromZipEntry(bottomEntry),
                topHeightPx: Math.max(80, Number(manifest.top_height_px || TEMPLATE_DEFAULT_TOP_HEIGHT_PX)),
                bottomHeightPx: Math.max(80, Number(manifest.bottom_height_px || TEMPLATE_DEFAULT_BOTTOM_HEIGHT_PX)),
                contentPaddingPx: Math.max(24, Number(manifest.content_padding_px || TEMPLATE_DEFAULT_CONTENT_PADDING_PX)),
            };
            setImportedTemplate(imported);
            setCaptureTemplate('imported');
            setActionNotice({ type: 'success', message: `模板导入成功：${imported.name}` });
        } catch (err) {
            setActionNotice({ type: 'error', message: formatActionError('Import template', err, '模板包解析失败') });
        } finally {
            setIsCapturing(false);
        }
    };

    const currentImportedTemplate = captureTemplate === 'imported' ? importedTemplate : null;

    const buildReportImageFileName = useCallback((data: ReportData | null): string => {
        const name = String(data?.meta?.student_name || data?.meta?.student_id || 'student').trim();
        const safe = name.replace(/[\\/:*?"<>|]+/g, '_');
        return `${safe || 'student'}_report.png`;
    }, []);

    const renderReportImageBlob = useCallback(async (): Promise<Blob> => {
        if (!reportRef.current) {
            throw new Error('Report canvas not ready');
        }
        const { toBlob } = await import('html-to-image');
        const templateStyle = getTemplateCaptureStyle(captureTemplate, currentImportedTemplate);
        const widthPx = EXPORT_A4_WIDTH_PX;
        const { stage, clonedReport, cleanup } = createDetachedExportStage(reportRef.current, widthPx, templateStyle);
        try {
            await waitForNextFrame();
            await waitForNextFrame();

            const heightPx = Math.ceil(Math.max(clonedReport.scrollHeight, stage.scrollHeight, EXPORT_A4_PRINTABLE_HEIGHT_PX));

            Object.assign(clonedReport.style, {
                height: `${heightPx}px`,
                minHeight: `${heightPx}px`,
                overflow: 'hidden',
            });

            const blob = await toBlob(clonedReport, {
                cacheBust: true,
                skipAutoScale: true,
                width: widthPx,
                height: heightPx,
                pixelRatio: EXPORT_PIXEL_RATIO,
                backgroundColor: templateStyle.backgroundColor,
                style: {
                    width: `${widthPx}px`,
                    height: `${heightPx}px`,
                    minHeight: `${heightPx}px`,
                    boxSizing: 'border-box',
                    margin: '0',
                    overflow: 'hidden',
                },
            });
            if (!blob) {
                throw new Error('Failed to render image blob');
            }
            return blob;
        } finally {
            cleanup();
        }
    }, [captureTemplate, currentImportedTemplate]);

    // 鎴浘鍔熻兘 - 浣跨敤鍙﹀瓨涓哄璇濇
    const handleCapture = async () => {
        if (!reportRef.current || !reportData || !selectedReportId) return;
        setActionNotice(null);
        setIsCapturing(true);
        setSingleExportStatus('saving');
        setBatchExportStatus('idle');
        setBatchExportSavedCount(0);

        try {
            const freezePayload = await freezeReportFeedback(selectedReportId);
            setReportData((prev) => prev ? ({
                ...prev,
                feedback_optimization: freezePayload.feedback_optimization ?? {
                    ...prev.feedback_optimization,
                    status: 'frozen',
                    freeze_reason: 'single_export',
                },
                feedback_override: freezePayload.feedback_override ?? prev.feedback_override,
            }) : prev);

            const blob = await renderReportImageBlob();
            const fileName = buildReportImageFileName(reportData);
            const image_base64 = await blobToBase64(blob);
            const report = reports.find((item) => item.id === selectedReportId) ?? {
                id: selectedReportId,
                student_name: reportData.meta.student_name,
                score: reportData.scores.overall_100,
            };
            const res = await fetchWithTimeout(
                `${API_HOST}/api/report-export/save`,
                {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify({
                        filename: fileName,
                        image_base64,
                        class_name: parseClassNameFromReportItem(report),
                    }),
                },
                30000,
            );
            if (!res.ok) {
                throw new Error(`Export save failed (${res.status})`);
            }
            const payload = await res.json() as {
                saved_path?: string;
                file_name?: string;
                directory?: string;
            };
            const savedLabel = payload.saved_path || payload.file_name || payload.directory || fileName;
            setActionNotice({
                type: 'success',
                title: '已保存到后端导出目录',
                message: `单张导出已完成：${payload.file_name || fileName}`,
                detail: savedLabel,
                copyValue: savedLabel,
                copyLabel: '复制路径',
                openValue: payload.directory,
                openLabel: '打开目录',
            });
            setSingleExportStatus('saved');
        } catch (err) {
            console.error('Capture failed:', err);
            setSingleExportStatus('error');
            setActionNotice({ type: 'error', message: formatActionError('Capture', err, 'Unknown error') });
        } finally {
            setIsCapturing(false);
        }
    };

    const handleSaveAs = async () => {
        if (!reportData) return;
        setActionNotice(null);
        setLocalSaveStatus('saving');
        setSingleExportStatus('idle');
        setBatchExportStatus('idle');
        setBatchExportSavedCount(0);
        try {
            const blob = await renderReportImageBlob();
            const fileName = buildReportImageFileName(reportData);
            const objectUrl = URL.createObjectURL(blob);
            try {
                const link = document.createElement('a');
                link.href = objectUrl;
                link.download = fileName;
                link.rel = 'noopener';
                document.body.appendChild(link);
                link.click();
                link.remove();
            } finally {
                window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
            }
            setLocalSaveStatus('saved');
            setActionNotice({
                type: 'success',
                title: '已弹出保存位置窗口',
                message: `另存为已准备：${fileName}`,
            });
        } catch (err) {
            console.error('Save-as failed:', err);
            setLocalSaveStatus('error');
            setActionNotice({ type: 'error', message: formatActionError('Save as', err, 'Unknown error') });
        }
    };

    // Batch-generate report images.
    const handleBatchGenerate = async () => {
        if (batchExportTargetIds.length === 0) {
            setActionNotice({ type: 'info', message: '当前导出范围内没有可导出的报告。' });
            return;
        }

        setActionNotice(null);
        setIsCapturing(true);
        setSingleExportStatus('idle');
        setBatchExportStatus('saving');
        setBatchExportSavedCount(0);
        const ids = batchExportTargetIds;
        setBatchProgress({ current: 0, total: ids.length, name: '' });
        const errorList: string[] = [];
        const exportItems: Array<{ filename: string; image_base64: string; class_name: string }> = [];

        try {
            await freezeBatchFeedback();

            for (let i = 0; i < ids.length; i++) {
                const id = ids[i];
                let report = reports.find(r => r.id === id);
                const studentName = report?.student_name || id;
                setBatchProgress({ current: i + 1, total: ids.length, name: studentName });

                try {
                    const data = await fetchReportDataById(id);
                    setReportData(data);
                    report = report ?? {
                        id,
                        student_name: data.meta.student_name,
                        score: data.scores.overall_100,
                    };

                    await new Promise<void>((resolve) => {
                        requestAnimationFrame(() => {
                            requestAnimationFrame(() => {
                                setTimeout(resolve, 600);
                            });
                        });
                    });

                    if (reportRef.current) {
                        const fileName = buildReportImageFileName(data);
                        const blob = await renderReportImageBlob();
                        exportItems.push({
                            filename: fileName,
                            image_base64: await blobToBase64(blob),
                            class_name: parseClassNameFromReportItem(report),
                        });

                        await new Promise((resolve) => setTimeout(resolve, 200));
                    }
                } catch (err) {
                    console.error(`Generate report for ${studentName} failed:`, err);
                    errorList.push(studentName);
                }
            }

            if (exportItems.length > 0) {
                let savedCount = 0;
                let directory = '';

                for (let start = 0; start < exportItems.length; start += BATCH_EXPORT_REQUEST_CHUNK_SIZE) {
                    const chunk = exportItems.slice(start, start + BATCH_EXPORT_REQUEST_CHUNK_SIZE);
                    const chunkEnd = start + chunk.length;
                    setBatchProgress((prev) => ({
                        ...prev,
                        name: `正在保存 ${start + 1}-${chunkEnd} / ${exportItems.length}`,
                    }));
                    const res = await fetchWithTimeout(
                        `${API_HOST}/api/report-export/save-batch`,
                        {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                            },
                            body: JSON.stringify({ items: chunk }),
                        },
                        60000,
                    );
                    if (!res.ok) {
                        throw new Error(`Batch export save failed (${res.status})`);
                    }
                    const payload = await res.json() as {
                        saved_count?: number;
                        directory?: string;
                    };
                    savedCount += Number(payload.saved_count ?? chunk.length);
                    if (!directory && payload.directory) {
                        directory = String(payload.directory);
                    }
                }

                setBatchExportSavedCount(savedCount);
                if (errorList.length === 0) {
                    setBatchExportStatus('saved');
                    setActionNotice({
                        type: 'success',
                        title: '已保存到后端导出目录',
                        message: `已导出 ${savedCount} 份，范围：${batchExportScopeSummary}。`,
                        detail: directory ? `归档根目录：${directory}` : `已保存 ${savedCount} 份报告图片。`,
                        copyValue: directory || undefined,
                        copyLabel: directory ? '复制路径' : undefined,
                        openValue: directory || undefined,
                        openLabel: directory ? '打开目录' : undefined,
                    });
                } else {
                    setBatchExportStatus('partial');
                    setActionNotice({
                        type: 'info',
                        title: '部分导出成功',
                        message: `已导出 ${savedCount} 份，范围：${batchExportScopeSummary}；失败 ${errorList.length} 份。`,
                        detail: [
                            directory ? `归档根目录：${directory}` : '',
                            errorList.length > 0 ? `失败名单：${errorList.join(', ')}` : '',
                        ].filter(Boolean).join('\n'),
                        copyValue: directory || undefined,
                        copyLabel: directory ? '复制路径' : undefined,
                        openValue: directory || undefined,
                        openLabel: directory ? '打开目录' : undefined,
                    });
                }
            } else {
                setBatchExportStatus('partial');
                setBatchExportSavedCount(0);
                setActionNotice({
                    type: 'info',
                    title: '部分导出成功',
                    message: `已导出 0 份，范围：${batchExportScopeSummary}；失败 ${errorList.length} 份。`,
                    detail: errorList.length > 0 ? `失败名单：${errorList.join(', ')}` : '没有成功保存的报告图片。',
                });
            }
        } catch (err) {
            console.error('Batch generation failed:', err);
            setBatchExportStatus('error');
            setBatchExportSavedCount(0);
            setActionNotice({ type: 'error', message: formatActionError('Batch generation', err, 'Unknown error') });
        } finally {
            setIsCapturing(false);
            setBatchProgress({ current: 0, total: 0, name: '' });
        }
    };
    const singleExportButtonLabel = singleExportStatus === 'saving' ? '导出中...' : singleExportStatus === 'saved' ? '已保存' : singleExportStatus === 'error' ? '导出失败' : '单张导出';
    const localSaveButtonLabel = localSaveStatus === 'saving' ? '保存中...' : localSaveStatus === 'saved' ? '已弹出' : localSaveStatus === 'error' ? '保存失败' : '另存为...';
    const batchExportScopeLabel = batchExportScope === 'grade'
        ? selectedExportGrade || '按年级'
        : batchExportScope === 'class'
            ? selectedExportClass || '按班级'
            : '全部';
    const batchExportButtonLabel = batchExportStatus === 'saving'
        ? `导出中 ${batchProgress.current}/${batchProgress.total}`
        : batchExportStatus === 'error'
            ? '导出失败'
        : batchExportStatus === 'saved' || batchExportStatus === 'partial'
            ? `已保存 ${batchExportSavedCount} 份`
            : `批量导出（${batchExportScopeLabel}）`;
    const toggleSelectAll = () => {
        if (selectedReportIds.size === reports.length) {
            setSelectedReportIds(new Set());
        } else {
            setSelectedReportIds(new Set(reports.map(r => r.id)));
        }
    };

    // 鍒囨崲鍗曚釜閫夋嫨
    const toggleReportSelection = (id: string) => {
        const newSet = new Set(selectedReportIds);
        if (newSet.has(id)) {
            newSet.delete(id);
        } else {
            newSet.add(id);
        }
        setSelectedReportIds(newSet);
    };

    const getDisplayTag = (word: ReportData['alignment']['words'][number]): string => {
        const tag = String(word?.tag || '').toLowerCase();
        const score = Number(word?.score ?? 100);
        if (isAzureSource && tag === 'ok' && Number.isFinite(score) && score < 50) {
            return 'weak';
        }
        return tag;
    };

    const getTagColor = (tag: string) => {
        switch (tag) {
            case 'ok': return '#22C55E';
            case 'weak': return '#F59E0B';
            case 'poor': case 'missing': return '#EF4444';
            default: return '#1F2937';
        }
    };

    return (
        <div className="min-h-screen bg-[#0a0a0a] pt-20">
            <div className="max-w-[1600px] mx-auto px-4 py-8">
                <div className="mb-6 rounded-3xl border border-cyan-400/20 bg-cyan-500/10 px-5 py-4 text-cyan-50">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                        <div>
                            <div className="text-[11px] uppercase tracking-[0.28em] text-cyan-200/80">Report Center</div>
                            <h1 className="mt-2 text-3xl font-black text-white">报告中心</h1>
                            <p className="mt-2 max-w-3xl text-sm text-cyan-100/90">{reportCenterMode.summary}</p>
                        </div>
                        <div className="rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
                            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-200/70">当前模式</div>
                            <div className="mt-1 text-lg font-bold text-white">{reportCenterMode.title}</div>
                            <div className="mt-1 max-w-md text-xs leading-5 text-cyan-100/80">{reportCenterMode.helper}</div>
                        </div>
                    </div>
                </div>

                <div className="flex gap-6 items-start">
                {/* 鍙充晶缂栬緫鎶藉眽 */}
                <div className="order-2 w-80 shrink-0 print:hidden">
                    <div className="bg-[#1e1e24] border border-white/10 rounded-2xl p-5 sticky top-24">
                        <div className="mb-4">
                            <div className="text-[11px] uppercase tracking-[0.24em] text-cyan-300/80">右侧编辑抽屉</div>
                            <h2 className="text-lg font-bold text-white mt-2 flex items-center gap-2">
                                <span className="text-2xl">??</span> 当前打印内容
                            </h2>
                            <p className="text-xs text-gray-500 mt-1">默认四个模块已勾选。可继续添加、删除或拖拽排序。</p>
                        </div>

                        <div className="mb-4 rounded-xl border border-white/10 bg-white/5 p-3">
                            <div className="text-[11px] uppercase tracking-[0.24em] text-gray-400">已选报告</div>
                            {selectedReportSummary ? (
                                <div className="mt-2 space-y-1">
                                    <div className="text-sm font-semibold text-white truncate">{selectedReportSummary.student_name}</div>
                                    <div className="text-[11px] text-gray-400">
                                        生成时间：{formatReportTimestamp(selectedReportSummary.id.split('_')[1] || '')}
                                    </div>
                                    <div className="text-[11px] text-gray-400">
                                        报告编号：{selectedReportSummary.id} | 分数：{Math.round(selectedReportSummary.score ?? 0)}
                                    </div>
                                </div>
                            ) : (
                                <div className="mt-2 text-xs leading-5 text-gray-500">
                                    未选择报告时可先在批量列表中点击“编辑此份”。
                                </div>
                            )}
                        </div>

                        <div className="mb-4 rounded-xl border border-white/10 bg-white/5 p-3">
                            <div className="text-[11px] uppercase tracking-[0.24em] text-gray-400">教师评价快捷编辑</div>
                            {!reportData ? (
                                <div className="mt-2 text-xs leading-5 text-gray-500">先选中一份报告，再在这里快速查看或修改教师评价。</div>
                            ) : (
                                <div className="mt-2 space-y-3">
                                    {!isEditingFeedback ? (
                                        <>
                                            <div className="max-h-24 overflow-y-auto rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs leading-5 text-gray-200">
                                                {activeIntegratedFeedbackText || '暂无反馈。'}
                                            </div>
                                            <button
                                                type="button"
                                                onClick={handleStartEditFeedback}
                                                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm font-semibold text-white hover:bg-white/10"
                                            >
                                                编辑教师评价
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <textarea
                                                ref={feedbackEditorRef}
                                                value={feedbackDraft}
                                                onChange={(e) => setFeedbackDraft(e.target.value)}
                                                rows={7}
                                                className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-gray-100 outline-none focus:border-primary/50"
                                                placeholder="输入教师评价..."
                                            />
                                            <div className="flex gap-2">
                                                <button
                                                    type="button"
                                                    onClick={handleCancelEditFeedback}
                                                    disabled={isSavingFeedback}
                                                    className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm font-semibold text-gray-200 hover:bg-white/10 disabled:opacity-50"
                                                >
                                                    取消
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={handleSaveFeedbackOverride}
                                                    disabled={isSavingFeedback || !feedbackDraft.trim()}
                                                    className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                                >
                                                    {isSavingFeedback ? '保存中...' : '保存评价'}
                                                </button>
                                            </div>
                                        </>
                                    )}
                                </div>
                            )}
                        </div>

                        <div className="space-y-2">
                            {AVAILABLE_MODULES.map(module => {
                                const isAdded = selectedModules.includes(module.id);
                                return (
                                    <div
                                        key={module.id}
                                        draggable={!isAdded}
                                        onDragStart={() => handleDragStart(module.id)}
                                        className={`p-3 rounded-xl border transition-all cursor-grab active:cursor-grabbing
                                            ${isAdded ? 'bg-primary/10 border-primary/30 opacity-60' : 'bg-white/5 border-white/10 hover:bg-white/10'}`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <GripVertical className="w-4 h-4 text-gray-500" />
                                            <span className="text-xl">{module.icon}</span>
                                            <div className="flex-1 min-w-0">
                                                <div className="text-sm font-medium text-white truncate">{module.name}</div>
                                                <div className="text-xs text-gray-500 truncate">{module.description}</div>
                                            </div>
                                            {isAdded ? (
                                                <Check className="w-4 h-4 text-primary" />
                                            ) : (
                                                <button onClick={() => addModule(module.id)} className="p-1 hover:bg-white/10 rounded">
                                                    <Plus className="w-4 h-4 text-gray-400" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="mt-4 pt-4 border-t border-white/10">
                            <div className="grid grid-cols-1 gap-2">
                                <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                                    <button
                                        onClick={handleCapture}
                                        disabled={!reportData || isCapturing}
                                        className={`inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-bold text-white transition-colors disabled:opacity-50 ${
                                            singleExportStatus === 'saved'
                                                ? 'bg-emerald-500 hover:bg-emerald-500'
                                                : singleExportStatus === 'error'
                                                    ? 'bg-red-500 hover:bg-red-500'
                                                : 'bg-blue-500 hover:bg-blue-600'
                                        }`}
                                    >
                                        {singleExportStatus === 'saved' && <Check className="h-4 w-4" />}
                                        {singleExportStatus === 'error' && <X className="h-4 w-4" />}
                                        {singleExportButtonLabel}
                                    </button>
                                    <button
                                        onClick={handleSaveAs}
                                        disabled={!reportData || isCapturing}
                                        className={`inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors disabled:opacity-50 ${
                                            localSaveStatus === 'saved'
                                                ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                                                : localSaveStatus === 'error'
                                                    ? 'border-red-300 bg-red-50 text-red-700'
                                                    : 'border-white/15 bg-white/5 text-white hover:bg-white/10'
                                        }`}
                                    >
                                        {localSaveStatus === 'saved' && <Check className="h-4 w-4" />}
                                        {localSaveStatus === 'error' && <X className="h-4 w-4" />}
                                        {localSaveButtonLabel}
                                    </button>
                                </div>
                                <div className="mt-2 min-h-[20px] text-xs font-medium text-emerald-300/90">
                                    {singleExportStatus === 'saved'
                                        ? '已保存到后端输出目录'
                                        : localSaveStatus === 'saved'
                                            ? '已弹出保存位置窗口'
                                        : singleExportStatus === 'error'
                                            ? '导出失败，请重试'
                                            : localSaveStatus === 'error'
                                                ? '另存为失败，请重试'
                                            : singleExportStatus === 'saving'
                                                ? exportStatusHint
                                                : localSaveStatus === 'saving'
                                                    ? '正在准备另存为...'
                                                : ''}
                                </div>
                                <button
                                    onClick={handlePrint}
                                    disabled={!reportData}
                                    className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-black hover:bg-primary/90 disabled:opacity-50"
                                >
                                    打印当前报告
                                </button>
                                <button onClick={resetToDefault} className="w-full py-2 text-sm text-gray-400 hover:text-white transition-colors">
                                    重置为默认
                                </button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* 鍙充晶鎶ュ憡棰勮 */}
                <div className="order-1 min-w-0 flex-1">
                    {/* 宸ュ叿鏍?*/}
                    <div className="flex flex-col gap-4 mb-6 print:hidden">
                        {actionNotice && (
                            <div className={`rounded-xl border px-4 py-3 text-sm ${
                                actionNotice.type === 'success'
                                    ? 'border-emerald-300/40 bg-emerald-500/12 text-emerald-100 shadow-[0_0_0_1px_rgba(52,211,153,0.08)]'
                                    : actionNotice.type === 'info'
                                        ? 'border-cyan-400/30 bg-cyan-500/10 text-cyan-200'
                                        : 'border-red-400/30 bg-red-500/10 text-red-200'
                            }`}>
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="min-w-0 flex-1">
                                        {actionNotice.title && (
                                            <div className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-emerald-300">
                                                {actionNotice.title}
                                            </div>
                                        )}
                                        <div className="break-words text-sm font-medium">
                                            {actionNotice.message}
                                        </div>
                                        {actionNotice.detail && (
                                            <div className="mt-2 break-all rounded-lg border border-white/10 bg-black/20 px-3 py-2 font-mono text-[12px] text-white/90">
                                                {actionNotice.detail}
                                            </div>
                                        )}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {actionNotice.copyValue && (
                                            <button
                                                type="button"
                                                onClick={() => void handleCopyNoticeValue()}
                                                className="rounded-lg border border-emerald-300/30 bg-emerald-400/10 px-3 py-2 text-xs font-semibold text-emerald-100 hover:bg-emerald-400/20"
                                            >
                                                {noticeCopyState === 'copied'
                                                    ? '已复制'
                                                    : noticeCopyState === 'failed'
                                                        ? '复制失败'
                                                        : (actionNotice.copyLabel || '复制')}
                                            </button>
                                        )}
                                        {actionNotice.openValue && (
                                            <button
                                                type="button"
                                                onClick={() => void handleOpenNoticeDirectory()}
                                                className="rounded-lg border border-cyan-300/30 bg-cyan-400/10 px-3 py-2 text-xs font-semibold text-cyan-100 hover:bg-cyan-400/20"
                                            >
                                                {noticeOpenState === 'opening'
                                                    ? '打开中...'
                                                    : noticeOpenState === 'opened'
                                                        ? '已打开'
                                                        : noticeOpenState === 'failed'
                                                            ? '打开失败'
                                                            : (actionNotice.openLabel || '打开')}
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                        <div className="rounded-2xl border border-white/10 bg-[#121218] px-4 py-4">
                            <div className="flex flex-wrap items-end gap-4">
                                <div className="min-w-[180px]">
                                    <div className="text-[11px] uppercase tracking-[0.24em] text-emerald-300/80">批量输出</div>
                                    <h1 className="mt-1 flex items-center gap-3 text-2xl font-bold text-white">
                                        <span className="text-3xl">??</span> 报告中心
                                    </h1>
                                    <p className="mt-2 text-xs text-gray-400">{reportCenterMode.title}</p>
                                </div>
                                <div className="min-w-[360px] flex-1">
                                    <div className="mb-1 text-[11px] text-gray-500">快速定位单份报告</div>
                                    <select
                                        value={selectedReportId || ''}
                                        onChange={(e) => setSelectedReportId(e.target.value || null)}
                                        className="w-full bg-[#1e1e24] border border-white/10 rounded-lg px-4 py-2.5 text-sm text-white focus:outline-none focus:border-primary/50"
                                    >
                                        <option value="">快速定位单份报告...</option>
                                        {reports.map(r => (
                                            <option key={r.id} value={r.id}>
                                                {r.student_name} | {formatReportTimestamp(r.id.split('_')[1] || '')} | {Math.round(r.score)}分 | 报告编号 {selectorSubmissionId(r.id)}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div className="w-[200px]">
                                    <div className="mb-1 text-xs font-semibold text-gray-400">图片模板</div>
                                    <select
                                        value={captureTemplate}
                                        onChange={(e) => {
                                            const next = e.target.value as CaptureTemplate;
                                            if (next === 'imported' && !importedTemplate) return;
                                            setCaptureTemplate(next);
                                        }}
                                        className="w-full bg-[#1e1e24] border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white focus:outline-none focus:border-primary/50"
                                    >
                                        {(Object.keys(CAPTURE_TEMPLATE_LABEL) as CaptureTemplate[]).map((key) => (
                                            <option key={key} value={key} disabled={key === 'imported' && !importedTemplate}>
                                                {CAPTURE_TEMPLATE_LABEL[key]}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="mt-3 flex flex-wrap items-center gap-2">
                                <button
                                    onClick={handlePickTemplateImages}
                                    type="button"
                                    className="px-3 py-2 rounded-lg text-xs font-semibold border border-cyan-400/30 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20"
                                    title="一键导入 Canva 三图（top/middle/bottom）"
                                >
                                    一键导入三图
                                </button>
                                <button
                                    onClick={handlePickSingleTemplateImage}
                                    type="button"
                                    className="px-3 py-2 rounded-lg text-xs font-semibold border border-emerald-300/25 bg-emerald-500/8 text-emerald-100 hover:bg-emerald-500/16"
                                    title="上传一张背景图，自动切成 top/middle/bottom"
                                >
                                    单图自动切
                                </button>
                                <button
                                    onClick={handlePickTemplateZip}
                                    type="button"
                                    className="px-3 py-2 rounded-lg text-xs font-semibold border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
                                    title="导入 Canva 模板包（zip，含 top/middle/bottom）"
                                >
                                    导入模板包
                                </button>
                                <input
                                    ref={templateImageInputRef}
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    multiple
                                    onChange={handleImportTemplateImages}
                                    className="hidden"
                                />
                                <input
                                    ref={templateSingleImageInputRef}
                                    type="file"
                                    accept="image/png,image/jpeg,image/webp"
                                    onChange={handleAutoSliceTemplateImage}
                                    className="hidden"
                                />
                                <input
                                    ref={templateZipInputRef}
                                    type="file"
                                    accept=".zip,application/zip"
                                    onChange={handleImportTemplateZip}
                                    className="hidden"
                                />
                            </div>
                        </div>

                        {/* 鎵归噺鎿嶄綔鍖?*/}
                        <div className="bg-[#1e1e24] border border-white/10 rounded-xl p-4">
                            <div className="mb-3 flex items-center justify-between gap-4">
                                <div className="text-sm font-semibold text-white">批量输出列表</div>
                                <div className="text-xs text-gray-500">生成时间 / 报告编号 / 分数</div>
                            </div>
                            <div className="mb-3 flex flex-wrap items-end gap-3 rounded-xl border border-white/10 bg-white/5 px-3 py-3">
                                <div className="min-w-[140px]">
                                    <div className="mb-1 text-xs font-semibold text-gray-400">导出范围</div>
                                    <select
                                        value={batchExportScope}
                                        onChange={(e) => setBatchExportScope(e.target.value as 'all' | 'grade' | 'class')}
                                        className="w-full rounded-lg border border-white/10 bg-[#121217] px-3 py-2 text-sm text-white focus:outline-none focus:border-primary/50"
                                    >
                                        <option value="all">全部</option>
                                        <option value="grade">按年级</option>
                                        <option value="class">按班级</option>
                                    </select>
                                </div>
                                {batchExportScope === 'grade' && (
                                    <div className="min-w-[160px]">
                                        <div className="mb-1 text-xs font-semibold text-gray-400">年级</div>
                                        <select
                                            value={selectedExportGrade}
                                            onChange={(e) => setSelectedExportGrade(e.target.value)}
                                            className="w-full rounded-lg border border-white/10 bg-[#121217] px-3 py-2 text-sm text-white focus:outline-none focus:border-primary/50"
                                        >
                                            {availableGrades.map((grade) => (
                                                <option key={grade} value={grade}>{grade}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                                {batchExportScope === 'class' && (
                                    <div className="min-w-[180px]">
                                        <div className="mb-1 text-xs font-semibold text-gray-400">班级</div>
                                        <select
                                            value={selectedExportClass}
                                            onChange={(e) => setSelectedExportClass(e.target.value)}
                                            className="w-full rounded-lg border border-white/10 bg-[#121217] px-3 py-2 text-sm text-white focus:outline-none focus:border-primary/50"
                                        >
                                            {availableClasses.map((className) => (
                                                <option key={className} value={className}>{className}</option>
                                            ))}
                                        </select>
                                    </div>
                                )}
                                <div className="min-w-[160px] text-xs leading-5 text-gray-400">
                                    当前范围：<span className="font-semibold text-white">{batchExportScopeLabel}</span>
                                    <div>将导出 {batchExportTargetIds.length} 份报告</div>
                                </div>
                            </div>
                            <div className="flex items-center gap-4">
                                {/* 涓嬫媺閫夋嫨鍣?*/}
                                <div className="relative flex-1">
                                    <div className="mb-3 flex items-center justify-between gap-3">
                                        <div className="text-xs font-semibold text-gray-400">人工核对列表</div>
                                        <div className="flex items-center gap-1.5">
                                            <span className="text-[11px] text-gray-500">仅供人工核对</span>
                                            <button
                                                onClick={toggleSelectAll}
                                                className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-transparent border border-white/5 hover:border-white/20 hover:bg-white/5 transition-colors"
                                            >
                                                <div className={`w-4 h-4 border rounded flex items-center justify-center ${selectedReportIds.size === reports.length && reports.length > 0 ? 'bg-primary/80 border-primary/80' : 'border-gray-600'}`}>
                                                    {selectedReportIds.size === reports.length && reports.length > 0 && <Check className="w-3 h-3 text-black" />}
                                                </div>
                                                <span className="text-xs text-gray-400">全选</span>
                                            </button>
                                        </div>
                                    </div>

                                    {/* 鍕鹃€夊垪琛?*/}
                                    <div className="max-h-52 overflow-y-auto scrollbar-thin scrollbar-track-gray-800 scrollbar-thumb-gray-600">
                                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
                                            {reports.map(r => (
                                                <div
                                                    key={r.id}
                                                    className={`flex items-start gap-2 px-3 py-2 rounded-lg cursor-pointer transition-all ${selectedReportIds.has(r.id)
                                                        ? 'bg-primary/20 border border-primary'
                                                        : 'bg-white/5 border border-transparent hover:bg-white/10'
                                                        }`}
                                                >
                                                    <input
                                                        type="checkbox"
                                                        checked={selectedReportIds.has(r.id)}
                                                        onChange={() => toggleReportSelection(r.id)}
                                                        className="w-4 h-4 rounded border-gray-500 text-primary focus:ring-primary focus:ring-offset-0 bg-transparent"
                                                    />
                                                    <div className="min-w-0 flex-1">
                                                        <div className={`text-sm truncate ${selectedReportIds.has(r.id) ? 'text-primary' : 'text-gray-200'}`}>
                                                            {r.student_name}
                                                        </div>
                                                        <div className="mt-0.5 text-[11px] text-gray-500">
                                                            生成时间: {formatReportTimestamp(r.id.split('_')[1] || '')}
                                                        </div>
                                                        <div className="text-[11px] text-gray-500">
                                                            报告编号: {shortSubmissionId(r.id)} | 分数: {Math.round(r.score ?? 0)}
                                                        </div>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedReportId(r.id)}
                                                        className={`shrink-0 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                                                            selectedReportId === r.id
                                                                ? 'border-cyan-300/40 bg-cyan-500/10 text-cyan-200'
                                                                : 'border-white/10 bg-white/5 text-gray-300 hover:bg-white/10'
                                                        }`}
                                                    >
                                                        编辑此份
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="w-52 rounded-xl border border-dashed border-white/10 bg-white/5 px-4 py-3 text-xs leading-5 text-gray-400">
                                    勾选仅用于人工核对。批量导出仅按上方范围执行，单份报告修改与单张导出仍在右侧编辑抽屉。
                                </div>
                            </div>

                            {/* 杩涘害鏉?*/}
                            {batchProgress.total > 0 && (
                                <div className="mt-3">
                                    <div className="flex justify-between text-xs text-gray-400 mb-1">
                                        <span>正在生成: {batchProgress.name}</span>
                                        <span>{batchProgress.current}/{batchProgress.total}</span>
                                    </div>
                                    <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all duration-300"
                                            style={{ width: `${(batchProgress.current / batchProgress.total) * 100}%` }}
                                        />
                                    </div>
                                </div>
                            )}
                        </div>

                        {reports.length > 0 && (
                            <div className="rounded-2xl border border-fuchsia-400/20 bg-[#17171c]/95 px-4 py-3 shadow-2xl">
                                <div className="flex items-center justify-between gap-4">
                                    <div>
                                        <div className="text-[11px] uppercase tracking-[0.24em] text-fuchsia-300/80">批量操作条</div>
                                        <div className="mt-1 text-sm font-semibold text-white">当前范围 {batchExportScopeLabel}，可直接批量导出 {batchExportTargetIds.length} 份报告。</div>
                                        <div className="mt-1 text-xs text-gray-400">批量导出仅按上方范围执行，与下方勾选无关。</div>
                                    </div>
                                    <button
                                        onClick={handleBatchGenerate}
                                        disabled={batchExportTargetIds.length === 0 || isCapturing}
                                        className={`inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r px-5 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 ${
                                            batchExportStatus === 'saved'
                                                ? 'from-emerald-500 to-green-500'
                                                : batchExportStatus === 'partial'
                                                    ? 'from-amber-500 to-orange-500'
                                                : batchExportStatus === 'error'
                                                    ? 'from-red-500 to-rose-500'
                                                    : 'from-purple-500 to-pink-500'
                                        }`}
                                    >
                                        {(batchExportStatus === 'saved' || batchExportStatus === 'partial') && <Check className="h-4 w-4" />}
                                        {batchExportStatus === 'error' && <X className="h-4 w-4" />}
                                        {batchExportButtonLabel}
                                    </button>
                                </div>
                                <div className="mt-2 min-h-[20px] text-xs font-medium text-emerald-300/90">
                                    {batchExportStatus === 'saved'
                                        ? <>已保存 {batchExportSavedCount} 份，范围：{batchExportScopeSummary}</>
                                        : batchExportStatus === 'partial'
                                            ? <>已保存 {batchExportSavedCount} 份，范围：{batchExportScopeSummary}；部分失败</>
                                            : batchExportStatus === 'error'
                                                ? '导出失败，请重试'
                                                : batchExportStatus === 'saving'
                                                    ? exportStatusHint
                                                    : ''}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* A4 棰勮鍖?*/}
                    <div
                        ref={reportRef}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                        className={`report-print-root capture-template-${captureTemplate} rounded-lg shadow-2xl mx-auto flex flex-col print:shadow-none print:rounded-none
                            ${draggedModule ? 'ring-2 ring-primary ring-dashed' : ''}`}
                        style={{
                            width: '210mm',
                            minHeight: '297mm',
                            padding: currentImportedTemplate ? '0' : '12mm',
                        }}
                    >
                        {currentImportedTemplate && (
                            <div className="report-template-bg" aria-hidden>
                                <div
                                    style={{
                                        height: `${currentImportedTemplate.topHeightPx}px`,
                                        backgroundImage: `url(${currentImportedTemplate.topDataUrl})`,
                                        backgroundRepeat: 'no-repeat',
                                        backgroundSize: '100% 100%',
                                        backgroundPosition: 'top center',
                                    }}
                                />
                                <div
                                    style={{
                                        flex: 1,
                                        minHeight: '20px',
                                        backgroundImage: `url(${currentImportedTemplate.middleDataUrl})`,
                                        backgroundRepeat: 'repeat-y',
                                        backgroundSize: '100% auto',
                                        backgroundPosition: 'top center',
                                    }}
                                />
                                <div
                                    style={{
                                        height: `${currentImportedTemplate.bottomHeightPx}px`,
                                        backgroundImage: `url(${currentImportedTemplate.bottomDataUrl})`,
                                        backgroundRepeat: 'no-repeat',
                                        backgroundSize: '100% 100%',
                                        backgroundPosition: 'bottom center',
                                    }}
                                />
                            </div>
                        )}

                        <div
                            className={`report-content-surface ${captureTemplate === 'classic' ? '' : 'report-content-surface-themed'} ${currentImportedTemplate ? 'report-content-surface-imported' : ''} ${isDefaultExportLayout ? defaultExportSurfaceClass : ''}`.trim()}
                            style={currentImportedTemplate
                                ? { padding: `${currentImportedTemplate.contentPaddingPx}px` }
                                : undefined}
                        >
                            {!reportData ? (
                                <div className="h-full flex flex-col items-center justify-center text-gray-400 py-32">
                                    <Eye className="w-16 h-16 mb-4 opacity-30" />
                                    <p className="text-lg font-medium">请选择一个学生报告</p>
                                    <p className="text-sm text-gray-500 mt-1">未选择报告时可先在批量列表中点击“编辑此份”。</p>
                                </div>
                            ) : (
                                <div
                                    ref={reportBodyRef}
                                    data-density-mode={reportDensityMode}
                                    data-default-export-layout={isDefaultExportLayout ? 'true' : 'false'}
                                    className="flex flex-1 flex-col text-gray-800"
                                > 
                                {/* 鎶ュ憡澶撮儴 */}
                                <div className={`report-header text-center border-b-2 border-gray-200 ${reportHeaderPaddingClass}`}>
                                    <h1 className={`font-bold text-gray-900 ${reportHeaderTitleClass}`}>英语朗读评测报告</h1>
                                    <div className={`flex justify-center gap-8 text-gray-600 ${reportHeaderMetaClass}`}>
                                        <span>学生: <strong>{reportData.meta.student_name || reportData.meta.student_id}</strong></span>
                                        <span>日期: {new Date(reportData.meta.timestamp).toLocaleDateString()}</span>
                                    </div>
                                </div>

                                {/* 妯″潡娓叉煋 */}
                                <div className={`flex flex-1 flex-col ${isDefaultExportLayout ? defaultExportBodySpacingClass : reportBodySpacingClass}`}>
                                {selectedModules.map(moduleId => (
                                    <div
                                        key={moduleId}
                                        className={`relative group print:break-inside-avoid module-block module-${moduleId}`}
                                    >
                                        <button
                                            onClick={() => removeModule(moduleId)}
                                            className="absolute -right-2 -top-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity print:hidden z-10"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>

                                        {/* 鎬诲垎姒傝 */}
                                        {moduleId === 'score_overview' && (
                                            <div className={`border border-gray-200 rounded-lg p-4 ${scoreOverviewSectionClass} ${defaultExportOverviewSectionClass}`.trim()}>
                                                <ReportSectionHeader title="总分概览" tone="indigo" />
                                                <ReportSectionBodyStack>
                                                <div className={`score-overview-radial-shell grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center ${defaultExportOverviewShellClass}`}>
                                                    <div className="score-overview-subscore-grid grid grid-cols-1 gap-2 self-stretch">
                                                        {[
                                                            { label: '发音', score: reportData.scores.pronunciation_100, color: '#3B82F6', bg: '#EFF6FF' },
                                                            { label: '流利度', score: reportData.scores.fluency_100, color: '#F59E0B', bg: '#FFF7ED' },
                                                        ].map(item => (
                                                            <div
                                                                key={item.label}
                                                                className={`score-overview-subscore-card border text-center print:px-2.5 print:py-2 ${defaultExportOverviewCardClass}`}
                                                                style={{ borderColor: `${item.color}33`, backgroundColor: item.bg }}
                                                            >
                                                                <div className={`${defaultExportOverviewLabelClass} font-medium text-gray-500`}>{item.label}</div>
                                                                <div
                                                                    className={`${defaultExportOverviewMetricScoreClass} font-bold leading-none`}
                                                                    style={{ color: scoreViewMode === 'grade' ? getGradeInfo(item.score, gradeThresholds).color : item.color }}
                                                                >
                                                                    {scoreViewMode === 'grade' ? getGradeInfo(item.score, gradeThresholds).label : Math.round(item.score)}
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>

                                                    <div className={`score-overview-overall-core relative mx-auto flex items-center justify-center ${defaultExportOverviewCoreClass}`}>
                                                        <svg className="h-full w-full -rotate-90 transform" viewBox="0 0 128 128">
                                                            <circle cx="64" cy="64" r="52" stroke="#E5E7EB" strokeWidth="9" fill="none" />
                                                            <circle
                                                                cx="64"
                                                                cy="64"
                                                                r="52"
                                                                stroke={getGradeInfo(reportData.scores.overall_100, gradeThresholds).color}
                                                                strokeWidth="9"
                                                                fill="none"
                                                                strokeDasharray={2 * Math.PI * 52}
                                                                strokeDashoffset={2 * Math.PI * 52 * (1 - reportData.scores.overall_100 / 100)}
                                                                strokeLinecap="round"
                                                            />
                                                        </svg>
                                                        <div className="score-overview-overall-copy absolute inset-0 flex items-center justify-center">
                                                            <div className="score-overview-overall-copy-stack flex -translate-y-[3px] flex-col items-center justify-center gap-0.5 text-center">
                                                                <span
                                                                    className={`score-overview-overall-score inline-flex min-w-[3ch] items-center justify-center tabular-nums ${defaultExportOverallScoreClass} font-bold leading-none`}
                                                                    style={{ color: getGradeInfo(reportData.scores.overall_100, gradeThresholds).color }}
                                                                >
                                                                    {scoreViewMode === 'grade'
                                                                        ? getGradeInfo(reportData.scores.overall_100, gradeThresholds).label
                                                                        : Math.round(reportData.scores.overall_100)}
                                                                </span>
                                                                <div className={`score-overview-overall-label text-center ${defaultExportOverallLabelClass}`}>
                                                                    综合评价
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="score-overview-subscore-grid grid grid-cols-1 gap-2 self-stretch">
                                                        {[
                                                            { label: '语调', score: reportData.scores.intonation_100, color: '#22C55E', bg: '#F0FDF4' },
                                                            { label: '完整度', score: completenessDisplayScore, color: '#A855F7', bg: '#FAF5FF' },
                                                        ].map(item => (
                                                            <div
                                                                key={item.label}
                                                                className={`score-overview-subscore-card border text-center print:px-2.5 print:py-2 ${defaultExportOverviewCardClass}`}
                                                                style={{ borderColor: `${item.color}33`, backgroundColor: item.bg }}
                                                            >
                                                                <div className={`${defaultExportOverviewLabelClass} font-medium text-gray-500`}>{item.label}</div>
                                                                <div
                                                                    className={`${defaultExportOverviewMetricScoreClass} font-bold leading-none`}
                                                                    style={{ color: scoreViewMode === 'grade' ? getGradeInfo(item.score, gradeThresholds).color : item.color }}
                                                                >
                                                                    {scoreViewMode === 'grade' ? getGradeInfo(item.score, gradeThresholds).label : Math.round(item.score)}
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                                </ReportSectionBodyStack>
                                            </div>
                                        )}

                                        {/* 鏈楄瀵圭収 */}
                                        {moduleId === 'text_highlight' && (
                                            <div className={`border border-gray-200 rounded-lg p-4 ${readingSectionClass} ${defaultExportReadingSectionClass}`.trim()}>
                                                <ReportSectionHeader title="朗读对照" tone="slate" className="mb-2" />
                                                <ReportSectionBodyStack className="space-y-2.5">
                                                    <div className={`flex flex-wrap gap-1 ${defaultExportReadingTextClass}`.trim()}>
                                                        {readingDisplayWords.map((word, idx) => (
                                                            <span
                                                                key={idx}
                                                                style={{ color: isMergedPunctuationToken(word.word) ? '#1F2937' : getTagColor(getDisplayTag(word)) }}
                                                                className="font-medium"
                                                            >
                                                                {normalizeDisplayWord(word.word)}
                                                            </span>
                                                        ))}
                                                    </div>
                                                    <div className="flex gap-4 text-xs">
                                                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-green-500"></span> 正确</span>
                                                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-yellow-500"></span> 待加强</span>
                                                        <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500"></span> 需改进</span>
                                                    </div>
                                                </ReportSectionBodyStack>
                                            </div>
                                        )}

                                        {/* 鏍稿績鍙戦煶璇婃柇 */}
                                        {moduleId === 'pronunciation_diagnosis' && (
                                            <div className={`border border-gray-200 rounded-lg p-4 ${defaultExportPronunciationSectionClass}`.trim()}>
                                                <ReportSectionHeader title="核心发音诊断" tone="rose" className="mb-2" />
                                                {reportData.analysis.weak_words?.length > 0 ? (
                                                    <ReportSectionBodyStack className={feedbackBodyStackClass}>
                                                        <div className="flex items-center gap-2">
                                                            <span className="pronunciation-focus-title-marker h-2.5 w-5 rounded-full bg-gradient-to-r from-rose-300 via-amber-300 to-yellow-300"></span>
                                                            <div className="text-sm font-semibold text-gray-800">建议重点练习的单词与音素</div>
                                                        </div>
                                                        <div className={`pronunciation-focus-chip-wrap flex flex-wrap ${defaultExportPronunciationWrapClass}`}>
                                                            {focusWordPhonemePairs.map((item, idx) => (
                                                                <div
                                                                    key={`${item.word}-${idx}`}
                                                                    className={`pronunciation-focus-chip-item inline-flex items-center ${defaultExportPronunciationItemClass} ${PRONUNCIATION_CHIP_TONE_CLASS[item.severity]}`}
                                                                >
                                                                    <span
                                                                        className={`pronunciation-focus-chip-word rounded-full px-2.5 py-0.5 font-semibold ${
                                                                            item.severity === 'high' ? 'text-[15px]' : 'text-sm'
                                                                        } ${PRONUNCIATION_WORD_TONE_CLASS[item.severity]}`}
                                                                    >
                                                                        {item.word}
                                                                    </span>
                                                                        {item.phonemes.length > 0 ? (
                                                                            item.phonemes.map((phoneme) => (
                                                                                <span
                                                                                    key={`${item.word}-${phoneme}`}
                                                                                    className="pronunciation-focus-chip-phoneme rounded-full border border-amber-200 bg-white px-1.5 py-0.5 text-[11px] font-semibold tracking-[0.02em] text-amber-700"
                                                                                >
                                                                                    /{phoneme}/
                                                                                </span>
                                                                            ))
                                                                        ) : (
                                                                            <span className="rounded-full bg-white/80 px-2 py-0.5 text-[11px] text-gray-500">
                                                                                多听多读，关注细节
                                                                            </span>
                                                                        )}
                                                                </div>
                                                            ))}
                                                        </div>
                                                        <div className="pronunciation-focus-footnote text-[10px] leading-4 text-gray-400">
                                                            建议结合整词多听多读，关注发音细节。
                                                        </div>
                                                    </ReportSectionBodyStack>
                                                ) : (
                                                    <div className="text-green-600 text-sm">发音整体良好。</div>
                                                )}
                                            </div>
                                        )}

                                        {/* 缁煎悎鍙嶉 */}
                                        {moduleId === 'ai_feedback' && reportData.engine_raw?.integrated_feedback && (
                                                <div className={`border border-gray-200 rounded-lg p-4 ${defaultExportFeedbackSectionClass}`.trim()}>
                                                    <ReportSectionHeader
                                                        title="综合反馈"
                                                        tone="violet"
                                                        className="export-hidden mb-2"
                                                        meta={(
                                                            <>
                                                                <div className="flex flex-wrap items-center gap-1.5">
                                                                    {feedbackSourceTag && (
                                                                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded border border-gray-300 text-gray-600 uppercase">
                                                                            {feedbackSourceTag}
                                                                        </span>
                                                                    )}
                                                                    {hasFeedbackOverride && (
                                                                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded border border-emerald-200 text-emerald-700 bg-emerald-50">
                                                                            edited
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div className="flex flex-wrap items-center gap-2">
                                                                    {!isEditingFeedback ? (
                                                                        <button
                                                                            type="button"
                                                                            onClick={handleStartEditFeedback}
                                                                            className="px-2.5 py-1 rounded-md border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                                                                        >
                                                                            编辑
                                                                        </button>
                                                                    ) : (
                                                                        <>
                                                                            <button
                                                                                type="button"
                                                                                onClick={handleClearFeedbackOverride}
                                                                                disabled={isSavingFeedback || !hasFeedbackOverride}
                                                                                className="px-2.5 py-1 rounded-md border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                                                            >
                                                                                恢复原始
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                onClick={handleCancelEditFeedback}
                                                                                disabled={isSavingFeedback}
                                                                                className="px-2.5 py-1 rounded-md border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                                                            >
                                                                                取消
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                onClick={handleSaveFeedbackOverride}
                                                                                disabled={isSavingFeedback || !feedbackDraft.trim()}
                                                                                className="px-3 py-1 rounded-md bg-blue-600 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                                                                            >
                                                                                {isSavingFeedback ? '更新中...' : '完成更新'}
                                                                            </button>
                                                                        </>
                                                                    )}
                                                                </div>
                                                            </>
                                                        )}
                                                    />
                                                    <ReportSectionBodyStack className={`${feedbackSectionClass} ${defaultExportFeedbackBodyStackClass}`.trim()}>
                                                {feedbackStatusHint && (
                                                    <div
                                                        className={`text-[11px] export-hidden ${
                                                            feedbackStatusHint.tone === 'warning'
                                                                ? 'text-amber-700'
                                                                : 'text-gray-500'
                                                        }`}
                                                    >
                                                        {feedbackStatusHint.text}
                                                    </div>
                                                )}
                                                {hasFeedbackOverride && feedbackOverrideUpdatedAt > 0 && (
                                                    <div className="text-[11px] text-emerald-700 export-hidden">
                                                        已更新：{new Date(feedbackOverrideUpdatedAt * 1000).toLocaleString()}
                                                    </div>
                                                )}
                                                <ReportSectionSubtitle>教师评价</ReportSectionSubtitle>
                                                {!isEditingFeedback ? (
                                                    <div data-export-feedback-content className={defaultExportFeedbackTextClass}>
                                                        {activeIntegratedFeedbackText || '暂无反馈。'}
                                                    </div>
                                                ) : (
                                                    <div className="space-y-2">
                                                        <textarea
                                                            ref={feedbackEditorRef}
                                                            value={feedbackDraft}
                                                            onChange={(e) => setFeedbackDraft(e.target.value)}
                                                            className="w-full min-h-[130px] rounded-lg border border-gray-300 px-3 py-2 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-300"
                                                            placeholder="编辑综合反馈..."
                                                        />
                                                        <div className="text-[11px] text-gray-500">
                                                            绿=表扬，红=问题，橙=建议，蓝=鼓励
                                                        </div>
                                                        <div className="space-y-2">
                                                            <div className="text-xs font-semibold text-gray-700">AI预选建议</div>
                                                            <div className="flex flex-wrap gap-2">
                                                                {aiFeedbackSuggestions.map((item) => (
                                                                    <button
                                                                        key={`ai_${item.id}`}
                                                                        type="button"
                                                                        onClick={() => insertFeedbackPhrase(item)}
                                                                        className={`px-2.5 py-1 rounded-full border text-xs font-medium ${FEEDBACK_PHRASE_CHIP_CLASS[item.category]}`}
                                                                        title={item.text}
                                                                    >
                                                                        <span className="font-semibold mr-1">[{FEEDBACK_PHRASE_CATEGORY_LABEL[item.category]}]</span>
                                                                        {item.label}
                                                                    </button>
                                                                ))}
                                                            </div>
                                                            <div className="text-[11px] text-gray-500">点击标签后会插入对应完整句子。</div>
                                                        </div>
                                                        <div className="space-y-2">
                                                            <div className="text-xs font-semibold text-gray-700">教师词库建议</div>
                                                            {teacherPhraseSuggestions.length > 0 ? (
                                                                <div className="flex flex-wrap gap-2">
                                                                    {teacherPhraseSuggestions.map((item) => (
                                                                        <div
                                                                            key={`bank_${item.id}`}
                                                                            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium ${FEEDBACK_PHRASE_CHIP_CLASS[item.category]}`}
                                                                            title={item.text}
                                                                        >
                                                                            <button
                                                                                type="button"
                                                                                onClick={() => insertFeedbackPhrase(item)}
                                                                                className="min-w-0 text-left"
                                                                            >
                                                                                <span className="font-semibold mr-1">[{FEEDBACK_PHRASE_CATEGORY_LABEL[item.category]}]</span>
                                                                                {item.text}
                                                                            </button>
                                                                            {!item.builtin && (
                                                                                <button
                                                                                    type="button"
                                                                                    onClick={(e) => {
                                                                                        e.preventDefault();
                                                                                        e.stopPropagation();
                                                                                        void handleDeleteTeacherPhrase(item.id);
                                                                                    }}
                                                                                    disabled={isDeletingTeacherPhraseId === item.id}
                                                                                    className="rounded-full border border-black/10 px-1.5 py-0.5 text-[10px] font-semibold text-gray-600 hover:bg-white/70 disabled:opacity-50"
                                                                                    title="删除该教师短语"
                                                                                >
                                                                                    {isDeletingTeacherPhraseId === item.id ? '...' : '删'}
                                                                                </button>
                                                                            )}
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            ) : (
                                                                <div className="text-[11px] text-gray-500">词库暂无独立建议，可在下方新增。</div>
                                                            )}
                                                        </div>
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <select
                                                                value={newTeacherPhraseCategory}
                                                                onChange={(e) => setNewTeacherPhraseCategory(normalizeFeedbackPhraseCategory(e.target.value))}
                                                                className="h-8 rounded-md border border-gray-300 px-2 text-xs text-gray-700 bg-white"
                                                            >
                                                                <option value="praise">表扬</option>
                                                                <option value="issue">问题</option>
                                                                <option value="advice">建议</option>
                                                                <option value="encourage">鼓励</option>
                                                            </select>
                                                            <input
                                                                type="text"
                                                                value={newTeacherPhraseText}
                                                                onChange={(e) => setNewTeacherPhraseText(e.target.value)}
                                                                onKeyDown={(e) => {
                                                                    if (e.key === 'Enter') {
                                                                        e.preventDefault();
                                                                        if (!isAddingTeacherPhrase) void handleAddTeacherPhrase();
                                                                    }
                                                                }}
                                                                placeholder="新增常用语，回车或点“加入词库”"
                                                                className="h-8 min-w-[260px] flex-1 rounded-md border border-gray-300 px-2 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-200"
                                                            />
                                                            <button
                                                                type="button"
                                                                onClick={() => void handleAddTeacherPhrase()}
                                                                disabled={isAddingTeacherPhrase || !newTeacherPhraseText.trim()}
                                                                className="h-8 px-3 rounded-md border border-gray-300 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                                            >
                                                                {isAddingTeacherPhrase ? '加入中...' : '加入词库'}
                                                            </button>
                                                            {isLoadingTeacherPhrases && (
                                                                <span className="text-[11px] text-gray-500">词库加载中...</span>
                                                            )}
                                                        </div>
                                                        <div className="text-xs text-gray-500">
                                                            点击短语可插入到光标位置，然后点“完成更新”保存。
                                                        </div>
                                                    </div>
                                                )}
                                                    </ReportSectionBodyStack>
                                            </div>
                                        )}

                                        {/* 娴佸埄搴﹀垎鏋?*/}
                                        {moduleId === 'fluency_analysis' && (() => {
                                            // 璁＄畻鍋滈】缁熻
                                            const pauseWords = displayWords.filter(w => w.pause);
                                            const badPauses = pauseWords.filter(w => w.pause?.type === 'bad');
                                            const goodPauses = pauseWords.filter(w => w.pause?.type === 'good');
                                            const totalPauseDuration = pauseWords.reduce((s, w) => s + (w.pause?.duration || 0), 0);
                                            const wpm = reportData.engine_raw.wpm || 0;
                                            const fluencyScore = reportData.scores.fluency_100;
                                            const fluencyComponents = reportData.engine_raw?.fluency_components || {};
                                            const pausingSub = Number(fluencyComponents.pausing_score);
                                            const paceSub = Number(fluencyComponents.pace_score);
                                            const hesitationSub = Number(fluencyComponents.hesitation_score);

                                            // 鍋滈】绗﹀彿娓叉煋
                                            const renderPauseMarker = (pause: { type: string; duration: number }) => {
                                                if (pause.type !== 'bad') return null;
                                                return (
                                                    <span className="mx-1 inline-flex items-center rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-[11px] font-semibold text-red-700">
                                                        Long Pause
                                                    </span>
                                                );
                                            };

                                            return (
                                                <div className="border border-gray-200 rounded-lg p-4">
                                                    {/* 澶撮儴锛氬垎鏁?+ 鍥句緥 */}
                                                    <ReportSectionHeader
                                                        title="流利度分析"
                                                        tone="indigo"
                                                        meta={(
                                                            <>
                                                                <span className="text-2xl font-bold text-blue-500">{formatScoreCompact(fluencyScore)}%</span>
                                                                <div className="flex gap-4 text-xs text-gray-600">
                                                                    <span className="flex items-center gap-1">
                                                                        <span className="inline-flex items-center rounded border border-red-200 bg-red-50 px-1.5 py-0.5 text-[11px] font-semibold text-red-700">Long Pause</span>
                                                                        <span>停顿过长</span>
                                                                    </span>
                                                                </div>
                                                            </>
                                                        )}
                                                    />
                                                    <ReportSectionBodyStack>
                                                    {lowConfidenceTimeline && (
                                                        <div className="text-xs text-slate-500">
                                                            时间轴置信度较低，已隐藏 Missing break 标记。
                                                        </div>
                                                    )}

                                                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                                                        <div className="rounded-md border border-slate-200 bg-slate-50 p-2">
                                                            <div className="font-semibold text-slate-800">{Number.isFinite(pausingSub) ? formatScoreCompact(pausingSub) : '--'}</div>
                                                            <div className="text-slate-500">Pausing</div>
                                                        </div>
                                                        <div className="rounded-md border border-slate-200 bg-slate-50 p-2">
                                                            <div className="font-semibold text-slate-800">{Number.isFinite(paceSub) ? formatScoreCompact(paceSub) : '--'}</div>
                                                            <div className="text-slate-500">Pace</div>
                                                        </div>
                                                        <div className="rounded-md border border-slate-200 bg-slate-50 p-2">
                                                            <div className="font-semibold text-slate-800">{Number.isFinite(hesitationSub) ? formatScoreCompact(hesitationSub) : '--'}</div>
                                                            <div className="text-slate-500">Hesitation</div>
                                                        </div>
                                                    </div>

                                                    {/* 鏈楄鏂囨湰 + 鍋滈】鏍囪 */}
                                                    <div className="bg-gray-50 rounded-lg p-4 leading-loose text-base">
                                                        {displayWords.map((word, idx) => (
                                                            <span key={idx}>
                                                                <span className="text-gray-800">{normalizeDisplayWord(word.word)} </span>
                                                                {word.pause && renderPauseMarker(word.pause)}
                                                            </span>
                                                        ))}
                                                    </div>

                                                    {/* 鏁版嵁缁熻鏉?*/}
                                                    <div className="grid grid-cols-4 gap-3 text-center">
                                                        <div className="bg-blue-50 rounded-lg py-2">
                                                            <div className="text-lg font-bold text-blue-600">{Math.round(wpm)}</div>
                                                            <div className="text-xs text-gray-500">词/分钟</div>
                                                        </div>
                                                        <div className="bg-green-50 rounded-lg py-2">
                                                            <div className="text-lg font-bold text-green-600">{goodPauses.length}</div>
                                                            <div className="text-xs text-gray-500">合理停顿</div>
                                                        </div>
                                                        <div className="bg-red-50 rounded-lg py-2">
                                                            <div className="text-lg font-bold text-red-600">{badPauses.length}</div>
                                                            <div className="text-xs text-gray-500">不当停顿</div>
                                                        </div>
                                                        <div className="bg-purple-50 rounded-lg py-2">
                                                            <div className="text-lg font-bold text-purple-600">{formatScoreCompact(totalPauseDuration)}s</div>
                                                            <div className="text-xs text-gray-500">总停顿时长</div>
                                                        </div>
                                                    </div>

                                                    {/* 闂璇嶆彁绀?*/}
                                                    {badPauses.length > 0 && (
                                                        <div className="p-2 bg-red-50 rounded-lg text-sm text-red-700">
                                                            卡顿位置: {badPauses.slice(0, 5).map(w => `"${normalizeDisplayWord(w.word)}"`).join('、')}
                                                            {badPauses.length > 5 && ` 等${badPauses.length}处`}
                                                        </div>
                                                    )}
                                                    </ReportSectionBodyStack>
                                                </div>
                                            );
                                        })()}

                                        {/* 闊靛緥鍒嗘瀽 - 寮硅烦鐞冨彲瑙嗗寲 */}
                                        {moduleId === 'intonation_analysis' && (() => {
                                            const intonationRaw = reportData.analysis.intonation_analysis;
                                            const hasStructuredIntonation = Boolean(
                                                intonationRaw?.best_sentence || (intonationRaw?.problem_sentences && intonationRaw.problem_sentences.length > 0),
                                            );
                                            const intonation: IntonationAnalysisView | null = hasStructuredIntonation
                                                ? (intonationRaw || null)
                                                : deriveIntonationFallback(displayWords);
                                            const intonationScore = reportData.scores.intonation_100;

                                            // 娓叉煋寮硅烦鐞冨彞瀛?
                                            const renderBouncingBalls = (words: Array<{ word: string; is_stressed: boolean; stress_correct: boolean }>) => (
                                                <div className="flex flex-wrap items-end gap-1 py-2">
                                                    {words.map((w, i) => (
                                                        <div key={i} className="flex flex-col items-center">
                                                            {/* 鐞?*/}
                                                            <div
                                                                className={`rounded-full transition-all ${w.is_stressed
                                                                    ? w.stress_correct
                                                                        ? 'w-4 h-4 bg-green-500 mb-1'
                                                                        : 'w-4 h-4 bg-red-500 mb-1'
                                                                    : 'w-2 h-2 bg-gray-400 mb-2'
                                                                    }`}
                                                                style={{
                                                                    transform: w.is_stressed ? 'translateY(-8px)' : 'translateY(0)',
                                                                }}
                                                            />
                                                            {/* 鍗曡瘝 */}
                                                            <span className={`text-sm ${w.is_stressed
                                                                ? w.stress_correct ? 'font-bold text-green-700' : 'font-bold text-red-600'
                                                                : 'text-gray-600'
                                                                }`}>
                                                                {w.word}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            );

                                            return (
                                                <div className="border border-gray-200 rounded-lg p-4">
                                                    {/* 澶撮儴 */}
                                                    <ReportSectionHeader
                                                        title="语调分析"
                                                        tone="emerald"
                                                        meta={(
                                                            <>
                                                                <span className="text-2xl font-bold text-purple-500">{formatScoreCompact(intonationScore)}%</span>
                                                                <div className="flex gap-4 text-xs text-gray-600">
                                                                    <span className="flex items-center gap-1">
                                                                        <span className="w-3 h-3 rounded-full bg-green-500"></span> 绿色：自然
                                                                    </span>
                                                                    <span className="flex items-center gap-1">
                                                                        <span className="w-3 h-3 rounded-full bg-red-500"></span> 红色：需调整
                                                                    </span>
                                                                    <span className="flex items-center gap-1">
                                                                        <span className="w-2 h-2 rounded-full bg-gray-400"></span> 灰色：轻读
                                                                    </span>
                                                                </div>
                                                            </>
                                                        )}
                                                    />
                                                    <ReportSectionBodyStack className="space-y-3.5">
                                                    <div className="text-[11px] text-gray-500">
                                                        重弱与节奏提示：大球表示相对更突出，小球表示相对更轻。红色表示该处的重弱处理还可调整。
                                                    </div>
                                                    {intonation?.best_sentence ? (
                                                        <div className="space-y-4">
                                                            {/* 鏈€浣冲彞瀛?*/}
                                                            <div className="bg-green-50 rounded-lg p-3">
                                                                <div className="text-xs text-green-600 font-medium mb-2">? 节奏自然的一句</div>
                                                                {renderBouncingBalls(intonation.best_sentence.words)}
                                                                <div className="text-xs text-gray-500 mt-2">{intonation.best_sentence.tip}</div>
                                                            </div>

                                                            {/* 闇€鏀硅繘鍙ュ瓙 */}
                                                            {intonation.problem_sentences?.slice(0, 2).map((ps, idx) => (
                                                                <div key={idx} className="bg-yellow-50 rounded-lg p-3">
                                                                    <div className="text-xs text-yellow-700 font-medium mb-2">?? 最值得调整的一句</div>
                                                                    {renderBouncingBalls(ps.words)}
                                                                    <div className="text-xs text-orange-600 mt-2">{ps.tip}</div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    ) : (
                                                        <div className="text-gray-500 text-sm">暂无可分析的语调数据（请检查音频清晰度后重试）。</div>
                                                    )}
                                                    </ReportSectionBodyStack>
                                                </div>
                                            );
                                        })()}

                                        {/* 瀹屾暣搴﹀垎鏋?*/}
                                        {moduleId === 'completeness' && (
                                            <div className="border border-gray-200 rounded-lg p-4">
                                                <ReportSectionHeader title="完整度分析" tone="amber" className="mb-2" />
                                                {reportData.analysis.missing_words?.length > 0 ? (
                                                    <ReportSectionBodyStack className="space-y-2.5">
                                                        <div>
                                                            <ReportSectionSubtitle className="mb-1">漏读词汇</ReportSectionSubtitle>
                                                            <div className="flex flex-wrap gap-2">
                                                                {reportData.analysis.missing_words.map((word, idx) => (
                                                                    <span key={idx} className="bg-red-100 text-red-700 px-2 py-0.5 rounded text-sm">
                                                                        {word}
                                                                    </span>
                                                                ))}
                                                            </div>
                                                        </div>
                                                        {completenessScriptMap.length > 0 && (
                                                            <div className="p-3 bg-gray-50 rounded-lg">
                                                                <ReportSectionSubtitle className="mb-1">漏词位置（脚本文本）</ReportSectionSubtitle>
                                                                <div className="flex flex-wrap gap-1 leading-relaxed">
                                                                    {completenessScriptMap.map((item, idx) => (
                                                                        <span
                                                                            key={idx}
                                                                            className={item.missing ? 'bg-red-100 text-red-700 px-1 rounded font-semibold' : 'text-gray-700'}
                                                                        >
                                                                            {item.word}
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </ReportSectionBodyStack>
                                                ) : (
                                                    <div className="text-green-600 text-sm">? 朗读完整，无漏读词汇</div>
                                                )}
                                            </div>
                                        )}

                                        {/* 杩熺枒鍒嗘瀽 */}
                                        {moduleId === 'hesitation' && (
                                            <div className="border border-gray-200 rounded-lg p-4">
                                                <ReportSectionHeader title="迟疑分析" tone="slate" className="mb-2" />
                                                {reportData.analysis.hesitations ? (
                                                    <ReportSectionBodyStack>
                                                        <div className="grid grid-cols-3 gap-2 text-center">
                                                            <div className="p-2 bg-gray-50 rounded">
                                                                <div className="text-lg font-bold text-blue-600">{reportData.analysis.hesitations.total_count}</div>
                                                                <div className="text-xs text-gray-500">总迟疑次数</div>
                                                            </div>
                                                            <div className="p-2 bg-gray-50 rounded">
                                                                <div className="text-lg font-bold text-yellow-600">{reportData.analysis.hesitations.filler_count}</div>
                                                                <div className="text-xs text-gray-500">填充词</div>
                                                            </div>
                                                            <div className="p-2 bg-gray-50 rounded">
                                                                <div className="text-lg font-bold text-red-600">{reportData.analysis.hesitations.long_pause_count}</div>
                                                                <div className="text-xs text-gray-500">长停顿</div>
                                                            </div>
                                                        </div>
                                                    </ReportSectionBodyStack>
                                                ) : (
                                                    <div className="text-green-600 text-sm">? 流利朗读，无明显迟疑</div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ))}

                                {selectedModules.length === 0 && (
                                    <div className="py-16 text-center text-gray-400 border-2 border-dashed border-gray-300 rounded-xl">
                                        拖拽左侧模块到此处
                                    </div>
                                )}
                                </div>

                                    <div className="report-footer mt-6 text-center text-xs text-gray-400 pt-3 border-t border-gray-200">
                                        Designed by Leo © 2026
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
                </div>
            </div>

            <style>{`
                .report-print-root {
                    background: #ffffff;
                    position: relative;
                    overflow: hidden;
                    box-sizing: border-box;
                }
                .report-content-surface {
                    min-height: calc(297mm - 16mm);
                    position: relative;
                    z-index: 1;
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                    box-sizing: border-box;
                }
                .report-template-bg {
                    position: absolute;
                    inset: 0;
                    display: flex;
                    flex-direction: column;
                    pointer-events: none;
                    z-index: 0;
                }
                .report-print-root.capture-template-aurora {
                    background:
                        radial-gradient(90% 80% at 12% 8%, rgba(56, 189, 248, 0.2), transparent 60%),
                        radial-gradient(90% 80% at 92% 10%, rgba(251, 113, 133, 0.16), transparent 58%),
                        linear-gradient(160deg, #f8fbff 0%, #eef4ff 100%);
                    padding: 14mm !important;
                }
                .report-print-root.capture-template-card {
                    background: linear-gradient(160deg, #f7f9fc 0%, #edf2f8 100%);
                    padding: 13mm !important;
                }
                .report-print-root.capture-template-mint {
                    background:
                        radial-gradient(95% 85% at 10% 8%, rgba(45, 212, 191, 0.2), transparent 62%),
                        radial-gradient(85% 78% at 92% 12%, rgba(16, 185, 129, 0.16), transparent 60%),
                        linear-gradient(170deg, #f4fffb 0%, #edf8f5 100%);
                    padding: 13mm !important;
                }
                .report-print-root.capture-template-sunset {
                    background:
                        radial-gradient(88% 82% at 14% 10%, rgba(251, 146, 60, 0.18), transparent 60%),
                        radial-gradient(90% 84% at 90% 12%, rgba(234, 179, 8, 0.18), transparent 62%),
                        linear-gradient(165deg, #fff9f1 0%, #fff1de 100%);
                    padding: 13mm !important;
                }
                .report-print-root.capture-template-ink {
                    background:
                        radial-gradient(90% 80% at 12% 9%, rgba(37, 99, 235, 0.16), transparent 62%),
                        radial-gradient(88% 76% at 90% 11%, rgba(30, 64, 175, 0.18), transparent 60%),
                        linear-gradient(160deg, #f6f9ff 0%, #eaf1ff 100%);
                    padding: 13mm !important;
                }
                .report-content-surface.report-content-surface-themed {
                    background: rgba(255, 255, 255, 0.97);
                    border: 1px solid #e5e7eb;
                    border-radius: 14px;
                    padding: 9mm;
                    box-shadow: 0 14px 30px rgba(15, 23, 42, 0.08);
                }
                .report-content-surface.report-content-surface-imported {
                    background: transparent;
                    border: none;
                    border-radius: 0;
                    box-shadow: none;
                    min-height: 100%;
                    flex: 1;
                }

                @media print {
                    @page { size: A4; margin: 8mm; }
                    html, body {
                        width: auto;
                        margin: 0;
                        padding: 0;
                    }
                    body {
                        background: white !important;
                        -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                        font-size: 10.5pt;
                        line-height: 1.4;
                    }
                    .print\\:hidden { display: none !important; }

                    /* Print canvas and section rhythm */
                    .report-print-root {
                        width: 194mm !important;
                        max-width: 194mm !important;
                        box-sizing: border-box !important;
                        min-height: auto !important;
                        background: white !important;
                        padding: 0 !important;
                        margin: 0 !important;
                        box-shadow: none !important;
                        border-radius: 0 !important;
                    }
                    .report-content-surface {
                        min-height: auto !important;
                    }
                    .report-template-bg {
                        display: none !important;
                    }
                    .report-content-surface.report-content-surface-themed {
                        background: transparent !important;
                        border: none !important;
                        border-radius: 0 !important;
                        box-shadow: none !important;
                        padding: 0 !important;
                    }
                    .report-print-root .space-y-4 > :not([hidden]) ~ :not([hidden]) {
                        margin-top: 3mm !important;
                    }
                    .report-header {
                        break-after: avoid-page;
                        page-break-after: avoid;
                        margin-bottom: 3mm !important;
                        padding-bottom: 2.5mm !important;
                    }
                    .report-footer {
                        margin-top: 3mm !important;
                        break-inside: avoid;
                        page-break-inside: avoid;
                    }

                    /* Module baseline */
                    .module-block {
                        break-inside: avoid;
                        page-break-inside: avoid;
                        break-after: auto;
                        page-break-after: auto;
                        margin-bottom: 3mm !important;
                    }
                    .module-block > div {
                        border-radius: 2mm !important;
                        border-color: #CBD5E1 !important;
                        box-shadow: none !important;
                        padding: 2.6mm !important;
                    }
                    .module-block h3 {
                        font-size: 11pt !important;
                        line-height: 1.35 !important;
                        margin-bottom: 2mm !important;
                        break-after: avoid-page;
                        page-break-after: avoid;
                    }
                    .module-block .text-sm {
                        font-size: 9pt !important;
                        line-height: 1.4 !important;
                    }
                    .module-block .text-xs {
                        font-size: 8pt !important;
                        line-height: 1.35 !important;
                    }

                    /* Keep compact modules together */
                    .module-score_overview,
                    .module-pronunciation_diagnosis,
                    .module-ai_feedback,
                    .module-completeness,
                    .module-hesitation {
                        break-inside: avoid;
                        page-break-inside: avoid;
                    }

                    /* Allow long modules to flow to next page when needed */
                    .module-text_highlight,
                    .module-fluency_analysis,
                    .module-intonation_analysis {
                        break-inside: auto !important;
                        page-break-inside: auto !important;
                    }

                    /* Score overview: compact ring + score grid */
                    .module-score_overview .relative.w-20.h-20 {
                        width: 16mm !important;
                        height: 16mm !important;
                    }
                    .module-score_overview .grid.grid-cols-2 {
                        gap: 2mm !important;
                    }

                    /* Text highlight: denser line height for paper */
                    .module-text_highlight .leading-loose {
                        line-height: 1.65 !important;
                    }

                    /* Pronunciation diagnostics chips wrap neatly */
                    .module-pronunciation_diagnosis .flex.flex-wrap.gap-2 {
                        gap: 1.5mm !important;
                    }

                    /* AI feedback: reduce ink-heavy backgrounds */
                    .module-ai_feedback .bg-purple-50 {
                        background: #F8FAFC !important;
                    }

                    /* Fluency: better density and stable sub-block paging */
                    .module-fluency_analysis .flex.items-center.justify-between.mb-4,
                    .module-intonation_analysis .flex.items-center.justify-between.mb-4 {
                        display: block !important;
                        margin-bottom: 2mm !important;
                    }
                    .module-fluency_analysis .flex.gap-4.text-xs.text-gray-600,
                    .module-intonation_analysis .flex.gap-4.text-xs.text-gray-600 {
                        display: grid !important;
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                        column-gap: 2.2mm !important;
                        row-gap: 1mm !important;
                        margin-top: 1.3mm !important;
                    }
                    .module-fluency_analysis .grid.grid-cols-4 {
                        grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
                        gap: 2mm !important;
                    }
                    .module-fluency_analysis .grid.grid-cols-3 {
                        gap: 1.8mm !important;
                    }
                    .module-fluency_analysis .bg-gray-50.rounded-lg {
                        padding: 2.2mm !important;
                        font-size: 8.8pt !important;
                        line-height: 1.55 !important;
                    }
                    .module-fluency_analysis .leading-loose {
                        line-height: 1.65 !important;
                    }
                    .module-fluency_analysis .bg-gray-50,
                    .module-fluency_analysis .grid.grid-cols-3,
                    .module-fluency_analysis .grid.grid-cols-4,
                    .module-fluency_analysis .mt-3 {
                        break-inside: avoid;
                        page-break-inside: avoid;
                    }

                    /* Intonation: keep each sentence card intact */
                    .module-intonation_analysis .space-y-4 > div {
                        padding: 2.3mm !important;
                        break-inside: avoid;
                        page-break-inside: avoid;
                    }

                    /* Completeness and hesitation blocks: tighter spacing */
                    .module-completeness .rounded-lg,
                    .module-hesitation .rounded-lg {
                        padding-top: 2.2mm !important;
                        padding-bottom: 2.2mm !important;
                    }
                    p, li {
                        orphans: 3;
                        widows: 3;
                    }
                }
            `}</style>
        </div>
    );
}












