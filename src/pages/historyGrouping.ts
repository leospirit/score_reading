export type HistoryGroupingRecord = {
  id: string;
  student_name: string;
  display_name?: string;
  original_filename?: string;
  timestamp?: number;
};

export type HistoryGroupMeta = {
  gradeName: string;
  className: string;
};

export type HistoryClassGroup<T extends HistoryGroupingRecord> = {
  className: string;
  reports: T[];
};

export type HistoryGradeGroup<T extends HistoryGroupingRecord> = {
  gradeName: string;
  classes: Array<HistoryClassGroup<T>>;
};

const UNKNOWN_GROUP = '未分类';
const CLASS_PATTERN = /([一二三四五六七八九十]+年级\d+班)/;
const GRADE_PATTERN = /^([一二三四五六七八九十]+年级)/;
const CHINESE_DIGITS = new Map<string, number>([
  ['一', 1],
  ['二', 2],
  ['三', 3],
  ['四', 4],
  ['五', 5],
  ['六', 6],
  ['七', 7],
  ['八', 8],
  ['九', 9],
  ['十', 10],
]);

function toGradeOrder(value: string): number {
  const grade = value.match(/^([一二三四五六七八九十]+)年级$/)?.[1] ?? '';
  if (!grade) return Number.MAX_SAFE_INTEGER;
  if (grade === '十') return 10;
  if (grade.length === 2 && grade.startsWith('十')) {
    return 10 + (CHINESE_DIGITS.get(grade.slice(1)) ?? 0);
  }
  if (grade.length === 2 && grade.endsWith('十')) {
    return (CHINESE_DIGITS.get(grade[0]!) ?? 0) * 10;
  }
  return Array.from(grade).reduce((acc, char) => acc + (CHINESE_DIGITS.get(char) ?? 0), 0);
}

function toClassOrder(value: string): number {
  const match = value.match(/年级(\d+)班$/);
  return match ? Number(match[1]) : Number.MAX_SAFE_INTEGER;
}

export function deriveHistoryGroupMeta(record: Pick<HistoryGroupingRecord, 'student_name' | 'display_name' | 'original_filename'>): HistoryGroupMeta {
  const candidates = [
    record.display_name,
    record.original_filename,
    record.student_name,
  ]
    .map((value) => String(value || '').trim())
    .filter(Boolean);

  for (const candidate of candidates) {
    const classMatch = candidate.match(CLASS_PATTERN)?.[1];
    if (!classMatch) continue;
    const gradeName = classMatch.match(GRADE_PATTERN)?.[1] ?? UNKNOWN_GROUP;
    return { gradeName, className: classMatch };
  }

  return { gradeName: UNKNOWN_GROUP, className: UNKNOWN_GROUP };
}

export function groupReportsByGradeAndClass<T extends HistoryGroupingRecord>(reports: T[]): Array<HistoryGradeGroup<T>> {
  const byGrade = new Map<string, Map<string, T[]>>();

  for (const report of reports) {
    const { gradeName, className } = deriveHistoryGroupMeta(report);
    if (!byGrade.has(gradeName)) byGrade.set(gradeName, new Map());
    const byClass = byGrade.get(gradeName)!;
    if (!byClass.has(className)) byClass.set(className, []);
    byClass.get(className)!.push(report);
  }

  return Array.from(byGrade.entries())
    .sort((a, b) => toGradeOrder(a[0]) - toGradeOrder(b[0]) || a[0].localeCompare(b[0], 'zh-CN'))
    .map(([gradeName, classMap]) => ({
      gradeName,
      classes: Array.from(classMap.entries())
        .sort((a, b) => toClassOrder(a[0]) - toClassOrder(b[0]) || a[0].localeCompare(b[0], 'zh-CN'))
        .map(([className, classReports]) => ({
          className,
          reports: classReports,
        })),
    }));
}
