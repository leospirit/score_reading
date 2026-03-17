# Report Word Phoneme Mapping Design

**Date:** 2026-03-17

## Goal

Make the printable report show focus words together with their own problematic phonemes so the report matches the WeCom push guidance more intuitively.

## Problem

The current report renders `weak_words` and `weak_phonemes` as two separate lists. Users naturally read them as paired, but they are produced independently, so the displayed word and phoneme lists can look mismatched.

## Recommended Approach

Build a report-local mapping from focus words to phonemes using the existing `alignment.phonemes[].in_word` evidence, mirroring the same idea already used by the WeCom push flow.

- Keep `weak_words` as the primary ordering source
- For each focus word, collect non-OK phonemes whose `in_word` matches that word
- Render each word with its related phoneme chips
- Fall back gracefully when a word has no mapped phoneme

This avoids changing scoring logic and keeps the frontend aligned with the backend push semantics.

## Scope

Included:

- word-to-phoneme mapping in the report UI
- wording update from two disconnected lists to paired presentation
- regression coverage for the mapping logic

Excluded:

- scoring or analysis extraction changes
- WeCom push text changes
- backend schema changes
