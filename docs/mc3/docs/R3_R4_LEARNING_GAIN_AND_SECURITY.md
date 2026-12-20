# R3 & R4 Documentation — Learning Gains & Security

## R3: Learning Gain Measurement & Content Admin
- Each topic includes a *10-question pre-test* and *10-question post-test*.
- Per-learner learning gain and class-level average learning gain (across >= 10 test users) are tracked with raw scores.
- Teachers upload content cards and approve them before they become playable for learners.
- Weak topics per class are surfaced with their average score.

## R4: Role-Based Access & Data Protection (7 pts)
- *Roles:* learner, teacher, content_admin. Unauthorized role actions return 403.
- *Validation & Rate Limiting:* All inputs are validated; rate-limited endpoints return 429 when exceeded.
- *Secrets & Data Protection:* Passwords hashed, API keys kept strictly in .env, sensitive fields excluded from API responses and logs.
- *Audit Trail:* Critical actions (user, timestamp, action) are logged for admin review
