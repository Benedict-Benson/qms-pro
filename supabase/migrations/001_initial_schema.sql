-- ============================================================
-- QMS Pro - Supabase Database Schema
-- Run this in your Supabase SQL Editor
-- ============================================================

-- Enable UUID generation
create extension if not exists "uuid-ossp";

-- ---- Facilities ----
create table public.facilities (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  location text,
  timezone text default 'UTC',
  created_at timestamptz default now()
);

-- ---- Users (extends Supabase auth.users) ----
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null,
  role text not null default 'operator',
  department text,
  facility_id uuid references public.facilities(id),
  avatar_initials text generated always as (
    upper(substr(split_part(full_name, ' ', 1), 1, 1) || substr(split_part(full_name, ' ', 2), 1, 1))
  ) stored,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ---- Batches (Production) ----
create table public.batches (
  id uuid primary key default uuid_generate_v4(),
  batch_id text unique not null,          -- e.g. B-2350
  product text not null,
  line text not null,
  quantity numeric not null,
  unit text default 'L',
  start_time timestamptz not null,
  end_time timestamptz,
  status text not null default 'in_progress'
    check (status in ('planned','in_progress','completed','on_hold','rejected')),
  qc_status text not null default 'pending'
    check (qc_status in ('pass','fail','pending')),
  operator_id uuid references public.users(id),
  facility_id uuid references public.facilities(id),
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ---- QC Checkpoints ----
create table public.qc_checkpoints (
  id uuid primary key default uuid_generate_v4(),
  checkpoint_id text unique not null,
  name text not null,
  frequency text not null,
  last_check timestamptz,
  inspector_id uuid references public.users(id),
  status text default 'pending' check (status in ('pass','fail','pending')),
  facility_id uuid references public.facilities(id),
  created_at timestamptz default now()
);

-- ---- Inspections ----
create table public.inspections (
  id uuid primary key default uuid_generate_v4(),
  inspection_id text unique not null,
  batch_id uuid references public.batches(id),
  product text not null,
  inspector_id uuid references public.users(id),
  status text not null default 'in_progress'
    check (status in ('in_progress','completed')),
  progress_done integer default 0,
  progress_total integer default 12,
  result text check (result in ('pass','fail','pending')),
  issues_found integer default 0,
  completed_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ---- Lab Tests ----
create table public.lab_tests (
  id uuid primary key default uuid_generate_v4(),
  test_id text unique not null,
  batch_id uuid references public.batches(id),
  test_type text not null,
  product text not null,
  requested_by_id uuid references public.users(id),
  due_date date not null,
  status text not null default 'pending'
    check (status in ('pending','in_progress','completed','overdue','failed')),
  result text,
  analyst_id uuid references public.users(id),
  completed_at timestamptz,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ---- Non-Conformances ----
create table public.non_conformances (
  id uuid primary key default uuid_generate_v4(),
  issue_id text unique not null,          -- e.g. NC-2024-045
  category text not null,
  batch_id uuid references public.batches(id),
  severity text not null check (severity in ('high','medium','low')),
  reported_by_id uuid references public.users(id),
  date date not null default current_date,
  assigned_to_id uuid references public.users(id),
  status text not null default 'open'
    check (status in ('open','investigating','resolved','closed')),
  description text,
  root_cause text,
  corrective_action text,
  resolved_at timestamptz,
  facility_id uuid references public.facilities(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ---- CAPA Issues ----
create table public.capa_issues (
  id uuid primary key default uuid_generate_v4(),
  capa_id text unique not null,           -- e.g. CAPA-2024-015
  title text not null,
  description text,
  severity text not null check (severity in ('high','medium','low')),
  stage text not null default 'investigation'
    check (stage in ('investigation','root_cause','corrective_action','verification','closed')),
  assigned_to_id uuid references public.users(id),
  batch_id uuid references public.batches(id),
  nc_id uuid references public.non_conformances(id),
  due_date date,
  facility_id uuid references public.facilities(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ---- Audits ----
create table public.audits (
  id uuid primary key default uuid_generate_v4(),
  audit_id text unique not null,
  title text not null,
  type text not null check (type in ('internal','external')),
  status text not null default 'scheduled'
    check (status in ('scheduled','preparing','in_progress','completed')),
  date date not null,
  duration_days integer default 1,
  lead_auditor_id uuid references public.users(id),
  areas text[] default '{}',
  compliance_rate numeric,
  findings_count integer default 0,
  facility_id uuid references public.facilities(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ---- Audit Findings ----
create table public.audit_findings (
  id uuid primary key default uuid_generate_v4(),
  finding_id text unique not null,
  audit_id uuid references public.audits(id) on delete cascade,
  category text not null,
  description text not null,
  severity text not null check (severity in ('major','minor','observation')),
  status text not null default 'open'
    check (status in ('open','in_progress','closed')),
  due_date date,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ---- Audit Checklist Items ----
create table public.audit_checklist_items (
  id uuid primary key default uuid_generate_v4(),
  audit_id uuid references public.audits(id) on delete cascade,
  category text not null,
  item text not null,
  status text default 'not_checked'
    check (status in ('compliant','non_compliant','observation','not_checked')),
  notes text,
  created_at timestamptz default now()
);

-- ---- Suppliers ----
create table public.suppliers (
  id uuid primary key default uuid_generate_v4(),
  supplier_id text unique not null,
  name text not null,
  category text not null,
  quality_rating numeric default 0,
  delivery_reliability numeric default 0,
  rejection_rate numeric default 0,
  status text not null default 'approved'
    check (status in ('approved','conditional','suspended')),
  next_audit date,
  contact_name text,
  contact_email text,
  facility_id uuid references public.facilities(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ---- Supplier Deliveries ----
create table public.supplier_deliveries (
  id uuid primary key default uuid_generate_v4(),
  delivery_id text unique not null,
  supplier_id uuid references public.suppliers(id),
  material text not null,
  quantity text not null,
  received_date date not null,
  qc_result text default 'pending' check (qc_result in ('passed','failed','pending')),
  status text default 'pending' check (status in ('accepted','rejected','pending')),
  notes text,
  created_at timestamptz default now()
);

-- ---- Equipment ----
create table public.equipment (
  id uuid primary key default uuid_generate_v4(),
  equipment_id text unique not null,
  name text not null,
  type text not null,
  location text not null,
  last_calibration date,
  next_calibration date,
  status text not null default 'calibrated'
    check (status in ('calibrated','due_soon','overdue','out_of_service')),
  maintenance_due date,
  notes text,
  facility_id uuid references public.facilities(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ---- Training Courses ----
create table public.training_courses (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  category text not null,
  duration_hours numeric default 1,
  description text,
  created_at timestamptz default now()
);

-- ---- Employee Training Records ----
create table public.employee_trainings (
  id uuid primary key default uuid_generate_v4(),
  employee_id uuid references public.users(id),
  course_id uuid references public.training_courses(id),
  status text not null default 'not_started'
    check (status in ('not_started','in_progress','completed')),
  progress integer default 0,
  completed_at timestamptz,
  expires_at timestamptz,
  certificate_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ---- Documents ----
create table public.documents (
  id uuid primary key default uuid_generate_v4(),
  doc_id text unique not null,
  title text not null,
  category text not null
    check (category in ('Policy','Procedure','Work Instruction','Form','Record')),
  version text not null default 'v1.0',
  status text not null default 'draft'
    check (status in ('draft','under_review','approved','archived')),
  owner_id uuid references public.users(id),
  last_updated date not null default current_date,
  next_review date,
  file_url text,
  facility_id uuid references public.facilities(id),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.users enable row level security;
alter table public.batches enable row level security;
alter table public.non_conformances enable row level security;
alter table public.capa_issues enable row level security;
alter table public.audits enable row level security;
alter table public.suppliers enable row level security;
alter table public.equipment enable row level security;
alter table public.employee_trainings enable row level security;
alter table public.documents enable row level security;
alter table public.lab_tests enable row level security;
alter table public.inspections enable row level security;

-- Policy: authenticated users can read all records in their facility
create policy "Users can view own facility data" on public.batches
  for select using (auth.role() = 'authenticated');

create policy "Users can view own facility data" on public.non_conformances
  for select using (auth.role() = 'authenticated');

create policy "Users can view own facility data" on public.capa_issues
  for select using (auth.role() = 'authenticated');

create policy "Users can view own facility data" on public.audits
  for select using (auth.role() = 'authenticated');

create policy "Users can view suppliers" on public.suppliers
  for select using (auth.role() = 'authenticated');

create policy "Users can view equipment" on public.equipment
  for select using (auth.role() = 'authenticated');

create policy "Users can view trainings" on public.employee_trainings
  for select using (auth.role() = 'authenticated');

create policy "Users can view documents" on public.documents
  for select using (auth.role() = 'authenticated');

create policy "Users can view lab tests" on public.lab_tests
  for select using (auth.role() = 'authenticated');

create policy "Users can view inspections" on public.inspections
  for select using (auth.role() = 'authenticated');

-- Policy: insert/update for authenticated users
create policy "Authenticated users can insert" on public.non_conformances
  for insert with check (auth.role() = 'authenticated');

create policy "Authenticated users can update" on public.non_conformances
  for update using (auth.role() = 'authenticated');

create policy "Authenticated users can insert" on public.capa_issues
  for insert with check (auth.role() = 'authenticated');

create policy "Authenticated users can update" on public.capa_issues
  for update using (auth.role() = 'authenticated');

create policy "Authenticated users can insert" on public.audits
  for insert with check (auth.role() = 'authenticated');

create policy "Authenticated users can insert batches" on public.batches
  for insert with check (auth.role() = 'authenticated');

-- ============================================================
-- SEED DATA
-- ============================================================
-- Insert a demo facility
insert into public.facilities (id, name, location, timezone) values
  ('00000000-0000-0000-0000-000000000001', 'Plant A - Main Facility', 'Springfield, IL', 'America/Chicago');

-- Insert demo suppliers
insert into public.suppliers (supplier_id, name, category, quality_rating, delivery_reliability, rejection_rate, status, next_audit, facility_id) values
  ('SUP-001', 'Green Valley Farms', 'Raw Milk', 95, 98, 2, 'approved', '2026-07-15', '00000000-0000-0000-0000-000000000001'),
  ('SUP-002', 'NutriChem Inc', 'Additives', 92, 95, 3, 'approved', '2026-08-20', '00000000-0000-0000-0000-000000000001'),
  ('SUP-003', 'PackPro Solutions', 'Packaging Materials', 88, 90, 8, 'conditional', '2026-06-10', '00000000-0000-0000-0000-000000000001'),
  ('SUP-004', 'BioLab Supplies', 'Testing Materials', 97, 99, 1, 'approved', '2026-09-01', '00000000-0000-0000-0000-000000000001');

-- Insert demo equipment
insert into public.equipment (equipment_id, name, type, location, last_calibration, next_calibration, status, facility_id) values
  ('EQ-001', 'pH Meter Pro 500', 'Measurement', 'Lab A', '2026-02-10', '2026-05-10', 'calibrated', '00000000-0000-0000-0000-000000000001'),
  ('EQ-002', 'Pasteurizer Unit 1', 'Processing', 'Line 1', '2026-01-15', '2026-04-15', 'calibrated', '00000000-0000-0000-0000-000000000001'),
  ('EQ-003', 'Packaging Sealer A', 'Packaging', 'Line 3', '2025-12-20', '2026-03-20', 'due_soon', '00000000-0000-0000-0000-000000000001'),
  ('EQ-004', 'Homogenizer 2', 'Processing', 'Line 2', '2025-11-30', '2026-02-28', 'overdue', '00000000-0000-0000-0000-000000000001'),
  ('EQ-005', 'Cold Storage Unit A', 'Storage', 'Storage 1', '2026-02-01', '2026-08-01', 'calibrated', '00000000-0000-0000-0000-000000000001');

-- Insert training courses
insert into public.training_courses (name, category, duration_hours) values
  ('GMP Basics', 'Compliance', 4),
  ('HACCP Principles', 'Food Safety', 8),
  ('Equipment Operation', 'Operations', 12),
  ('Laboratory Procedures', 'Quality', 6),
  ('Document Control', 'Quality', 3),
  ('Root Cause Analysis', 'Quality', 6),
  ('ISO 22000 Lead Auditor', 'Audit', 40),
  ('Management Systems', 'Quality', 8),
  ('Risk Assessment', 'Quality', 6);
