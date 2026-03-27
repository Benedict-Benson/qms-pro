# QMS Pro — Quality Management SaaS

A production-ready Quality Management System built with **Nuxt 3**, **Tailwind CSS**, **Pinia**, and **Supabase**.

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Supabase

Copy the env example and fill in your credentials:

```bash
cp .env.example .env
```

```
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_KEY=your-anon-key
```

Get these from: https://supabase.com/dashboard → Settings → API

### 3. Set Up the Database

Run the migration SQL in your Supabase SQL Editor:

```
supabase/migrations/001_initial_schema.sql
```

This creates all tables, RLS policies, and seed data.

### 4. Start Development Server

```bash
npm run dev
```

Visit: http://localhost:3000

---

## 🏗 Architecture

```
qms-pro/
├── assets/css/          # Global Tailwind styles + design tokens
├── components/
│   ├── layout/          # AppTopbar, AppSidebar
│   ├── ui/              # StatCard, QmsBadge, QmsTabs, QmsModal, ToastContainer
│   ├── dashboard/       # Chart components (BatchTrend, DefectChart, PieChart)
│   └── [feature]/       # Feature-specific components
├── composables/
│   ├── useToast.ts      # Global toast notifications
│   └── useFormatters.ts # Date, badge, status helpers
├── stores/
│   ├── useDashboardStore.ts
│   ├── useNCStore.ts    # Non-Conformance (real-time)
│   └── useCAPAStore.ts  # CAPA with drag-drop
├── pages/
│   ├── index.vue        # Dashboard
│   ├── non-conformance/ # NC management + create modal
│   ├── capa/            # Kanban board with drag & drop
│   ├── audits/          # 3-tab audit management
│   ├── suppliers/       # Scorecards + deliveries
│   ├── quality-control/ # QC checkpoints + inspections
│   ├── laboratory/      # Lab test queue
│   ├── documents/       # Document library + workflows
│   ├── training/        # Employee training tracker
│   ├── equipment/       # Calibration management
│   ├── analytics/       # Charts & reporting
│   ├── settings/        # System settings
│   └── auth/login.vue   # Supabase auth
├── types/index.ts       # TypeScript types for all entities
├── supabase/
│   └── migrations/      # SQL schema + seed data
└── layouts/
    ├── default.vue      # Sidebar + topbar layout
    └── auth.vue         # Centered auth layout
```

## 🎨 Design System

All design tokens live in `assets/css/tailwind.css` as `@layer components`:

- **`.btn-primary`** / **`.btn-outline`** / **`.btn-danger`** — Buttons
- **`.badge-{status}`** — Status badges (high, medium, open, investigating, resolved, etc.)
- **`.card`** / **`.card-title`** — Card containers
- **`.stat-card`** / **`.stat-icon-{color}`** — Metric cards
- **`.qms-table`** — Styled data tables
- **`.qms-input`** / **`.qms-select`** — Form inputs
- **`.qms-tabs`** / **`.qms-tab`** — Tab navigation
- **`.nav-item`** — Sidebar navigation items
- **`.kanban-board`** / **`.kanban-col`** / **`.kanban-card`** — Kanban layout

## 📊 Supabase Features Used

- **Authentication** — Email/password via `@nuxtjs/supabase`
- **Row Level Security** — Per-facility data isolation
- **Real-time** — NC store subscribes to live DB changes
- **PostgREST** — Type-safe queries with joins
- **Generated Columns** — `avatar_initials` auto-computed

## 🔌 Adding More Pages

Each page follows this pattern:

```vue
<script setup lang="ts">
const store = useMyStore()
useHead({ title: 'Page — QMS Pro' })
onMounted(() => store.fetchAll())
</script>
```

## 📦 Key Dependencies

| Package | Purpose |
|---------|---------|
| `nuxt` | Framework |
| `@nuxtjs/supabase` | Auth + DB client |
| `@pinia/nuxt` | State management |
| `chart.js` | Charts (bar, line, pie, radar) |
| `dayjs` | Date formatting |
| `@vueuse/core` | Utility composables |
| `@headlessui/vue` | Accessible UI primitives |
| `zod` | Schema validation for forms |

## 🚢 Deploy to Production

```bash
npm run build
```

Then deploy the `.output` directory to:
- **Vercel** — `vercel deploy`
- **Netlify** — drag `.output/public`  
- **Self-hosted** — `node .output/server/index.mjs`

Set `SUPABASE_URL` and `SUPABASE_KEY` as environment variables in your host.
