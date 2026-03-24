# Hard-Coded First Praise Design

## Goal

彻底消除 Gemini 第一条表扬的虚夸问题。第一句不再由模型自由生成，而是由后端根据四维最强项硬生成；第二句和第三句继续优先保留 Gemini 的问题与建议。

## Rationale

当前证据已经证明：即使加入 `focus_strength` 和严格 prompt，Gemini 仍持续输出“你的朗读非常流畅，声音清晰且富有感情”这一类无证据泛夸。继续调 prompt 不再划算。

## Chosen approach

- 第一条表扬：统一使用 `runner.py::_build_fact_praise(result)` 生成
- 问题句：继续优先使用 Gemini `integrated_feedback`
- 建议句：继续优先使用 Gemini `integrated_feedback` / `specific_suggestions`
- 仅当 Gemini 问题/建议不可用时才回退现有 fallback

## Touch points

- `D:/score_reading_fresh/score_reading/src/pipeline/runner.py`
- `D:/score_reading_fresh/score_reading/tests/test_runner_feedback_style.py`

## Success criteria

对张成溪这类报告：
- 第一条不再出现“非常流畅、声音清晰且富有感情”
- 第一条改为围绕最强维度（这里应为完整度）
- 第二条和第三条仍保持 Gemini 的具体问题与建议
