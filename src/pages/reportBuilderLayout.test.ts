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
  assert.match(source, /选中后可直接批量导出/);
  assert.match(source, /批量导出/);
});

test('removes long helper copy from the top area and keeps controls in horizontal groups', () => {
  assert.doesNotMatch(source, /单份导出与教师评价编辑集中放在右侧编辑抽屉，主页面只保留批量操作。/);
  assert.doesNotMatch(source, /先批量勾选，再直接导出；需要微调时再打开单个报告编辑。/);
  assert.match(source, /选择报告/);
  assert.match(source, /图片模板/);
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
