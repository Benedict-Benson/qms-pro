// ============================================================
// QMS Pro - Type Definitions
// ============================================================

export type Severity = 'high' | 'medium' | 'low'
export type NCStatus = 'open' | 'investigating' | 'resolved' | 'closed'
export type AuditType = 'internal' | 'external'
export type AuditStatus = 'scheduled' | 'preparing' | 'in_progress' | 'completed'
export type SupplierStatus = 'approved' | 'conditional' | 'suspended'
export type DocumentStatus = 'draft' | 'under_review' | 'approved' | 'archived'
export type TrainingStatus = 'not_started' | 'in_progress' | 'completed'
export type EquipmentStatus = 'calibrated' | 'due_soon' | 'overdue' | 'out_of_service'
export type BatchStatus = 'planned' | 'in_progress' | 'completed' | 'on_hold' | 'rejected'
export type LabTestStatus = 'pending' | 'in_progress' | 'completed' | 'overdue' | 'failed'
export type CAPAStage = 'investigation' | 'root_cause' | 'corrective_action' | 'verification' | 'closed'
export type InspectionResult = 'pass' | 'fail' | 'pending'

// ---- User ----
export interface User {
  id: string
  email: string
  full_name: string
  role: string
  department: string
  avatar_initials: string
  facility_id: string
  created_at: string
}

// ---- Facility ----
export interface Facility {
  id: string
  name: string
  location: string
  timezone: string
}

// ---- Non-Conformance ----
export interface NonConformance {
  id: string
  issue_id: string         // e.g. NC-2024-045
  category: string
  batch_id: string
  severity: Severity
  reported_by: string
  reported_by_id: string
  date: string
  assigned_to: string
  assigned_to_id: string
  status: NCStatus
  description: string
  root_cause?: string
  corrective_action?: string
  resolved_at?: string
  created_at: string
  updated_at: string
}

// ---- CAPA ----
export interface CAPAIssue {
  id: string
  capa_id: string          // e.g. CAPA-2024-015
  title: string
  description: string
  severity: Severity
  stage: CAPAStage
  assigned_to: string
  assigned_to_id: string
  batch_id?: string
  nc_id?: string
  due_date: string
  created_at: string
  updated_at: string
}

// ---- Audit ----
export interface Audit {
  id: string
  audit_id: string         // e.g. AUD-2024-012
  title: string
  type: AuditType
  status: AuditStatus
  date: string
  duration_days: number
  lead_auditor: string
  lead_auditor_id: string
  areas: string[]
  compliance_rate?: number
  findings_count?: number
  created_at: string
}

export interface AuditFinding {
  id: string
  finding_id: string
  audit_id: string
  category: string
  description: string
  severity: 'major' | 'minor' | 'observation'
  status: 'open' | 'in_progress' | 'closed'
  due_date: string
  created_at: string
}

export interface AuditChecklistItem {
  id: string
  category: string
  item: string
  status: 'compliant' | 'non_compliant' | 'observation' | 'not_checked'
  notes?: string
}

// ---- Supplier ----
export interface Supplier {
  id: string
  supplier_id: string      // e.g. SUP-001
  name: string
  category: string
  quality_rating: number   // 0-100
  delivery_reliability: number
  rejection_rate: number
  status: SupplierStatus
  next_audit: string
  contact_name?: string
  contact_email?: string
  created_at: string
}

export interface SupplierDelivery {
  id: string
  delivery_id: string
  supplier_id: string
  supplier_name: string
  material: string
  quantity: string
  received_date: string
  qc_result: 'passed' | 'failed' | 'pending'
  status: 'accepted' | 'rejected' | 'pending'
  notes?: string
}

// ---- Equipment ----
export interface Equipment {
  id: string
  equipment_id: string     // e.g. EQ-001
  name: string
  type: string
  location: string
  last_calibration: string
  next_calibration: string
  status: EquipmentStatus
  maintenance_due?: string
  notes?: string
}

// ---- Training ----
export interface TrainingCourse {
  id: string
  name: string
  category: string
  duration_hours: number
  description?: string
}

export interface EmployeeTraining {
  id: string
  employee_id: string
  employee_name: string
  role: string
  department: string
  course_id: string
  course_name: string
  status: TrainingStatus
  progress?: number        // 0-100 for in_progress
  completed_at?: string
  expires_at?: string
  certificate_url?: string
}

// ---- Document ----
export interface QMSDocument {
  id: string
  doc_id: string           // e.g. DOC-2024-156
  title: string
  category: 'Policy' | 'Procedure' | 'Work Instruction' | 'Form' | 'Record'
  version: string
  status: DocumentStatus
  owner: string
  owner_id: string
  last_updated: string
  next_review?: string
  file_url?: string
  created_at: string
}

// ---- Production / Batch ----
export interface Batch {
  id: string
  batch_id: string         // e.g. B-2350
  product: string
  line: string
  quantity: string
  unit: string
  start_time: string
  end_time?: string
  status: BatchStatus
  qc_status: InspectionResult
  operator_id: string
  notes?: string
}

// ---- Quality Control Inspection ----
export interface Inspection {
  id: string
  inspection_id: string    // e.g. INSP-2024-123
  batch_id: string
  product: string
  inspector: string
  inspector_id: string
  status: 'in_progress' | 'completed'
  progress_done: number
  progress_total: number
  result?: InspectionResult
  issues_found?: number
  completed_at?: string
}

export interface QCCheckpoint {
  id: string
  checkpoint_id: string    // e.g. QC-001
  name: string
  frequency: string
  last_check: string
  inspector: string
  status: 'pass' | 'fail' | 'pending'
}

// ---- Laboratory ----
export interface LabTest {
  id: string
  test_id: string          // e.g. LAB-2024-089
  batch_id: string
  test_type: string
  product: string
  requested_by: string
  due_date: string
  status: LabTestStatus
  result?: string
  analyst?: string
  completed_at?: string
}

// ---- Analytics ----
export interface DashboardStats {
  total_batches_today: number
  total_batches_change: number
  failed_quality_tests: number
  failed_tests_change: number
  open_capa_issues: number
  overdue_capa: number
  pending_audits: number
  next_audit_date: string
}

export interface AnalyticsData {
  overall_quality_rate: number
  quality_rate_change: number
  defect_rate: number
  defect_rate_change: number
  capa_closure_rate: number
  closure_rate_change: number
  audit_compliance: number
  monthly_batches: number
  monthly_tests: number
  monthly_nc: number
  avg_resolution_days: number
}

// ---- Supabase Tables Map ----
export interface Database {
  public: {
    Tables: {
      non_conformances: { Row: NonConformance }
      capa_issues: { Row: CAPAIssue }
      audits: { Row: Audit }
      audit_findings: { Row: AuditFinding }
      suppliers: { Row: Supplier }
      supplier_deliveries: { Row: SupplierDelivery }
      equipment: { Row: Equipment }
      employee_trainings: { Row: EmployeeTraining }
      documents: { Row: QMSDocument }
      batches: { Row: Batch }
      inspections: { Row: Inspection }
      qc_checkpoints: { Row: QCCheckpoint }
      lab_tests: { Row: LabTest }
      users: { Row: User }
      facilities: { Row: Facility }
    }
  }
}
