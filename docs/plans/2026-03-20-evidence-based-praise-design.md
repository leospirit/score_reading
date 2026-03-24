# Evidence-Based Praise Design

## Goal

Make the first sentence of integrated feedback praise the student's strongest real performance dimension instead of using generic praise language.

## Problem

The current Gemini/LLM advisor prompt asks for a factual praise sentence, but the general prompt path does not explicitly bind that sentence to the student's strongest dimension. This allows generic praise such as “朗读非常流畅，声音清晰且富有感情” even when the strongest evidence may actually be completeness, intonation, or pronunciation stability.

## Desired Behavior

- The first sentence of `overall_comment` must praise exactly one strongest dimension.
- The chosen dimension must come from:
  - pronunciation
  - fluency
  - intonation / prosody
  - completeness
- The praise must be evidence-based, not generic.
- If the strongest dimension is only relatively better rather than truly strong, the wording should stay restrained.

## Recommended Approach

Use a server-side “focus strength” selection and expose it to the advisor prompt.

### Server-side selection

In `LLMAdvisor._prepare_prompt_data`, compute a `focus_strength` object for all providers, not just the Volcengine compact path.

The object should include:
- `dimension`
- `score`
- a short `evidence` block tied to that dimension

Evidence examples:
- fluency: `wpm`, `pause_count`, low hesitation signals
- completeness: `missing_words_count`, coverage signals
- pronunciation: weak-word pressure is relatively low, weak phoneme pressure is relatively low
- intonation: available prosody / intonation evidence from scores and analysis

### Prompt constraint

Tighten the general system prompt so sentence 1 must:
- praise only `focus_strength.dimension`
- explicitly rely on `focus_strength.evidence`
- avoid generic unsupported praise

Also require more restrained wording when the strongest score is not high enough to justify strong praise.

## Scope

This change targets the praise sentence only.

It should not:
- rewrite the rest of integrated feedback architecture
- change score computation
- change report rendering logic

## Testing

Add regression tests around prompt payload and prompt instructions:
- prompt payload includes `focus_strength` for the general path
- strongest dimension is selected deterministically
- general prompt explicitly binds sentence 1 to the strongest evidence-based dimension
