# Focus Word Priority Video Recommendation Design

## Goal
Change parent push video recommendation so it is easier for students and parents to understand.

Current behavior recommends videos from report-level `weak_phonemes`, which are extracted globally across the whole passage. This can disconnect the pushed videos from the report's key practice words.

Target behavior:
1. Read report `weak_words` first.
2. For each focus word, find its aligned word instance(s) and related low-score phonemes.
3. Recommend videos from those word-related phonemes first.
4. If a focus word cannot produce stable phonemes, fall back to global `weak_phonemes`.

## Scope
- Speech scoring server: recommendation payload generation and parent push message composition.
- WeCom task builder: preserve backward compatibility and optionally expose new `focus_word_phonemes` field.

## Design
### Data selection
- Source focus words from `analysis.weak_words`.
- Map focus words to word instances from report alignment.
- For matched word instances, collect low-score phonemes using the same score thresholds already used for weak-phoneme extraction where practical.
- Normalize to canonical phoneme tokens used by the phoneme video library.

### Recommendation priority
1. `focus_word_phonemes`
2. global `weak_phonemes`

Deduplicate while preserving order.

### API shape
Keep existing endpoints:
- `/api/reports/{submission_id}/phoneme-videos`
- `/api/reports/{submission_id}/phoneme-video-message`

Add payload fields if available:
- `focus_word_phonemes`
- optional `focus_word_details` if needed internally

### Message behavior
- Continue showing key practice words.
- Show recommended phonemes based on focus words first.
- Avoid parent-facing disconnect where words and videos appear unrelated.

## Success criteria
- If a report's weak word is `sausages`, recommended videos should prefer phonemes coming from `sausages`.
- Global weak phonemes remain as fallback, not the primary driver.
- Existing callers remain compatible.
