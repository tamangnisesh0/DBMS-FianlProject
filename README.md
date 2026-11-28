# OceanWatch — Cinematic Underwater Marine Research Website

Full-stack environmental research web application built for the **DBSN-F2026 Database Design Project** (*10 Years of Plastic's Impact on Marine and Deep-Sea Creatures, 2010–2020*).

Redesigned as an editorial, luxury underwater research experience pairing full-screen deep-ocean diver photography, monumental uppercase typography, asymmetrical editorial layouts, Framer Motion subtle animations, and a minimalist obsidian Data Explorer studio — backed live by your existing MySQL 8.0 database (`ocean_plastic_db`).

---

## Project Structure

```text
C:\Nisesh\
├── schema.sql                  # Existing MySQL 8.0 DDL (7 tables)
├── data.sql                    # Existing dataset INSERTs
├── queries.sql                 # Existing F1–F5 reference queries
└── oceanwatch\
    ├── README.md
    ├── backend\                # Node.js + Express + mysql2 REST API
    │   ├── .env.example
    │   ├── package.json
    │   └── src\
    │       ├── config\db.js
    │       ├── controllers\
    │       │   ├── creaturesController.js
    │       │   ├── dashboardController.js
    │       │   ├── estimatesController.js
    │       │   ├── productionController.js
    │       │   ├── referencesController.js
    │       │   └── regionsController.js
    │       ├── routes\api.js
    │       └── server.js
    └── frontend\               # React 18 + Vite + Framer Motion + Recharts + Router + Lucide
        ├── .env.example
        ├── index.html
        ├── package.json
        ├── vite.config.js
        ├── public\images\      # Cinematic diver hero, deep ocean CTA, swells & 4 ROV creatures
        └── src\
            ├── App.jsx
            ├── main.jsx
            ├── components\
            │   ├── Footer.jsx
            │   ├── MotionPrimitives.jsx
            │   ├── Navbar.jsx
            │   └── StateViews.jsx
            ├── pages\
            │   ├── HomePage.jsx              # /             — Cinematic Hero + 5 Editorial Sections
            │   ├── OceanInformationPage.jsx  # /information  — Ocean Basins & Plastic Pathways
            │   ├── PollutionResearchPage.jsx # /research     — F2 Production & F3 Regional Comparison
            │   ├── DataExplorerPage.jsx      # /explorer     — Minimalist Obsidian Studio (F1–F5)
            │   ├── DeepSeaCreaturesPage.jsx  # /ocean-impact — F4 Deep-Sea Findings Exhibition
            │   ├── ReferencesPage.jsx        # /references   — F5 Scientific Bibliography
            │   └── AboutPage.jsx             # /about        — Project, Schema & Limitations
            ├── services\api.js
            ├── styles\global.css
            └── utils\format.js
```

---

## Implemented Database System Functions (F1–F5) & REST APIs

| Endpoint | Function | Description |
| :--- | :--- | :--- |
| `GET /api/health` | Health | Verifies live MySQL `ocean_plastic_db` connection |
| `GET /api/dashboard` | Overview | Aggregated live statistics, production trends, regional comparison, estimates, creatures & references |
| `GET /api/estimates` & `GET /api/estimates/search` | **F1** | Paginated parameterized search across `Estimate ⋈ Reference ⟕ Ocean` |
| `GET /api/production` & `GET /api/production/yearly` | **F2** | Annual global production (2010–2020) using MySQL 8 `LAG()` and `SUM() OVER` |
| `GET /api/regions` | **F3** | Regional comparison (Europe, China, North America) with share of world output |
| `GET /api/creatures` | **F4** | Deep-sea creature impact records joined with scientific references |
| `GET /api/references` | **F5** | Scientific citations, DOI links, and linked estimate & creature record counts |

---

## Setup & Run Instructions

### Prerequisites
1. **Node.js (v18+ or v20 LTS)** — https://nodejs.org/
2. **MySQL 8.0 Server** — https://dev.mysql.com/downloads/installer/

### 1. Import the MySQL Database
```powershell
mysql -u root -p < C:\Nisesh\schema.sql
mysql -u root -p ocean_plastic_db < C:\Nisesh\data.sql
```

### 2. Configure & Start the Backend
```powershell
cd C:\Nisesh\oceanwatch\backend
npm install
Copy-Item .env.example .env
```
Update `C:\Nisesh\oceanwatch\backend\.env` with your MySQL credentials (`DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, `DB_NAME=ocean_plastic_db`), then start:
```powershell
npm start
```

### 3. Install & Start the Frontend
In a second PowerShell terminal:
```powershell
cd C:\Nisesh\oceanwatch\frontend
npm install
npm run dev
```
Open **http://localhost:5173** in your browser.
