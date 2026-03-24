# Report Builder Export Scope Design

**Date:** 2026-03-20

## Goal

在 Report Builder 的批量导出区域增加导出范围控制，支持 `全部`、`按年级`、`按班级` 三种批量导出方式。范围基于当前报告列表，不依赖勾选。

## Current State

当前批量导出完全依赖 `selectedReportIds`：
- 用户先勾选报告
- 再点击批量导出
- 按钮文案显示 `批量导出 (N)`

这对“整班导出”或“整年级导出”不直观，人工成本高。

## Proposed UX

1. 在批量导出操作条增加 `导出范围` 选择。
2. 范围值：
   - `all`：全部
   - `grade`：按年级
   - `class`：按班级
3. 当范围为：
   - `all`：不显示附加下拉
   - `grade`：显示年级下拉
   - `class`：显示班级下拉
4. 批量导出按钮直接对“当前范围匹配出的报告集合”生效。
5. 当前勾选列表保留，仅作为兼容显示，不再作为批量导出的主过滤条件。

## Data Model

新增前端状态：
- `batchExportScope: 'all' | 'grade' | 'class'`
- `selectedGrade: string`
- `selectedClass: string`

新增派生数据：
- `availableGrades`: 从 `reports[].class_name` 解析唯一年级列表
- `availableClasses`: 从 `reports[].class_name` 解析唯一班级列表
- `batchExportReportIds`: 当前范围下实际应导出的报告 ID 列表

## Parsing Rules

- `class_name` 示例：`六年级8班`
- 年级解析：优先提取 `X年级`
- 若无法提取年级，则该报告只参与 `全部` 和 `按班级`，不进入年级分组

## Export Rules

- `全部`：导出当前 `reports` 全部记录
- `按年级`：导出 `class_name` 属于该年级的全部记录
- `按班级`：导出 `class_name` 等于选定班级的全部记录

## Labels

按钮文案：
- `批量导出（全部）`
- `批量导出（六年级）`
- `批量导出（六年级8班）`

提示文案：
- 显示当前范围下会导出的份数

## Testing

1. 解析 `reports` 得到正确的年级/班级列表
2. 范围过滤结果正确
3. 按钮文案随范围变化
4. 当范围为空或无匹配项时，按钮禁用

## Non-Goals

- 不修改单张导出
- 不修改后端批量保存接口
- 不修改导出文件命名
- 不新增弹窗流程
