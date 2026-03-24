import { deriveHistoryGroupMeta, type HistoryGroupingRecord } from './historyGrouping.ts';

export type HistoryDeleteScopeMode = 'all' | 'grade' | 'class';

export function filterReportsForDeleteScope<T extends HistoryGroupingRecord>(
  reports: T[],
  mode: HistoryDeleteScopeMode,
  gradeName: string,
  className: string,
): T[] {
  if (mode === 'all') {
    return reports;
  }
  return reports.filter((report) => {
    const meta = deriveHistoryGroupMeta(report);
    if (mode === 'grade') {
      return meta.gradeName === gradeName;
    }
    return meta.gradeName === gradeName && meta.className === className;
  });
}

export function normalizeDeleteScopeSelection(
  availableGrades: string[],
  availableClasses: string[],
  scope: HistoryDeleteScopeMode,
  gradeName: string,
  className: string,
): { gradeName: string; className: string } {
  let nextGrade = gradeName;
  let nextClass = className;

  if (!availableGrades.length) {
    return { gradeName: '', className: '' };
  }

  if (!availableGrades.includes(nextGrade)) {
    nextGrade = availableGrades[0] || '';
  }

  if (scope !== 'class') {
    return { gradeName: nextGrade, className: nextClass };
  }

  if (!availableClasses.length) {
    return { gradeName: nextGrade, className: '' };
  }

  if (!availableClasses.includes(nextClass)) {
    nextClass = availableClasses[0] || '';
  }

  return { gradeName: nextGrade, className: nextClass };
}
