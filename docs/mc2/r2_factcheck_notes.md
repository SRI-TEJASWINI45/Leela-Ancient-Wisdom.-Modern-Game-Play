# MC-2 Notes — R2: Fact-Checked Content Generation & Adaptive Difficulty

- **Scope:** Documentation-only check-in for MC-2 .

## R2 Readiness Checklist (9 pts)
- [ ] AI generates game items from validated source text with source citations attached.
- [ ] Fact-checker rejects items whose answer is not found in the source text; rejection rate tracked on 50 items.
- [ ] Two-person review logged on 50 generated items verifying >= 90% factual accuracy.
- [ ] Elo-style difficulty adaptation defined: 3 wrong answers make the next item easier; 3 right answers make it harder.

## Demo Plan for MC-2
1. Show a generated item with its source citation from `sample_data/content_card.json`.
2. Show an example of an unsupported item rejected by the checker.
3. Walk through 3 right / 3 wrong Elo difficulty shifts.

## Next Step (After MC-2)
- Finalize the 50-item audit sheet and rejection rate, then keep generation latency under 15 seconds for NFR/MC-4.
