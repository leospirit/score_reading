# Praise Selection Threshold Design

## Goal

优化高分学生的第一句表扬：避免总是表扬 `completeness`，同时避免为了跳过 `completeness` 而硬夸其它并不够强的维度。

## Confirmed rule

- `overall < 80`：四维中直接选最强项表扬
- `overall >= 80`：如果最强项是 `completeness`，优先考虑其余三项中最强的一项
- 但只有当该项达到可表扬门槛时，才真正改表扬它
- 如果其余三项都不够强，则回退到“克制型整体表扬”

## Chosen threshold

采用固定分数门槛：

- 对于 `overall >= 80` 且 `completeness` 为第一的学生
- 仅当 `pronunciation / fluency / intonation` 中最高项 `>= 80` 时，改表扬该项
- 否则使用克制型表扬，不硬夸其他项

## Why this design

相比相对分差阈值或更复杂的证据混合规则：

- 固定阈值最直观
- 更容易解释给教学端
- 改动最小
- 足以解决“高分学生总被完整度占表扬位”和“另外三项明明一般却被硬夸”的双重问题

## Output behavior

### Case A: overall < 80
- 仍按最强项表扬

### Case B: overall >= 80, top != completeness
- 直接表扬真实最强项

### Case C: overall >= 80, top == completeness, other-best >= 80
- 表扬 `pronunciation / fluency / intonation` 中最强项

### Case D: overall >= 80, top == completeness, other-best < 80
- 使用克制型整体表扬，例如：
  - `这次朗读整体比较稳定，内容完成得比较扎实。`
  - `这次朗读整体状态比较稳，句子完成度保持得不错。`

## Touch points

- `D:/score_reading_fresh/score_reading/src/pipeline/runner.py`
- `D:/score_reading_fresh/score_reading/tests/test_runner_feedback_style.py`

## Success criteria

- 高分学生不会机械性总被表扬 `completeness`
- 另外三项不足够强时，不会出现勉强表扬
- 低分或中等学生仍按真实最强项表扬
