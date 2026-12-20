# R5 & NFR Documentation — Localization, Accessibility & Performance

## R5: Telugu & Hindi Support & Accessible Web App 
- **Languages:** English, Telugu (`te-IN`), and Hindi (`hi-IN`) backed by translation files (`en.json`, `i18te.json`, `i18nhi.json`).
- **Voice Output:** Key results and alerts use Text-to-Speech (Web Speech API) in the selected language.
- **Mobile Layout:** Responsive down to `360px` width without horizontal scrolling.
- **Accessibility & Onboarding:** Targeting Lighthouse Accessibility >= 90; first-run onboarding <= 5 steps and replayable.

## NFR: Performance, Tests & One-Command Setup (4 pts)
- **Performance Targets:** Game load < 3s | Content generation < 15s.
- **Automated Tests:** Phase-2 logic test suite (targeting >= 60% coverage) + end-to-end main user flow.
- **Setup:** Single-command launch via `npm install && npm run dev` (documented in `README.md`).
