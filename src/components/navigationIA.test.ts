import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('./Navigation.tsx', import.meta.url), 'utf8');

test('top navigation follows the workbench-first information architecture', () => {
  assert.match(source, /label:\s*'工作台'/);
  assert.match(source, /label:\s*'报告中心'/);
  assert.match(source, /label:\s*'历史记录'/);
  assert.match(source, /label:\s*'Word Clips'/);
  assert.match(source, /label:\s*'工具'/);
});

test('legacy Dashboard Pro label is removed from the primary navigation', () => {
  assert.doesNotMatch(source, />\s*Dashboard Pro\s*</);
  assert.doesNotMatch(source, />\s*Dashboard\s*</);
});

test('diagnostics is demoted behind the tools entry instead of remaining a primary peer', () => {
  assert.match(source, /to:\s*'\/tools\/diagnostics'/);
  assert.doesNotMatch(source, /label:\s*'Diagnostics'/);
});
