import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('./ReportBuilder.tsx', import.meta.url), 'utf8');

test('score overview adds a 综合评价 subtitle beneath the overall grade badge', () => {
  assert.match(source, /absolute inset-0 flex flex-col items-center justify-center/);
  assert.match(source, /text-xs text-gray-500 mt-0\.5">综合评价</);
});
