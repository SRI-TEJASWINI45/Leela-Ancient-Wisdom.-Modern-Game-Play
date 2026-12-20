# LEELA — Ancient Wisdom. Modern Game Play.

An AI-driven, browser-native 3D gaming platform that transforms scriptural heritage and historical literature into interactive, personalized micro-games with multi-language support (**English, Hindi, and Telugu**).

* **Live Demo:** https://gamified-cultural-he-ni2h.bolt.host/
* **Tech Stack:** TypeScript, React, Vite, Tailwind CSS, PostCSS, Supabase, ESLint

---

## 🚀 Setup & Installation Steps

Follow these instructions to run the LEELA ecosystem locally on your system:

### 1. Prerequisites
Ensure you have the following installed on your machine:
* **Node.js** (`v18.0.0` or higher)
* **npm** (`v9.0.0` or higher)

### 2. Clone the Repository
```bash
git clone <YOUR_GITHUB_REPOSITORY_URL>
cd Leela-Ancient-Wisdom.-Modern-Game-Play
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Configure Environment Variables
Create a `.env` file in the root directory of your project:
```bash
touch .env
```
Paste the following environment variables into your `.env` file:
```env
# LEELA Core Configuration
VITE_APP_ENV=development
VITE_APP_TITLE=LEELA_Dharmic_Platform

# AI & Search API Endpoint Credentials
VITE_MITRA_AI_MODEL=gemini-1.5-flash
VITE_CONTEXTUAL_SEARCH_API_KEY=your_secure_search_api_key_here
VITE_VOICE_SYNTHESIS_DEFAULT_ACCENT=telugu-in

# Database/Telemetry Sync Configuration
VITE_SUPABASE_URL=https://supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anonymous_key_here
```

### 5. Launch Local Development Server
```bash
npm run dev
```
Open your browser and navigate to `http://localhost:5173` to explore the live workspace.

---

## 🔒 Security: Role-Based Login & Audit Trail (R4)

* **Three Roles:** Sign-up / sign-in offers three roles — **Learner**, **Teacher**, **Content Admin** — validated against the exact role enum, with email/password checks and a sliding-window rate limit (`429` banner on abuse).
* **Metadata & Secrets:** The selected role is stored via Supabase Auth user metadata (passwords are hashed by Supabase Auth; secrets live only in `.env`).
* **Append-Only Audit Log:** Every sign-in/sign-up writes an `auth_login` / `auth_signup` event (`user`, `role`, `target`, `timestamp`) to the append-only audit log; Content Admins can also add manual entries via the **R4 Security panel** on the Profile screen — user, role, and timestamp are set automatically and cannot be spoofed.
* **Strict Access Control:** Audit log viewing is restricted to **Content Admin** (`403` for other roles), enforced in the UI, in code, and at the database level.
* **Documentation & Tests:** See `docs/mc2/r4_auth_notes.md` for the full control→implementation table and test coverage (`src/test/r4AuthAudit.test.ts`).

---

## 📁 Key Folders

* `src/` — Application source code (UI, components, game logic)
* `public/` — Static assets
* `db/` & `supabase/migrations/` — Database schema and migrations
* `(i18n)/`, `i18nhi.json`, `i18nte.json` — English, Hindi, and Telugu translations
* `sample_data/` — Sample JSON content
* `docs/` & `ARCHITECTURE.md` — Project documentation and architecture

---

## 👥 Contributors

1. **SRI TEJASWINI** — [@SRI-TEJASWINI45](https://github.com/SRI-TEJASWINI45)
2. **Venkata Madhuri** — [@VenkataMadhuri-pv](https://github.com/VenkataMadhuri-pv)
3. **Shaik.Shama** — [@shama29sk-art](https://github.com/shama29sk-art)
4. **Lahari Devi** — [@laharidevi](https://github.com/laharidevi)

---

## 📄 License

Proprietary terms — see [`LICENSE`](./LICENSE) and [`Rights_Reserved_README.md`](./Rights_Reserved_README.md).