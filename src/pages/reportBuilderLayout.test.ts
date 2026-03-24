import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'ReportBuilder.tsx'), 'utf8');

test('exposes a batch-first shell with explicit list and single-report editing areas', () => {
  assert.match(source, /批量输出/);
  assert.match(source, /单个报告编辑|右侧编辑抽屉/);
  assert.match(source, /生成时间/);
  assert.match(source, /报告编号/);
  assert.match(source, /当前打印内容/);
  assert.match(source, /教师评价/);
});

test('lets the batch list open a single report editing context directly', () => {
  assert.match(source, /编辑此份/);
  assert.match(source, /已选报告/);
  assert.match(source, /未选择报告时可先在批量列表中点击“编辑此份”/);
});

test('places single-report editing in a dedicated right-side drawer area', () => {
  assert.match(source, /右侧编辑抽屉/);
  assert.match(source, /单张导出/);
  assert.match(source, /教师评价快捷编辑/);
});

test('keeps batch export as a separate action bar that appears for selections', () => {
  assert.match(source, /批量操作条/);
  assert.ok(source.includes('\u5f53\u524d\u8303\u56f4'));
  assert.match(source, /批量导出/);
});

test('removes long helper copy from the top area and keeps controls in horizontal groups', () => {
  assert.doesNotMatch(source, /单份导出与教师评价编辑集中放在右侧编辑抽屉，主页面只保留批量操作。/);
  assert.doesNotMatch(source, /先批量勾选，再直接导出；需要微调时再打开单个报告编辑。/);
  assert.match(source, /选择报告/);
  assert.match(source, /图片模板/);
});

test('top selector frames itself as quick positioning for a single report', () => {
  assert.match(source, /快速定位单份报告/);
  assert.match(source, /快速定位单份报告\.{3}|快速定位单份报告……/);
});

test('report selector and selected summary include time plus a longer batch-distinguishing id', () => {
  assert.match(source, /\{r\.student_name\} \| \{formatReportTimestamp\(r\.id\.split\('_'\)\[1\] \|\| ''\)\}/);
  assert.match(source, /报告编号：\{selectedReportSummary\.id\}/);
  assert.doesNotMatch(source, /报告编号：\{shortSubmissionId\(selectedReportSummary\.id\)\}/);
});

test('report timestamp formatter supports compact submission id timestamps', () => {
  assert.match(source, /compactMatch = trimmed\.match\(\/\^\(\\d\{14\}\)\$\/\)|compactMatch = trimmed\.match\(\/\^\\d\{14\}\$\/\)/);
  assert.match(source, /trimmed\.slice\(0, 4\)/);
  assert.match(source, /trimmed\.slice\(4, 6\)/);
  assert.match(source, /trimmed\.slice\(6, 8\)/);
  assert.match(source, /trimmed\.slice\(8, 10\)/);
  assert.match(source, /trimmed\.slice\(10, 12\)/);
});

test('reading comparison prefers backend reading_words and does not spread low-factor color by token name', () => {
  assert.match(source, /serverReadingWords/);
  assert.match(source, /reading_words/);
  assert.match(source, /if \(Array\.isArray\(serverReadingWords\) && serverReadingWords\.length > 0\)/);
  assert.doesNotMatch(source, /lowFactorWordSet\.has\(token\)/);
});

test('batch export action bar exposes export scope controls for all, grade, and class', () => {
  assert.match(source, /导出范围/);
  assert.match(source, /全部/);
  assert.match(source, /按年级/);
  assert.match(source, /按班级/);
});

test('batch export action bar can show grade and class selectors', () => {
  assert.match(source, /selectedExportGrade/);
  assert.match(source, /selectedExportClass/);
  assert.match(source, /availableGrades/);
  assert.match(source, /availableClasses/);
});


test('checkbox list is framed as manual review and not as the batch export driver', () => {
  assert.ok(source.includes('\u4ec5\u4f9b\u4eba\u5de5\u6838\u5bf9')); 
  assert.ok(!source.includes('\u52fe\u9009\u4ec5\u7528\u4e8e\u4eba\u5de5\u6838\u5bf9\uff0c\u4e0e\u6279\u91cf\u5bfc\u51fa\u8303\u56f4\u65e0\u5173')); 
});

test('batch export action bar clarifies that scope controls export behavior', () => {
  assert.ok(source.includes('\u6279\u91cf\u5bfc\u51fa\u4ec5\u6309\u4e0a\u65b9\u8303\u56f4\u6267\u884c')); 
});


test('select-all control is visually de-emphasized as a secondary manual-review affordance', () => {
  assert.ok(source.includes('bg-transparent')); 
  assert.ok(source.includes('border-white/5')); 
  assert.ok(source.includes('text-xs text-gray-400')); 
});

test('manual review header groups title, helper copy, and select-all affordance in one row', () => {
  const headerStart = source.indexOf('mb-3 flex items-center justify-between gap-3');
  const titleIndex = source.indexOf('\u4eba\u5de5\u6838\u5bf9\u5217\u8868', headerStart);
  const helperIndex = source.indexOf('\u4ec5\u4f9b\u4eba\u5de5\u6838\u5bf9', headerStart);
  const selectAllIndex = source.indexOf('\u5168\u9009', headerStart);

  assert.ok(headerStart >= 0);
  assert.ok(titleIndex > headerStart);
  assert.ok(helperIndex > titleIndex);
  assert.ok(selectAllIndex > helperIndex);
  assert.ok(source.includes('text-[11px] text-gray-500'));
  assert.ok(source.includes('flex items-center gap-1.5'));
});

test('manual review label appears only once to avoid duplicate section framing', () => {
  const matches = source.match(/\u4eba\u5de5\u6838\u5bf9\u5217\u8868/g) ?? [];
  assert.equal(matches.length, 1);
});

test('score overview uses a centered overall score with surrounding sub-score cards', () => {
  assert.match(source, /score-overview-radial-shell/);
  assert.match(source, /score-overview-overall-core/);
  assert.match(source, /score-overview-overall-copy absolute inset-0 flex items-center justify-center/);
  assert.match(source, /score-overview-overall-copy-stack flex -translate-y-\[3px\] flex-col items-center justify-center gap-0\.5 text-center/);
  assert.match(source, /defaultExportOverallScoreClass/);
  assert.match(source, /score-overview-overall-score inline-flex min-w-\[3ch\] items-center justify-center tabular-nums \$\{defaultExportOverallScoreClass\} font-bold leading-none/);
  assert.match(source, /defaultExportOverallLabelClass/);
  assert.match(source, /score-overview-overall-label text-center \$\{defaultExportOverallLabelClass\}/);
  assert.match(source, /score-overview-subscore-grid/);
  assert.match(source, /score-overview-subscore-card/);
  assert.match(source, /<svg className="h-full w-full -rotate-90 transform" viewBox="0 0 128 128">/);
  assert.match(source, /综合评价/);
  assert.match(source, /发音/);
  assert.match(source, /语调/);
  assert.match(source, /流利度/);
  assert.match(source, /完整度/);
  assert.doesNotMatch(source, /<div className="grid grid-cols-2 gap-2 flex-1">/);
});

test('pronunciation diagnosis uses a compact chip layout with word-phoneme groupings', () => {
  assert.match(source, /建议重点练习的单词与音素/);
  assert.match(source, /pronunciation-focus-title-marker/);
  assert.match(source, /pronunciation-focus-chip-wrap/);
  assert.match(source, /pronunciation-focus-chip-item/);
  assert.match(source, /pronunciation-focus-chip-word/);
  assert.match(source, /pronunciation-focus-chip-phoneme/);
  assert.match(source, /pronunciation-focus-chip-high/);
  assert.match(source, /pronunciation-focus-chip-medium/);
  assert.match(source, /pronunciation-focus-chip-low/);
  assert.match(source, /pronunciation-focus-footnote/);
  assert.doesNotMatch(source, /建议重点练习的单词：/);
  assert.doesNotMatch(source, /mt-1 space-y-1\.5/);
});

test('report content modules share a reusable section header system', () => {
  assert.match(source, /type ReportSectionTone =/);
  assert.match(source, /function ReportSectionHeader\(/);
  assert.match(source, /report-section-header/);
  assert.match(source, /report-section-header-marker/);
  assert.match(source, /title=\"总分概览\"/);
  assert.match(source, /title=\"朗读对照\"/);
  assert.match(source, /title=\"核心发音诊断\"/);
  assert.match(source, /title=\"综合反馈\"/);
  assert.match(source, /title=\"流利度分析\"/);
  assert.match(source, /title=\"语调分析\"/);
  assert.match(source, /title=\"完整度分析\"/);
  assert.match(source, /title=\"迟疑分析\"/);
});

test('report content uses unified secondary heading and body rhythm classes', () => {
  assert.match(source, /report-section-subtitle/);
  assert.match(source, /report-section-body-stack/);
  assert.match(source, /教师评价/);
});

test('print layout keeps report width inside the A4 printable area instead of full-page 210mm', () => {
  assert.match(source, /@page \{ size: A4; margin: 8mm; \}/);
  assert.doesNotMatch(source, /html, body \{ width: 210mm; \}/);
  assert.match(source, /width:\s*194mm\s*!important|width:\s*calc\(210mm - 16mm\)\s*!important/);
});

test('report card stretches to the full printable A4 height and distributes sections vertically', () => {
  assert.match(source, /report-print-root capture-template-\$\{captureTemplate\} rounded-lg shadow-2xl mx-auto flex flex-col print:shadow-none print:rounded-none/);
  assert.match(source, /ref=\{reportBodyRef\}/);
  assert.match(source, /data-density-mode=\{reportDensityMode\}/);
  assert.match(source, /data-default-export-layout=\{isDefaultExportLayout \? 'true' : 'false'\}/);
  assert.match(source, /className=\"flex flex-1 flex-col text-gray-800\"/);
  assert.match(source, /min-height:\s*calc\(297mm - 16mm\)\s*;/);
  assert.match(source, /const stageHeightPx = EXPORT_A4_PRINTABLE_HEIGHT_PX/);
  assert.match(source, /height:\s*`\$\{stageHeightPx\}px`/);
  assert.match(source, /const contentMinHeightPx = Math\.max\(0, stageHeightPx - verticalPaddingPx\)/);
  assert.match(source, /minHeight:\s*`\$\{contentMinHeightPx\}px`/);
});

test('report builder derives a sparse-vs-normal density mode from report content signals', () => {
  assert.match(source, /function getReportDensityMode\(/);
  assert.match(source, /type ReportDensityMode = 'normal' \| 'sparse'/);
  assert.match(source, /readingLineCount/);
  assert.match(source, /focusItemCount/);
  assert.match(source, /feedbackLength/);
  assert.match(source, /selectedModules\.length/);
  assert.match(source, /const reportDensityMode = useMemo<ReportDensityMode>/);
});

test('sparse mode enlarges the report shell and header rhythm without changing A4 width', () => {
  assert.match(source, /reportDensityMode === 'sparse' \? 'space-y-6'/);
  assert.match(source, /reportDensityMode === 'sparse' \? 'pb-5'/);
  assert.match(source, /reportDensityMode === 'sparse' \? 'text-\[24px\]'/);
  assert.match(source, /reportDensityMode === 'sparse' \? 'mt-2 text-\[15px\]'/);
});

test('sparse mode enlarges the score overview core and pronunciation chips', () => {
  assert.match(source, /reportDensityMode === 'sparse' \? 'gap-5 print:gap-4'/);
  assert.match(source, /reportDensityMode === 'sparse' \? 'h-\[164px\] w-\[164px\] print:h-\[150px\] print:w-\[150px\]'/);
  assert.match(source, /reportDensityMode === 'sparse' \? 'rounded-\[18px\] px-4 py-3\.5'/);
  assert.match(source, /reportDensityMode === 'sparse' \? 'mt-3 gap-2\.5'/);
  assert.match(source, /reportDensityMode === 'sparse' \? 'gap-2 rounded-full px-4 py-2\.5'/);
});

test('sparse mode enlarges the feedback block and body rhythm instead of adding filler space', () => {
  assert.match(source, /reportDensityMode === 'sparse' \? 'space-y-4'/);
  assert.match(
    source,
    /const feedbackTextClass = reportDensityMode === 'sparse'[\s\S]*rounded-\[16px\] border border-gray-100 bg-white\/80 px-4\.5 py-3\.5 text-\[16px\] leading-8 text-gray-700 whitespace-pre-line/,
  );
  assert.doesNotMatch(source, /bottom-filler|spacer-block|fake-padding/);
});

test('sparse mode thickens overview, reading, and feedback modules instead of only enlarging text', () => {
  assert.match(source, /reportDensityMode === 'sparse' \? 'min-h-\[248px\]'/);
  assert.match(source, /reportDensityMode === 'sparse' \? 'min-h-\[210px\]'/);
  assert.match(source, /reportDensityMode === 'sparse' \? 'text-\[15px\] leading-\[2\.15\]'/);
  assert.match(source, /reportDensityMode === 'sparse' \? 'min-h-\[190px\][^']*'/);
});

test('sparse mode can be triggered by measured content fill instead of heuristics alone', () => {
  assert.match(source, /const reportBodyRef = useRef<HTMLDivElement \| null>\(null\);/);
  assert.match(source, /const \[measuredContentFillRatio, setMeasuredContentFillRatio\] = useState<number \| null>\(null\);/);
  assert.match(source, /useLayoutEffect\(\(\) => \{/);
  assert.match(source, /const printableHeightPx = reportRef\.current\.clientWidth \* \(281 \/ 194\);/);
  assert.match(source, /setMeasuredContentFillRatio\(contentHeightPx \/ printableHeightPx\);/);
  assert.match(source, /if \(measuredContentFillRatio !== null && measuredContentFillRatio < 0\.93\) return 'sparse';/);
});

test('report density debug information is kept off the visible report header', () => {
  assert.match(source, /data-density-mode=\{reportDensityMode\}/);
  assert.doesNotMatch(source, /密度模式/);
  assert.doesNotMatch(source, /rounded-full border border-slate-200 bg-slate-50 px-2 py-0\.5 text-\[11px\] font-semibold tracking-\[0\.06em\] text-slate-500[\s\S]*densityFillDebugLabel/);
});

test('default four-module export layout is detected separately from manual add-on compositions', () => {
  assert.match(source, /const DEFAULT_EXPORT_MODULE_IDS = \['score_overview', 'text_highlight', 'pronunciation_diagnosis', 'ai_feedback'\]/);
  assert.match(source, /const isDefaultExportLayout = useMemo/);
  assert.match(source, /selectedModules\.length === DEFAULT_EXPORT_MODULE_IDS\.length/);
  assert.match(source, /selectedModules\.every\(\(moduleId\) => DEFAULT_EXPORT_MODULE_IDS\.includes\(moduleId\)\)/);
  assert.match(source, /data-default-export-layout=\{isDefaultExportLayout \? 'true' : 'false'\}/);
});

test('default four-module export layout exposes dedicated sizing hooks without changing manual module paths', () => {
  assert.match(source, /defaultExportOverviewSectionClass/);
  assert.match(source, /defaultExportOverviewLabelClass/);
  assert.match(source, /defaultExportOverviewMetricScoreClass/);
  assert.match(source, /defaultExportOverallScoreClass/);
  assert.match(source, /defaultExportOverallLabelClass/);
  assert.match(source, /defaultExportReadingSectionClass/);
  assert.match(source, /defaultExportPronunciationSectionClass/);
  assert.match(source, /defaultExportFeedbackSectionClass/);
  assert.match(source, /defaultExportReadingTextClass/);
  assert.match(source, /defaultExportFeedbackTextClass/);
  assert.match(source, /default-export-score-overview/);
  assert.match(source, /default-export-reading/);
  assert.match(source, /default-export-pronunciation/);
  assert.match(source, /default-export-feedback/);
});

test('default four-module export uses larger heights and typography than the generic report layout', () => {
  assert.match(source, /defaultExportBodySpacingClass = isDefaultExportLayout \? 'default-export-body space-y-8'/);
  assert.match(source, /defaultExportOverviewSectionClass = isDefaultExportLayout \? 'default-export-score-overview min-h-\[300px\] px-5\.5 py-5\.5'/);
  assert.match(source, /defaultExportOverviewCoreClass = isDefaultExportLayout \? 'h-\[198px\] w-\[198px\] print:h-\[184px\] print:w-\[184px\]'/);
  assert.match(source, /defaultExportReadingSectionClass = isDefaultExportLayout \? 'default-export-reading min-h-\[452px\] px-6\.5 py-6\.5'/);
  assert.match(source, /defaultExportReadingTextClass = isDefaultExportLayout \? 'text-\[19px\] leading-\[2\.38\]'/);
  assert.match(source, /defaultExportFeedbackSectionClass = isDefaultExportLayout \? 'default-export-feedback min-h-\[372px\] px-6\.5 py-6\.5'/);
  assert.match(source, /defaultExportFeedbackTextClass = isDefaultExportLayout[\s\S]*text-\[19px\] leading-\[2\.26\]/);
});
