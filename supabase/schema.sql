-- LabCare Laboratory & Diagnostic Management System (LDMS)
-- Supabase PostgreSQL Schema for Patient, Appointment, Booking, Sample, Report & SMS Data
-- Run this script once in your Supabase Dashboard -> SQL Editor

-- 1. Patients Master Directory
CREATE TABLE IF NOT EXISTS public.patients (
  id TEXT PRIMARY KEY,
  ref_number TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  parent_or_spouse_name TEXT,
  dob TEXT DEFAULT '',
  age INTEGER NOT NULL DEFAULT 0,
  gender TEXT NOT NULL DEFAULT 'Male',
  mobile TEXT NOT NULL,
  alt_mobile TEXT,
  email TEXT,
  address TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  district TEXT NOT NULL DEFAULT '',
  state TEXT NOT NULL DEFAULT '',
  pincode TEXT NOT NULL DEFAULT '',
  blood_group TEXT,
  referring_doctor_id TEXT,
  referring_doctor_name TEXT,
  registration_date TEXT NOT NULL,
  medical_history TEXT,
  special_instructions TEXT,
  selected_test_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  selected_test_names JSONB NOT NULL DEFAULT '[]'::jsonb,
  notes TEXT,
  outstanding_balance NUMERIC(12, 2) NOT NULL DEFAULT 0,
  payment_status TEXT DEFAULT 'UNPAID',
  appointment_id TEXT,
  is_archived BOOLEAN NOT NULL DEFAULT false,
  archived_at TEXT,
  archive_reason TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Scheduling & Home Collection Appointments
CREATE TABLE IF NOT EXISTS public.appointments (
  id TEXT PRIMARY KEY,
  patient_id TEXT,
  patient_name TEXT NOT NULL,
  parent_or_spouse_name TEXT,
  dob TEXT,
  age INTEGER,
  gender TEXT,
  mobile TEXT NOT NULL,
  email TEXT,
  blood_group TEXT,
  referring_doctor_id TEXT,
  referring_doctor_name TEXT,
  city TEXT,
  pincode TEXT,
  medical_history TEXT,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  selected_test_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  selected_package_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_home_collection BOOLEAN NOT NULL DEFAULT false,
  collection_address TEXT,
  status TEXT NOT NULL DEFAULT 'BOOKED',
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Test Bookings & Billing Invoices
CREATE TABLE IF NOT EXISTS public.bookings (
  id TEXT PRIMARY KEY,
  invoice_number TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  patient_ref TEXT NOT NULL,
  patient_name TEXT NOT NULL,
  patient_age INTEGER NOT NULL DEFAULT 0,
  patient_gender TEXT NOT NULL DEFAULT 'Male',
  mobile TEXT NOT NULL,
  booking_date TEXT NOT NULL,
  test_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  package_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  discount_percent NUMERIC(5, 2) NOT NULL DEFAULT 0,
  net_payable NUMERIC(12, 2) NOT NULL DEFAULT 0,
  paid_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  due_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'Cash',
  referring_doctor_id TEXT,
  referring_doctor_name TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING_SAMPLE',
  report_id TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Specimen Collection & Accession Samples
CREATE TABLE IF NOT EXISTS public.samples (
  id TEXT PRIMARY KEY,
  barcode TEXT NOT NULL,
  booking_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  patient_ref TEXT NOT NULL,
  patient_name TEXT NOT NULL,
  test_names JSONB NOT NULL DEFAULT '[]'::jsonb,
  sample_type TEXT NOT NULL DEFAULT '',
  container_type TEXT NOT NULL DEFAULT '',
  collection_time TEXT,
  collected_by TEXT,
  location TEXT NOT NULL DEFAULT 'In-Lab',
  status TEXT NOT NULL DEFAULT 'COLLECTION_PENDING',
  rejection_reason TEXT,
  accepted_at TEXT,
  tested_at TEXT,
  is_tested_archived BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Diagnostic Reports, Test Results & Verification
CREATE TABLE IF NOT EXISTS public.reports (
  id TEXT PRIMARY KEY,
  report_number TEXT NOT NULL,
  booking_id TEXT NOT NULL,
  patient_id TEXT NOT NULL,
  patient_ref TEXT NOT NULL,
  patient_name TEXT NOT NULL,
  parent_or_spouse_name TEXT,
  age INTEGER NOT NULL DEFAULT 0,
  gender TEXT NOT NULL DEFAULT 'Male',
  mobile TEXT NOT NULL,
  referring_doctor_name TEXT NOT NULL DEFAULT '',
  sample_collection_date TEXT NOT NULL DEFAULT '',
  sample_received_date TEXT NOT NULL DEFAULT '',
  report_date TEXT NOT NULL DEFAULT '',
  test_groups JSONB NOT NULL DEFAULT '[]'::jsonb,
  clinical_remarks TEXT NOT NULL DEFAULT '',
  interpretation TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'PENDING_ENTRY',
  technician_name TEXT NOT NULL DEFAULT '',
  technician_signature_url TEXT,
  pathologist_name TEXT,
  pathologist_designation TEXT,
  pathologist_signature_url TEXT,
  verified_at TEXT,
  published_at TEXT,
  qr_code_verification_url TEXT NOT NULL DEFAULT '',
  version INTEGER NOT NULL DEFAULT 1,
  download_count INTEGER NOT NULL DEFAULT 0,
  correction_remarks TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Patient SMS & OTP Forwarding Logs
CREATE TABLE IF NOT EXISTS public.dispatched_sms (
  id TEXT PRIMARY KEY,
  recipient_mobile TEXT NOT NULL,
  patient_name TEXT NOT NULL,
  patient_ref TEXT NOT NULL,
  message_type TEXT NOT NULL,
  otp_code TEXT,
  message_body TEXT NOT NULL,
  status TEXT NOT NULL,
  gateway_provider TEXT NOT NULL,
  sent_at TEXT NOT NULL,
  expires_at TEXT,
  delivery_response TEXT
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_patients_ref_number ON public.patients(ref_number);
CREATE INDEX IF NOT EXISTS idx_patients_mobile ON public.patients(mobile);
CREATE INDEX IF NOT EXISTS idx_appointments_mobile ON public.appointments(mobile);
CREATE INDEX IF NOT EXISTS idx_bookings_patient_id ON public.bookings(patient_id);
CREATE INDEX IF NOT EXISTS idx_bookings_patient_ref ON public.bookings(patient_ref);
CREATE INDEX IF NOT EXISTS idx_samples_patient_id ON public.samples(patient_id);
CREATE INDEX IF NOT EXISTS idx_samples_booking_id ON public.samples(booking_id);
CREATE INDEX IF NOT EXISTS idx_reports_patient_id ON public.reports(patient_id);
CREATE INDEX IF NOT EXISTS idx_reports_report_number ON public.reports(report_number);
CREATE INDEX IF NOT EXISTS idx_dispatched_sms_patient_ref ON public.dispatched_sms(patient_ref);

-- Grant table permissions for Supabase client access (Publishable / Anon & Authenticated)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON TABLE public.patients TO anon, authenticated;
GRANT ALL ON TABLE public.appointments TO anon, authenticated;
GRANT ALL ON TABLE public.bookings TO anon, authenticated;
GRANT ALL ON TABLE public.samples TO anon, authenticated;
GRANT ALL ON TABLE public.reports TO anon, authenticated;
GRANT ALL ON TABLE public.dispatched_sms TO anon, authenticated;

-- Enable Row Level Security with client policies (tighten via Supabase Auth when ready)
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.samples ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dispatched_sms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow all LIMS operations on patients" ON public.patients;
CREATE POLICY "Allow all LIMS operations on patients" ON public.patients FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all LIMS operations on appointments" ON public.appointments;
CREATE POLICY "Allow all LIMS operations on appointments" ON public.appointments FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all LIMS operations on bookings" ON public.bookings;
CREATE POLICY "Allow all LIMS operations on bookings" ON public.bookings FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all LIMS operations on samples" ON public.samples;
CREATE POLICY "Allow all LIMS operations on samples" ON public.samples FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all LIMS operations on reports" ON public.reports;
CREATE POLICY "Allow all LIMS operations on reports" ON public.reports FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow all LIMS operations on dispatched_sms" ON public.dispatched_sms;
CREATE POLICY "Allow all LIMS operations on dispatched_sms" ON public.dispatched_sms FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);
