# 2026-03-21 Pronunciation Focus Chip Layout Design

## Goal
将“建议重点练习的单词”区域改成更醒目、漂亮、紧凑的流式胶囊布局，让少量词/音素信息不再占用过高空间，同时保持 A4 打印友好。

## Constraints
- 只改 `pronunciation_diagnosis` 模块中的重点练习词区域。
- 保持现有白底、细边、打印友好风格，不引入重阴影和深底色。
- 不改数据逻辑，只改呈现方式。
- 词与音素必须继续强绑定，不能分散显示。

## Recommended Layout
### Option A: 流式胶囊词条（推荐）
- 标题：`建议重点练习的单词与音素`
- 内容：每个词条是一个轻量胶囊卡，内部包含：
  - 单词（高权重）
  - 若干音素标签
- 多个词条横向流式排列，宽度不够时自动换行。
- 底部保留一行小号辅助语。

### Option B: 一词一行的紧凑列表
- 清楚，但仍偏高，不够精致。

### Option C: 双列表格
- 工整，但视觉不够醒目，容易像后台表单。

## Final Design
采用方案 A。

### Visual Hierarchy
- 模块标题保留，但正文子标题改为：`建议重点练习的单词与音素`
- 词条区域成为视觉主体。
- 底部辅助语弱化为一行次级文字。

### Chip Composition
每个词条结构：
- 外层：浅暖色背景 + 轻边框 + 小圆角
- 左侧：单词，字重更高，颜色更深
- 右侧：音素 tags，使用浅色填充和中高对比度文字
- 没有音素时，仅显示单词和一条简短提示

### Density Rules
- 多个词条并排排列，使用 `flex-wrap`
- 单词与音素在同一个词条内紧密编组
- 避免“一词一整行”的空白浪费

### Print Safety
- 继续使用浅底色与细边框
- 不使用重阴影
- 标签和文字大小适合 PNG 导出与 A4 打印

## Files Likely Affected
- `D:\score_reading_fresh\src\pages\ReportBuilder.tsx`
- `D:\score_reading_fresh\src\pages\reportBuilderLayout.test.ts`

## Success Criteria
- 重点词区域明显更紧凑
- 词与音素一眼成组
- 导出图片中更醒目但不浮夸
- 不影响既有数据和打印布局
