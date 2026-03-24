# Mixed Praise Path Design

## Goal

修复 Gemini 原生总评第一句“虚夸表扬”问题，同时尽量保留其后两句在问题定位和建议上的具体性。

## Problem

当前生成链路在 `runner.py` 中对 Gemini 原生 `engine_raw.integrated_feedback` 赋予高优先级。只要该字段存在，就会直接用于：

- `feedback.cn_summary`
- `advisor_feedback.overall_comment`
- 最终报告页展示

这会绕过 `llm_advisor.py` 中新增的：

- `focus_strength`
- `Sentence 1 must praise strongest dimension only`
- `Do not use generic praise`

实际结果是，即便当前最强维度是 `completeness=97.1`，Gemini 仍会输出类似“朗读非常流畅，声音清晰且富有感情”的第一句。

## Chosen Approach

采用“混合路径”而不是整段替换：

- **第一句表扬**：优先使用 `advisor_feedback.overall_comment` 中的表扬句
- **第二句问题、第三句建议**：继续优先保留 Gemini 原生 `integrated_feedback`

如果 `advisor_feedback` 中没有可用表扬句，再回退到现有事实表扬 `_build_fact_praise(result)`。

## Why This Approach

相比“整段都改走 llm_advisor”，混合路径风险更小：

- 只修用户明确不满的第一句
- 不轻易牺牲 Gemini 原生后两句的具体性
- 变更点集中在 `runner.py` 的最终总评拼接函数 `_enforce_feedback_style`

## Implementation Notes

在 `_enforce_feedback_style(result)` 中调整候选句来源优先级：

1. 提取 `advisor_feedback.overall_comment` 的句子列表
2. 提取 `integrated_feedback.overall_comment` 的句子列表
3. **表扬句**优先从 advisor 里选，再补充现有 summary candidates
4. **问题句**优先从 integrated 里选，再回退 summary candidates
5. 建议句逻辑保持原有优先级不变

## Success Criteria

对 Gemini 报告：

- 第一条表扬与最强维度一致
- 不再优先出现“非常流畅、声音清晰且富有感情”这类无证据泛夸
- 后两句仍保持 Gemini 原生的具体问题和建议

## Verification

- 新增针对 `_enforce_feedback_style` 的回归测试
- 回归 `llm_advisor`、`feedback_optimization`、`semantic_pronunciation`
- `py_compile`
- 重建运行中的 API
