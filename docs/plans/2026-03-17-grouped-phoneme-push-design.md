# Grouped Phoneme Push Design

## Goal

Make the enterprise WeCom pronunciation push more intuitive by grouping recommended phonemes under each focus word instead of listing one global phoneme list.

## Current Problem

- The push message currently shows:
  - focus words
  - one global recommended phoneme list
  - video links
- This is technically related, but not easy to read as practice guidance.
- Parents and teachers naturally expect a structure like:
  - `going: /IH/ /NG/ /OW/`
  - `ice: /S/`
  - `sausages: /JH/ /IH/ /Z/`

## Options

### Option 1: Keep global phoneme list

- Smallest change.
- Still not intuitive.
- Rejected.

### Option 2: Group phonemes by focus word in the push text

- Reuse existing `alignment.phonemes[].in_word` evidence.
- Keep video lookup phoneme-based, but derive phoneme order from grouped focus words.
- Clearest upgrade with limited risk.
- Recommended.

### Option 3: Fully switch to word-based video lookup

- Most intuitive long term.
- Larger change because current SoS lookup and parent-link selection are phoneme-centered.
- Not needed for this step.

## Chosen Design

- Add a backend helper that returns grouped focus-word phoneme mappings.
- Each focus word keeps its own phoneme list.
- The grouped mapping becomes the primary source for:
  - push message grouped text
  - recommended phoneme order for video lookup
- Keep video lookup and link selection phoneme-based for now.
- Keep existing limits conservative:
  - focus words still clipped
  - phonemes per word clipped
  - total recommended phonemes clipped
  - total links still clipped

## Data Shape

New grouped structure:

```python
[
    {"word": "going", "phonemes": ["IH", "NG", "OW"]},
    {"word": "ice", "phonemes": ["S"]},
]
```

## Behavioral Rules

- Match phoneme rows to a focus word through normalized `in_word` tokens.
- Skip clearly OK phonemes using current `tag == "ok"` and threshold logic.
- Deduplicate phonemes within each word.
- Preserve focus-word order from `analysis.weak_words`.
- Preserve low-score-first ordering inside each word.
- Build overall recommended phoneme order by flattening grouped entries in word order.

## Message Format

The parent push should move from:

- `重点练习词：...`
- `建议重点关注音素：...`

to:

- `重点练习词与对应音素：`
- `going：/IH/ /NG/ /OW/`
- `ice：/S/`

Video links remain a separate line below.

## Testing

- Add backend tests for grouped focus-word phoneme extraction.
- Add backend tests for grouped parent push message rendering.
- Verify existing phoneme recommendation ordering still follows grouped mappings.
