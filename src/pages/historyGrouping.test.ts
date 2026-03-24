import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deriveHistoryGroupMeta, groupReportsByGradeAndClass } from './historyGrouping.ts';

const source = readFileSync(resolve(dirname(fileURLToPath(import.meta.url)), 'History.tsx'), 'utf8');

test('derives grade and class from report naming variants', () => {
  assert.deepEqual(
    deriveHistoryGroupMeta({
      student_name: '李宛迅',
      display_name: '李宛迅_六年级8班_一单元',
      original_filename: '李宛迅_六年级8班_一单元.png',
    }),
    { gradeName: '六年级', className: '六年级8班' },
  );

  assert.deepEqual(
    deriveHistoryGroupMeta({
      student_name: '李宛迅',
      display_name: '李宛迅+六年级8班+一单元',
      original_filename: undefined,
    }),
    { gradeName: '六年级', className: '六年级8班' },
  );

  assert.deepEqual(
    deriveHistoryGroupMeta({
      student_name: '未知学生',
      display_name: '未知学生',
      original_filename: undefined,
    }),
    { gradeName: '未分类', className: '未分类' },
  );
});

test('groups filtered reports into nested grade and class buckets while preserving order', () => {
  const grouped = groupReportsByGradeAndClass([
    { id: '1', student_name: '甲', display_name: '甲_六年级8班_一单元', timestamp: 300 },
    { id: '2', student_name: '乙', display_name: '乙_六年级2班_一单元', timestamp: 200 },
    { id: '3', student_name: '丙', display_name: '丙_五年级1班_一单元', timestamp: 100 },
  ]);

  assert.equal(grouped.length, 2);
  assert.equal(grouped[0]?.gradeName, '五年级');
  assert.equal(grouped[1]?.gradeName, '六年级');
  assert.equal(grouped[1]?.classes.length, 2);
  assert.equal(grouped[1]?.classes[0]?.className, '六年级2班');
  assert.equal(grouped[1]?.classes[1]?.className, '六年级8班');
  assert.equal(grouped[1]?.classes[1]?.reports[0]?.id, '1');
});

test('history page renders explicit grade and class grouping controls', () => {
  assert.match(source, /groupedReports/);
  assert.match(source, /expandedGrades/);
  assert.match(source, /expandedClasses/);
  assert.match(source, /\\u5171/);
  assert.match(source, /年级/);
  assert.match(source, /班级/);
});

test('history page keeps a full filtered report set for grouping totals beyond the current page', () => {
  assert.match(source, /const \[allReportRows, setAllReportRows\] = useState<Report\[\]>\(\[\]\)/);
  assert.match(source, /setAllReportRows\(Array\.isArray\(payload\.items\) \? payload\.items : \[\]\)/);
  assert.match(source, /if \(usesReportPagination && Number\(payload\.total \|\| 0\) > pageItems\.length\)/);
  assert.match(source, /setAllReportRows\(Array\.isArray\(allPayload\.items\) \? allPayload\.items : pageItems\)/);
  assert.match(source, /const allFilteredReportRows = allReportRows\.filter/);
  assert.match(source, /const allGroupingSource = usesReportPagination \? allFilteredReportRows : filteredReports/);
  assert.match(source, /groupReportsByGradeAndClass\(allGroupingSource\)/);
});

test('history page renders grouped report view from all filtered rows instead of the current page subset', () => {
  assert.doesNotMatch(source, /groupReportsByGradeAndClass\(paginatedReports\)/);
  assert.doesNotMatch(source, /\\u5f53\\u524d\\u9875/);
  assert.doesNotMatch(source, /Page \{currentPage\} \/ \{totalPages \|\| 1\}/);
});

