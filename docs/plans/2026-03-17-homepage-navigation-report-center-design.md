# Homepage Navigation And Report Center Design

## Goal

Reorganize the homepage and top navigation so the app matches the real teacher workflow:

1. Analyze audio
2. View reports
3. Export or push to enterprise WeCom
4. Review history
5. Use supporting tools like Word Clips and diagnostics

The immediate product requirement is to expose a visible enterprise WeCom push entry on the web homepage, while also reducing top-level navigation clutter.

## Current State

### Routes

- `/` -> `Dashboard`
- `/dashboard-pro` -> `DashboardPro`
- `/history`
- `/report-builder`
- `/word-clips`
- `/diagnostics`

### UX Problems

- `Dashboard` and `Dashboard Pro` are split even though users experience both as “the homepage”.
- The top nav has too many equal-weight items.
- `ReportBuilder` is labeled `Print`, but it already carries export-heavy report actions.
- Enterprise WeCom push does not have a clear homepage entry.
- Low-frequency tools like diagnostics compete visually with high-frequency tasks.

## User Workflow Model

The product is task-driven, not page-driven. Teachers do not think in “Dashboard vs Dashboard Pro”; they think in:

- start a new analysis
- open reports
- export and share
- push pronunciation support to parents
- check history later

That means the navigation should be organized around jobs, not implementation artifacts.

## Options Considered

### Option 1: Keep current nav and add one more WeCom button

- Smallest change
- Fastest to ship
- Makes the header even more crowded
- Keeps `Dashboard` / `Dashboard Pro` duplication

Rejected.

### Option 2: Reorganize by workflow and introduce a “Report Center”

- Merge `Dashboard` and `Dashboard Pro` conceptually into one homepage/workbench
- Move report export and WeCom push under one report-centric area
- Keep history and Word Clips visible
- Demote diagnostics to tools

Recommended.

### Option 3: Convert everything into one mega homepage

- Fewest routes
- Highest implementation cost
- Risks making the homepage heavy and confused

Not needed now.

## Chosen Structure

### Top Navigation

Replace current top-level information architecture with:

- `工作台`
- `报告中心`
- `历史记录`
- `Word Clips`
- `工具`

### Meaning Of Each Area

#### 工作台

The new primary homepage.

It combines:

- current Hero-style landing behavior from `Dashboard`
- key metrics and recent activity from `DashboardPro`
- homepage quick actions

#### 报告中心

This becomes the operational home for:

- report viewing
- single export
- batch export
- enterprise WeCom push

`ReportBuilder` should evolve into this route instead of being presented as only `Print`.

#### 历史记录

Unchanged as a dedicated history and lookup area.

#### Word Clips

Stays independent because it is a distinct creation workflow.

#### 工具

A lower-frequency bucket for:

- diagnostics
- settings
- other maintenance actions later

## Homepage Content Model

The homepage should be intentionally split into two bands.

### Band 1: Quick Actions

Prominent first-screen action cards:

- `开始分析`
- `企业微信推送`
- `报告导出`
- `Word Clips`

This solves discoverability without adding more permanent header clutter.

### Band 2: Workbench Overview

Absorb the useful parts of `DashboardPro`:

- recent reports
- today / 7-day counters
- weak student or weak-score signals
- latest export or push status

This keeps the homepage practical, not decorative.

## Enterprise WeCom Push Entry

### Recommendation

Do not create a fully separate “WeCom Push page” at top level.

Instead:

- add a visible `企业微信推送` quick action card on the homepage
- route it into `报告中心` with push context selected
- if a recent report exists, prefill with the latest usable report
- if no report is available, show an empty-state handoff inside the report center

### Why

Pushing depends on report context. It is not an isolated standalone job. Treating it as part of the report center keeps mental models aligned:

- report exists
- then export or push

## Naming Changes

### Recommended labels

- `Dashboard` -> `工作台`
- `Dashboard Pro` -> absorbed into `工作台` concept
- `Print` / `ReportBuilder` -> `报告中心`
- `History` -> `历史记录`
- `Diagnostics` -> under `工具`

### Route Strategy

Suggested route outcome:

- `/` -> workbench homepage
- `/report-center` -> report center
- `/history`
- `/word-clips`
- `/tools/diagnostics`

Keep compatibility redirects from old routes during migration.

## Migration Strategy

Implement in stages to reduce risk.

### Stage 1

- Update top nav labels and structure
- Add homepage quick-action card for enterprise WeCom push
- Introduce `报告中心` naming while still pointing to the current `ReportBuilder`

### Stage 2

- Move or redirect `/report-builder` to `/report-center`
- Fold homepage metrics from `DashboardPro` into the main homepage

### Stage 3

- Demote diagnostics into tools menu
- remove visible `Dashboard Pro` from top-level nav

## Interaction Rules

- Top nav should expose only high-frequency destinations.
- Homepage quick actions should be obvious and large enough for immediate task entry.
- Enterprise WeCom push should appear next to export, not buried in tools.
- Old routes should remain reachable during migration so existing links do not break.

## Testing And Verification

The implementation should verify:

- navigation labels and routes update correctly
- homepage shows enterprise WeCom push quick action
- report center remains the entry for export and push actions
- old routes either redirect or still resolve during transition
- build passes and web container rebuild succeeds
