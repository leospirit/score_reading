# Report Builder Export Archive Design

**Date:** 2026-03-20

## Goal

把 Report Builder 的导出结果从当前平铺输出，调整为按教学目录归档：

- `data/out/<年级>/<班级>/<文件>.png`

这样导出结果和企业微信批量发送读取目录保持一致，避免不同批次、不同班级报告混在同一层目录。

## Current State

- Report Builder 单张导出和批量导出都已走后端保存接口。
- 当前导出功能能按 `全部 / 年级 / 班级` 选择批量范围。
- 导出结果默认保存到 `data/out`，但仍是平铺结构。
- 企业微信发送侧已经依赖 `data/out` 中的真实 PNG 路径做任务重建。

## Proposed Behavior

### Output path

所有导出统一写入：

- `data/out/<年级>/<班级>/<文件>.png`

例：

- `data/out/六年级/六年级8班/杨舒涵_六年级8班_一单元_report.png`

### Scope behavior

- 单张导出：根据当前报告的 `class_name` 自动落到对应年级/班级目录
- 批量导出：
  - `全部`：每份报告分别落到各自的年级/班级目录
  - `按年级`：同样继续按班级分目录
  - `按班级`：全部落到同一个班级目录

### Failure handling

- 如果 `class_name` 无法解析年级：
  - 回退到 `data/out/未分类/<原class_name或unknown>/...`
- 如果班级缺失：
  - 回退到 `data/out/未分类/unknown/...`

不因为个别报告缺少班级而阻断整批导出。

## Parsing Rules

### Grade extraction

从 `class_name` 中提取最前面的年级段，优先匹配：

- `一年级`
- `二年级`
- `三年级`
- `四年级`
- `五年级`
- `六年级`

若 `class_name = 六年级8班`：

- 年级目录 = `六年级`
- 班级目录 = `六年级8班`

## UX

本轮不新增复杂设置项，只做两个最小体验增强：

1. 现有成功提示继续保留保存路径
2. 路径显示从单文件路径自然变成分级目录下文件路径

不额外加“归档模式开关”，避免把简单行为做复杂。

## Files Likely Involved

- `D:\score_reading_fresh\src\pages\ReportBuilder.tsx`
- `D:\score_reading_fresh\server.py`
- `D:\score_reading_fresh\src\pages\reportBuilderExport.test.ts`

## Testing Strategy

重点验证三类行为：

1. 单张导出生成的保存路径包含 `年级/班级`
2. 批量导出仍然按范围工作，但每条结果都落到自己的归档路径
3. 缺失或异常班级时回退到 `未分类`

## Non-Goals

- 不改导出文件命名
- 不改企业微信发送逻辑
- 不新增导出后自动打开某个班级目录的特殊行为
- 不引入新的用户配置项
