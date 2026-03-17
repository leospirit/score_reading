import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const dashboardSource = readFileSync(new URL('./Dashboard.tsx', import.meta.url), 'utf8');
const navigationSource = readFileSync(new URL('../components/Navigation.tsx', import.meta.url), 'utf8');

test('homepage includes a workbench overview band instead of a hero-only landing page', () => {
  assert.match(dashboardSource, /工作台概览/);
  assert.match(dashboardSource, /最近报告/);
  assert.match(dashboardSource, /近7天/);
});

test('dashboard pro is no longer presented as a primary destination in navigation', () => {
  assert.doesNotMatch(navigationSource, /Dashboard Pro/);
  assert.doesNotMatch(navigationSource, /to:\s*'\/dashboard-pro'/);
});
