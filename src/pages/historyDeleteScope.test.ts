import test from 'node:test';
import assert from 'node:assert/strict';

import { filterReportsForDeleteScope, normalizeDeleteScopeSelection } from './historyDeleteScope.ts';

const reports = [
  { id: '1', student_name: '张三_六年级6班_一单元' },
  { id: '2', student_name: '李四_六年级8班_一单元' },
  { id: '3', student_name: '王五_五年级2班_一单元' },
];

test('filterReportsForDeleteScope returns all reports for all mode', () => {
  const result = filterReportsForDeleteScope(reports, 'all', '', '');
  assert.equal(result.length, 3);
});

test('filterReportsForDeleteScope filters by grade', () => {
  const result = filterReportsForDeleteScope(reports, 'grade', '六年级', '');
  assert.deepEqual(result.map((item) => item.id), ['1', '2']);
});

test('filterReportsForDeleteScope filters by class', () => {
  const result = filterReportsForDeleteScope(reports, 'class', '六年级', '六年级8班');
  assert.deepEqual(result.map((item) => item.id), ['2']);
});

test('normalizeDeleteScopeSelection falls back to first remaining grade and class', () => {
  const result = normalizeDeleteScopeSelection(
    ['六年级', '五年级'],
    ['六年级6班', '六年级8班'],
    'class',
    '四年级',
    '四年级1班',
  );
  assert.deepEqual(result, {
    gradeName: '六年级',
    className: '六年级6班',
  });
});

test('normalizeDeleteScopeSelection clears class when no classes remain', () => {
  const result = normalizeDeleteScopeSelection(
    ['六年级'],
    [],
    'class',
    '六年级',
    '六年级8班',
  );
  assert.deepEqual(result, {
    gradeName: '六年级',
    className: '',
  });
});
