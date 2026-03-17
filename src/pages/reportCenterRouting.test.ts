import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const appSource = readFileSync(new URL('../App.tsx', import.meta.url), 'utf8');
const navigationSource = readFileSync(new URL('../components/Navigation.tsx', import.meta.url), 'utf8');
const reportBuilderSource = readFileSync(new URL('./ReportBuilder.tsx', import.meta.url), 'utf8');

test('app exposes a report-center route while keeping report-builder reachable', () => {
  assert.match(appSource, /path="\/report-center"/);
  assert.match(appSource, /path="\/report-builder"/);
});

test('navigation points the report center label at the report-center route', () => {
  assert.match(navigationSource, /to:\s*'\/report-center'/);
  assert.match(navigationSource, /label:\s*'报告中心'/);
});

test('report builder reads route mode and adapts copy for export and wecom push intents', () => {
  assert.match(reportBuilderSource, /useSearchParams/);
  assert.match(reportBuilderSource, /mode === 'push'/);
  assert.match(reportBuilderSource, /mode === 'export'/);
  assert.match(reportBuilderSource, /企业微信推送/);
  assert.match(reportBuilderSource, /报告导出/);
});
