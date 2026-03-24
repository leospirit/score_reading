import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('./ReportBuilder.tsx', import.meta.url), 'utf8');
const serverSource = readFileSync('D:/score_reading_fresh/server.py', 'utf8');
const handleCaptureBody = source.match(/const handleCapture = async \(\) => \{([\s\S]*?)\n    \};/m)?.[1] ?? '';
const handleSaveAsBody = source.match(/const handleSaveAs = async \(\) => \{([\s\S]*?)\n    \};/m)?.[1] ?? '';
const handleBatchGenerateBody = source.match(/const handleBatchGenerate = async \(\) => \{([\s\S]*?)\n    \};/m)?.[1] ?? '';
const renderReportImageBlobBody = source.match(/const renderReportImageBlob = useCallback\(async \(\): Promise<Blob> => \{([\s\S]*?)\n    \}, \[/m)?.[1] ?? '';

test('export rendering uses the detached cloned report canvas with template padding preserved', () => {
  assert.ok(renderReportImageBlobBody, 'expected to find renderReportImageBlob body');
  assert.match(source, /createDetachedExportStage/);
  assert.match(source, /document\.body\.appendChild\(stage\)/);
  assert.match(renderReportImageBlobBody, /toBlob\(clonedReport/);
  assert.doesNotMatch(renderReportImageBlobBody, /toBlob\(stage/);
  assert.doesNotMatch(renderReportImageBlobBody, /padding:\s*'0'/);
  assert.doesNotMatch(source, /dynamicHeightPx = Math\.ceil\(\(sourceHeightPx \* widthPx\) \/ sourceWidthPx\)/);
});

test('export image height keeps at least an A4 printable canvas even when content is short', () => {
  assert.match(source, /const EXPORT_A4_PRINTABLE_HEIGHT_PX = Math\.ceil\(EXPORT_A4_WIDTH_PX \* \(281 \/ 194\)\)/);
  assert.match(source, /const heightPx = Math\.ceil\(Math\.max\(clonedReport\.scrollHeight, stage\.scrollHeight, EXPORT_A4_PRINTABLE_HEIGHT_PX\)\)/);
});

test('export hides integrated-feedback edit controls but keeps teacher feedback content', () => {
  assert.match(source, /<ReportSectionHeader\s+title="综合反馈"/);
  assert.match(source, /className="export-hidden mb-2"/);
  assert.ok(source.includes('教师评价'));
  assert.ok(source.includes('已更新'));
});

test('score overview cards use Chinese labels for fluency and completeness in the printable report', () => {
  assert.match(source, /score-overview-subscore-card/);
  assert.ok(source.includes("label: '流利度'"));
  assert.ok(source.includes("label: '完整度'"));
  assert.doesNotMatch(source, /label: 'Fluency'/);
  assert.doesNotMatch(source, /label: 'Completeness'/);
});

test('single export saves through the backend endpoint by default', () => {
  assert.ok(handleCaptureBody, 'expected to find handleCapture body');
  assert.match(handleCaptureBody, /\/api\/report-export\/save/);
  assert.match(handleCaptureBody, /fetchWithTimeout\(/);
  assert.doesNotMatch(handleCaptureBody, /showSaveFilePicker/);
});

test('single export exposes a separate save-as action next to the default export button', () => {
  assert.match(source, /另存为\.\.\./);
  assert.match(source, /const \[localSaveStatus, setLocalSaveStatus\]/);
  assert.ok(handleSaveAsBody, 'expected to find handleSaveAs body');
});

test('save-as uses browser download flow instead of the backend export save endpoint', () => {
  assert.ok(handleSaveAsBody, 'expected to find handleSaveAs body');
  assert.match(handleSaveAsBody, /URL\.createObjectURL/);
  assert.match(handleSaveAsBody, /document\.createElement\('a'\)/);
  assert.doesNotMatch(handleSaveAsBody, /\/api\/report-export\/save/);
});

test('single export success notice uses backend save result details', () => {
  assert.ok(handleCaptureBody, 'expected to find handleCapture body');
  assert.match(handleCaptureBody, /saved_path|file_name|directory/);
  assert.match(handleCaptureBody, /setActionNotice\(\{\s*type: 'success'/);
  assert.match(handleCaptureBody, /title:/);
  assert.match(handleCaptureBody, /copyValue:/);
});

test('batch export saves through the backend batch endpoint by default', () => {
  assert.ok(handleBatchGenerateBody, 'expected to find handleBatchGenerate body');
  assert.match(handleBatchGenerateBody, /\/api\/report-export\/save-batch/);
  assert.match(handleBatchGenerateBody, /fetchWithTimeout\(/);
  assert.doesNotMatch(handleBatchGenerateBody, /showDirectoryPicker/);
  assert.doesNotMatch(handleBatchGenerateBody, /reports_batch_/);
});

test('batch export uploads report images in chunks to avoid oversized requests', () => {
  assert.match(source, /const BATCH_EXPORT_REQUEST_CHUNK_SIZE = \d+;/);
  assert.match(handleBatchGenerateBody, /for \(let start = 0; start < exportItems\.length; start \+= BATCH_EXPORT_REQUEST_CHUNK_SIZE\)/);
  assert.match(handleBatchGenerateBody, /const chunk = exportItems\.slice\(start, start \+ BATCH_EXPORT_REQUEST_CHUNK_SIZE\);/);
  assert.match(handleBatchGenerateBody, /body: JSON\.stringify\(\{ items: chunk \}\)/);
});

test('batch export success notice uses backend save summary details', () => {
  assert.ok(handleBatchGenerateBody, 'expected to find handleBatchGenerate body');
  assert.match(handleBatchGenerateBody, /saved_count|directory/);
  assert.match(handleBatchGenerateBody, /setActionNotice\(\{\s*type: 'success'/);
  assert.match(handleBatchGenerateBody, /title:/);
  assert.match(handleBatchGenerateBody, /copyValue:/);
});

test('batch export success notice prioritizes export scope summary and archive root detail', () => {
  assert.match(source, /const batchExportScopeSummary = useMemo/);
  assert.ok(handleBatchGenerateBody.includes("message: `已导出 ${savedCount} 份，范围：${batchExportScopeSummary}。`"));
  assert.ok(handleBatchGenerateBody.includes("detail: directory ? `归档根目录：${directory}` : `已保存 ${savedCount} 份报告图片。`"));
});

test('batch export partial notice also includes scope summary and archive root detail', () => {
  assert.match(handleBatchGenerateBody, /type: 'info'/);
  assert.ok(handleBatchGenerateBody.includes("title: '部分导出成功'"));
  assert.ok(handleBatchGenerateBody.includes("message: `已导出 ${savedCount} 份，范围：${batchExportScopeSummary}；失败 ${errorList.length} 份。`"));
  assert.ok(handleBatchGenerateBody.includes("directory ? `归档根目录：${directory}` : ''"));
  assert.ok(handleBatchGenerateBody.includes("errorList.length > 0 ? `失败名单：${errorList.join(', ')}` : ''"));
});

test('export notice UI renders a copy-path action for enriched success states', () => {
  assert.match(source, /title\?: string/);
  assert.match(source, /copyValue\?: string/);
  assert.match(source, /navigator\.clipboard\.writeText/);
  assert.match(source, /copyLabel/);
});

test('export notice UI renders an open-directory action for export success states', () => {
  assert.match(source, /openValue\?: string/);
  assert.match(source, /openLabel\?: string/);
  assert.match(source, /handleOpenNoticeDirectory/);
  assert.match(source, /api\/report-export\/open-directory/);
});

test('export buttons expose local loading and success states near the trigger controls', () => {
  assert.match(source, /const \[singleExportStatus, setSingleExportStatus\]/);
  assert.match(source, /const \[batchExportStatus, setBatchExportStatus\]/);
  assert.ok(source.includes("singleExportButtonLabel = singleExportStatus === 'saving' ? '导出中...'"));
  assert.ok(source.includes("singleExportStatus === 'saved' ? '已保存'"));
  assert.match(source, /batchExportStatus === 'saving'/);
  assert.ok(source.includes("`导出中 ${batchProgress.current}/${batchProgress.total}`"));
  assert.ok(source.includes("`已保存 ${batchExportSavedCount} 份`"));
});

test('export controls render helper copy directly under the buttons after save completes', () => {
  assert.match(source, /const exportStatusHint = useMemo/);
  assert.ok(source.includes("已保存 {batchExportSavedCount} 份，范围：{batchExportScopeSummary}"));
  assert.match(source, /className="mt-2 min-h-\[20px\] text-xs font-medium text-emerald-300\/90"/);
});

test('export status hint keeps partial batch exports aligned with scope-aware success messaging', () => {
  assert.ok(source.includes("if (batchExportStatus === 'saved') return `已保存 ${batchExportSavedCount} 份，范围：${batchExportScopeSummary}`;"));
  assert.ok(source.includes("if (batchExportStatus === 'partial') return `已保存 ${batchExportSavedCount} 份，范围：${batchExportScopeSummary}；部分失败`;"));
});


test('batch export button uses a warning gradient for partial success instead of full success green', () => {
  assert.match(source, /batchExportStatus === 'saved'\s*\?\s*'from-emerald-500 to-green-500'/);
  assert.match(source, /batchExportStatus === 'partial'\s*\?\s*'from-amber-500 to-orange-500'/);
  assert.doesNotMatch(source, /batchExportStatus === 'saved' \|\| batchExportStatus === 'partial'\s*\n\s*\?\s*'from-emerald-500 to-green-500'/);
});
test('export button feedback stays visible and includes explicit error states', () => {
  assert.match(source, /setSingleExportStatus\] = useState<[^>]*'error'[^>]*>\('idle'\)/);
  assert.match(source, /setBatchExportStatus\] = useState<[^>]*'partial'[^>]*'error'[^>]*>\('idle'\)/);
  assert.ok(source.includes("singleExportStatus === 'error' ? '导出失败'"));
  assert.match(source, /batchExportStatus === 'error'/);
  assert.ok(source.includes("'导出失败，请重试'"));
  assert.doesNotMatch(source, /scheduleExportStatusReset/);
  assert.doesNotMatch(source, /exportStatusResetTimerRef/);
});

test('switching to another student resets single-export button feedback', () => {
  assert.match(source, /useEffect\(\(\) => \{\s*setSingleExportStatus\('idle'\);[\s\S]*setBatchExportStatus\('idle'\);[\s\S]*setBatchExportSavedCount\(0\);[\s\S]*\}, \[selectedReportId\]\)/);
});

test('changing the batch selection resets batch-export button feedback', () => {
  assert.match(source, /useEffect\(\(\) => \{\s*setBatchExportStatus\('idle'\);[\s\S]*setBatchExportSavedCount\(0\);[\s\S]*\}, \[selectedReportIds\]\)/);
});

test('printable report footer uses the personalized Designed by Leo credit', () => {
  assert.ok(source.includes('Designed by Leo © 2026'));
  assert.ok(!source.includes('Generated by SpeechMaster © 2026'));
});

test('export-only teacher feedback strips a leading [ge] prefix from the cloned printable content', () => {
  assert.match(source, /data-export-feedback-content/);
  assert.match(source, /querySelectorAll\('\[data-export-feedback-content\]'\)/);
  assert.match(source, /sanitizeExportFeedbackText/);
  assert.match(source, /replace\(\/\^\\s\*\\\[ge\\\]\\s\*\/i,\s*''\)/);
});

test('pronunciation diagnosis pairs focus words with phonemes matched through alignment in_word evidence', () => {
  assert.match(source, /const focusWordPhonemePairs = useMemo/);
  assert.match(source, /alignment\?\.phonemes/);
  assert.match(source, /in_word/);
  assert.match(source, /focusWordPhonemePairs\.map/);
  assert.doesNotMatch(source, /<div className="text-sm text-gray-600">寮辫闊崇礌:<\/div>/);
});

test('batch export defines scope state and derived target ids for all, grade, and class ranges', () => {
  assert.match(source, /const \[batchExportScope, setBatchExportScope\] = useState<'all' \| 'grade' \| 'class'>\('all'\)/);
  assert.match(source, /const \[selectedExportGrade, setSelectedExportGrade\] = useState\(''\)/);
  assert.match(source, /const \[selectedExportClass, setSelectedExportClass\] = useState\(''\)/);
  assert.match(source, /const batchExportTargetIds = useMemo/);
  assert.match(source, /batchExportScope === 'grade'/);
  assert.match(source, /batchExportScope === 'class'/);
});

test('batch export button label reflects export scope instead of only checkbox count', () => {
  assert.ok(source.includes("const batchExportScopeLabel = batchExportScope === 'grade'"));
  assert.ok(source.includes("selectedExportGrade ||"));
  assert.ok(source.includes(": batchExportScope === 'class'"));
  assert.ok(source.includes("selectedExportClass ||"));
  assert.ok(source.includes("const batchExportButtonLabel = batchExportStatus === 'saving'"));
});

test('single export sends class metadata to the backend save endpoint for archive routing', () => {
  assert.ok(handleCaptureBody, 'expected to find handleCapture body');
  assert.match(handleCaptureBody, /class_name:/);
  assert.match(handleCaptureBody, /parseClassNameFromReportItem/);
});

test('batch export sends per-report class metadata for archive routing', () => {
  assert.ok(handleBatchGenerateBody, 'expected to find handleBatchGenerate body');
  assert.match(handleBatchGenerateBody, /class_name:/);
  assert.match(handleBatchGenerateBody, /parseClassNameFromReportItem\(report\)/);
});

test('backend export save models and helpers archive files under grade and class folders', () => {
  assert.match(serverSource, /class ReportExportSaveRequest\(BaseModel\):[\s\S]*class_name: Optional\[str\] = None/);
  assert.match(serverSource, /class ReportExportBatchSaveItem\(BaseModel\):[\s\S]*class_name: Optional\[str\] = None/);
  assert.match(serverSource, /def _build_report_export_archive_dir\(class_name: Optional\[str\]\) -> Path:/);
  assert.match(serverSource, /archive_dir = _build_report_export_archive_dir\(class_name\)/);
});

test('backend exposes an export-directory opener endpoint guarded to the export root', () => {
  assert.match(serverSource, /class ReportExportOpenDirectoryRequest\(BaseModel\):[\s\S]*directory: str/);
  assert.match(serverSource, /def _open_report_export_directory\(directory: str\) -> Path:/);
  assert.match(serverSource, /requested_path\.relative_to\(export_dir\)/);
  assert.match(serverSource, /@app\.post\(\"\/api\/report-export\/open-directory\"\)/);
});

test('default four-module export applies a dedicated A4 fill mode while manual modules stay on the current path', () => {
  assert.match(source, /data-default-export-layout=\{isDefaultExportLayout \? 'true' : 'false'\}/);
  assert.match(source, /defaultExportSurfaceClass/);
  assert.match(source, /defaultExportBodySpacingClass/);
  assert.match(source, /default-export-surface/);
  assert.match(source, /default-export-body/);
  assert.match(source, /isDefaultExportLayout \? defaultExportSurfaceClass : ''/);
  assert.match(source, /isDefaultExportLayout \? defaultExportBodySpacingClass : reportBodySpacingClass/);
});

