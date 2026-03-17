import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('./ReportBuilder.tsx', import.meta.url), 'utf8');
const handleCaptureBody = source.match(/const handleCapture = async \(\) => \{([\s\S]*?)\n    \};/m)?.[1] ?? '';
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

test('export image height is driven by report content instead of forcing a full A4 canvas', () => {
  assert.match(source, /const heightPx = Math\.ceil\(Math\.max\(clonedReport\.scrollHeight, stage\.scrollHeight\)\)/);
  assert.doesNotMatch(source, /Math\.max\(\s*EXPORT_A4_HEIGHT_PX,/);
});

test('export hides integrated-feedback edit controls but keeps teacher feedback content', () => {
  assert.match(source, /className="mb-2 flex flex-wrap items-start justify-between gap-2 export-hidden"/);
  assert.match(source, /教师评价/);
  assert.match(source, /已更新/);
});

test('score overview cards use Chinese labels for fluency and completeness in the printable report', () => {
  assert.match(source, /\{ label: '流利度', score: reportData\.scores\.fluency_100, color: '#F59E0B' \}/);
  assert.match(source, /\{ label: '完整度', score: completenessDisplayScore, color: '#A855F7' \}/);
  assert.doesNotMatch(source, /\{ label: 'Fluency', score: reportData\.scores\.fluency_100, color: '#F59E0B' \}/);
  assert.doesNotMatch(source, /\{ label: 'Completeness', score: completenessDisplayScore, color: '#A855F7' \}/);
});

test('single export saves through the backend endpoint by default', () => {
  assert.ok(handleCaptureBody, 'expected to find handleCapture body');
  assert.match(handleCaptureBody, /\/api\/report-export\/save/);
  assert.match(handleCaptureBody, /fetchWithTimeout\(/);
  assert.doesNotMatch(handleCaptureBody, /showSaveFilePicker/);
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

test('export notice UI renders a copy-path action for enriched success states', () => {
  assert.match(source, /title\?: string/);
  assert.match(source, /copyValue\?: string/);
  assert.match(source, /navigator\.clipboard\.writeText/);
  assert.match(source, /copyLabel/);
});

test('export buttons expose local loading and success states near the trigger controls', () => {
  assert.match(source, /const \[singleExportStatus, setSingleExportStatus\]/);
  assert.match(source, /const \[batchExportStatus, setBatchExportStatus\]/);
  assert.match(source, /singleExportButtonLabel = singleExportStatus === 'saving' \? '导出中\.\.\.'/);
  assert.match(source, /singleExportStatus === 'saved' \? '已保存'/);
  assert.match(source, /batchExportStatus === 'saving'/);
  assert.match(source, /`导出中 \${batchProgress\.current}\/\${batchProgress\.total}`/);
  assert.match(source, /`已保存 \${batchExportSavedCount} 份`/);
});

test('export controls render helper copy directly under the buttons after save completes', () => {
  assert.match(source, /const exportStatusHint = useMemo/);
  assert.match(source, /已保存到后端输出目录/);
  assert.match(source, /已保存到后端输出目录，共 \{batchExportSavedCount\} 份/);
  assert.match(source, /className="mt-2 min-h-\[20px\] text-xs font-medium text-emerald-300\/90"/);
});

test('export button feedback stays visible and includes explicit error states', () => {
  assert.match(source, /setSingleExportStatus\] = useState<[^>]*'error'[^>]*>\('idle'\)/);
  assert.match(source, /setBatchExportStatus\] = useState<[^>]*'partial'[^>]*'error'[^>]*>\('idle'\)/);
  assert.match(source, /singleExportStatus === 'error' \? '导出失败'/);
  assert.match(source, /batchExportStatus === 'error'/);
  assert.match(source, /'导出失败，请重试'/);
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
  assert.match(source, /Designed by Leo © 2026/);
  assert.doesNotMatch(source, /Generated by SpeechMaster © 2026/);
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
  assert.doesNotMatch(source, /<div className="text-sm text-gray-600">弱读音素:<\/div>/);
});
