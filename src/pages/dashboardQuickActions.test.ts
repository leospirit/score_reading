import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('./Dashboard.tsx', import.meta.url), 'utf8');

test('homepage quick actions expose the teacher workflow entries', () => {
  assert.match(source, /开始分析/);
  assert.match(source, /企业微信推送/);
  assert.match(source, /报告导出/);
  assert.match(source, /Word Clips/);
});

test('homepage quick actions deep-link export and push flows into the report center', () => {
  assert.match(source, /\/report-center\?mode=push/);
  assert.match(source, /\/report-center\?mode=export/);
});
