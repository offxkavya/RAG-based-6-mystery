# ChemLab AI — Class XII Virtual Chemistry Lab

An interactive web-based virtual chemistry laboratory scoped for the **CBSE & ISC Class 12 Practical Chemistry syllabus**. Built with React 19, TypeScript, and Vite 8, it combines a real-time HTML5 canvas glassware simulator, symbolic reaction & safety engines, natural-language bench commands, a syllabus-grounded RAG assistant (works completely offline or with optional Gemini / OpenAI API keys), an adaptive Bayesian Knowledge Tracing (BKT) viva trainer, and exportable PDF lab reports.

## Key Features

- **Interactive Lab Bench (`VesselRenderer`)**
  - Switch between `test tube`, `beaker`, and `burette` with graduation markings, meniscus highlights, Bunsen burner animation, stirring rod, colored gas fumes, steam vapor, and the nitrate brown-ring interface layer.
  - Real-time temperature tracking, precipitate particle settling, pouring animation, active reagent chips, and one-click syllabus presets.
- **Reagent Shelf (`ChemicalShelf`)**
  - 40+ Class 12 reagents across cations, anions, acids/bases, reagents/indicators, and organic compounds.
  - Live search by name, formula, or common synonym (e.g., `blue vitriol`, `saltpetre`, `epsom salt`) with category filters and hazard tooltips.
- **Symbolic Reaction Engine (`reactionEngine`)**
  - **Cations:** `Pb²⁺` (`PbCl₂` hot-water solubility, `PbI₂` golden spangles, `PbCrO₄`), `Cu²⁺` (`CuS`, `Cu(OH)₂`, deep-blue `[Cu(NH₃)₄]²⁺`, chocolate-brown ferrocyanide), `Fe³⁺` (`Fe(OH)₃`, blood-red `KSCN`, Prussian blue), `Al³⁺` (amphoteric `Al(OH)₃`, blue Lake Test), `Zn²⁺` (`ZnS`, sodium zincate, ferrocyanide), `Ni²⁺` (`NiS`, cherry-red DMG, `[Ni(NH₃)₆]²⁺`), `Ca²⁺`, `Ba²⁺`, `Mg²⁺`, and `NH₄⁺` (Nessler's test).
  - **Anions & Indicators:** `CO₃²⁻` (with lime water milkiness), `S²⁻`, `SO₃²⁻`, `NO₂⁻`, `NO₃⁻` (Brown Ring), `Cl⁻`/`Br⁻`/`I⁻` (silver halides & conc. `H₂SO₄` vapors), `CH₃COO⁻`, `SO₄²⁻`, phenolphthalein, methyl orange, and blue litmus.
  - **Redox Titrations:** `KMnO₄` vs Mohr's salt (`FeSO₄`) and oxalic acid (`H₂C₂O₄`, requires 60–70°C heating) with decolorization, faint permanent pale-pink endpoint detection, and over-titration feedback.
  - **Organic & Surface Chemistry:** Biuret protein test, Xanthoproteic test, Fehling's test (glucose vs sucrose), phenol neutral `FeCl₃`, urea hydrolysis, starch–iodine complex, and acetic acid adsorption on activated charcoal.
- **Rule-Based Safety Classifier (`safetyClassifier`)**
  - Blocks and explains high/medium hazards before execution: `conc. H₂SO₄ + water`, ferrocyanide + strong acid (`HCN`), heated phenol + `conc. HNO₃`, `KMnO₄ + HCl` (`Cl₂`), `Br₂`/`I₂` vapors, `H₂S`, `NO₂`, and `SO₂`.
  - Low-danger advisories for mercury (Nessler's reagent) and hexavalent chromium (`K₂CrO₄`).
- **NLP Command Execution & Syllabus RAG Tutor (`AiAssistant`, `nlpParser`, `ragService`)**
  - Execute bench actions directly from chat (e.g., `"test for nickel"`, `"brown ring test"`, `"heat the vessel"`, `"start titration"`).
  - Offline boundary-aware keyword retrieval with NCERT citations and a minimum relevance threshold, plus optional live **Gemini 2.5 Flash** or **OpenAI GPT-4o mini** integration using browser-local API keys.
- **Adaptive Viva Quiz (`QuizPanel`, `quizService`)**
  - 20+ practical viva questions spanning cations, anions, titrations, organic tests, colloids, and kinetics.
  - Bayesian Knowledge Tracing (BKT) mastery bars persisted in `localStorage`, prioritizing the weakest concept category.
- **Automated Lab Report & PDF Export (`LabReportPanel`, `reportGenerator`)**
  - Auto-populates aim, materials, theory, procedure, observation register, balanced equations, result, and precautions with editable overrides and optional student name/roll number.
  - Lazy-loads `jspdf` on demand for paginated, unicode-safe PDF downloads.

## Local Development

```bash
npm install
npm run dev
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite development server |
| `npm run lint` | Run `oxlint` across the codebase |
| `npm test` | Bundle and run unit tests with Rolldown + Node test runner |
| `npm run build` | Type-check (`tsc -b`) and build production bundle to `dist/` |
| `npm run preview` | Preview the production build locally |

## Deployment

This project is pre-configured as a static Vite SPA ready to host with zero backend required:

- **Vercel:** Connect the repo (uses [`vercel.json`](./vercel.json)).
- **Netlify:** Connect the repo (uses [`netlify.toml`](./netlify.toml) and [`public/_redirects`](./public/_redirects)).
- **Cloudflare Pages:** Set build command to `npm run build` and output directory to `dist` (uses [`public/_redirects`](./public/_redirects)).
- **GitHub Pages:** Build with `npx vite build --base=/RAG-based-6-mystery/` and publish `dist/`.

Optional live LLM keys (Gemini or OpenAI) are entered by each user in the **AI Lab Assistant** settings drawer and stored strictly in `localStorage` — no server secrets or `.env` files are required.

## Project Structure

```text
src/
├── components/
│   ├── AiAssistant.tsx        # RAG chat + NLP bench command runner
│   ├── ApparatusControls.tsx  # Bench actions, excess toggle, titration stopcock
│   ├── ChemicalShelf.tsx      # Searchable reagent catalog & hazard icons
│   ├── ErrorBoundary.tsx      # Runtime crash recovery UI
│   ├── LabReportPanel.tsx     # Editable observation register & PDF trigger
│   ├── QuizPanel.tsx          # Adaptive viva quiz & BKT progress bars
│   ├── SafetyOverlay.tsx      # Accessible hazard warning modal
│   └── VesselRenderer.tsx     # HTML5 canvas glassware & particle simulator
├── services/
│   ├── chemicalDb.ts          # Static Class 12 reagent database
│   ├── nlpParser.ts           # Intent, formula & shortcut parser
│   ├── quizService.ts         # Question bank & BKT mastery math
│   ├── ragService.ts          # Local NCERT retrieval + optional LLM calls
│   ├── reactionEngine.ts      # Symbolic reaction & titration evaluator
│   ├── reportGenerator.ts     # Structured report builder & lazy PDF export
│   └── safetyClassifier.ts    # Incompatible-mixture hazard detector
├── App.tsx                    # Main 3-panel lab workspace
├── index.css                  # Theme tokens, glass panels & responsive grid
└── main.tsx                   # App entry with ErrorBoundary
tests/
└── core.test.ts               # Unit tests for all service engines
docs/                          # Architecture & syllabus design notes
```

## License

Built for educational use aligned with the Class 12 Chemistry practical curriculum.
