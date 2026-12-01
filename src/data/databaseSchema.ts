export interface TableInfo {
  name: string;
  category: string;
  description: string;
  columns: { name: string; type: string; constraints?: string; description: string }[];
  sqlDDL: string;
}

export const ALL_40_TABLES: TableInfo[] = [
  {
    name: 'users',
    category: 'Authentication & Access',
    description: 'Central system users for staff, technicians, pathologists, and administrators',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Unique user identifier' },
      { name: 'email', type: 'VARCHAR(255)', constraints: 'UNIQUE NOT NULL', description: 'User login email address' },
      { name: 'password_hash', type: 'TEXT', constraints: 'NOT NULL', description: 'Argon2 / Bcrypt encrypted password hash' },
      { name: 'full_name', type: 'VARCHAR(150)', constraints: 'NOT NULL', description: 'Full legal name' },
      { name: 'mobile', type: 'VARCHAR(15)', constraints: 'UNIQUE NOT NULL', description: '10-digit mobile number' },
      { name: 'role_id', type: 'UUID', constraints: 'REFERENCES roles(id)', description: 'Assigned system role' },
      { name: 'is_active', type: 'BOOLEAN', constraints: 'DEFAULT true', description: 'Account status flag' },
      { name: 'created_at', type: 'TIMESTAMPTZ', constraints: 'DEFAULT clock_timestamp()', description: 'Record creation timestamp' }
    ],
    sqlDDL: `CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  mobile VARCHAR(15) UNIQUE NOT NULL,
  role_id UUID REFERENCES roles(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT clock_timestamp(),
  updated_at TIMESTAMPTZ DEFAULT clock_timestamp()
);`
  },
  {
    name: 'roles',
    category: 'Authentication & Access',
    description: 'System roles for Role-Based Access Control (RBAC)',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Role identifier' },
      { name: 'role_name', type: 'VARCHAR(50)', constraints: 'UNIQUE NOT NULL', description: 'Role key (e.g., SUPER_ADMIN, PATHOLOGIST, TECHNICIAN)' },
      { name: 'display_name', type: 'VARCHAR(100)', constraints: 'NOT NULL', description: 'Human-friendly role label' },
      { name: 'description', type: 'TEXT', constraints: '', description: 'Detailed privileges description' }
    ],
    sqlDDL: `CREATE TABLE roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role_name VARCHAR(50) UNIQUE NOT NULL,
  display_name VARCHAR(100) NOT NULL,
  description TEXT
);`
  },
  {
    name: 'permissions',
    category: 'Authentication & Access',
    description: 'Granular system actions (view, create, edit, delete, verify, approve, publish)',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Permission ID' },
      { name: 'slug', type: 'VARCHAR(100)', constraints: 'UNIQUE NOT NULL', description: 'e.g. results.verify, reports.publish' },
      { name: 'module', type: 'VARCHAR(50)', constraints: 'NOT NULL', description: 'Target module' }
    ],
    sqlDDL: `CREATE TABLE permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(100) UNIQUE NOT NULL,
  module VARCHAR(50) NOT NULL,
  description TEXT
);`
  },
  {
    name: 'role_permissions',
    category: 'Authentication & Access',
    description: 'Many-to-many junction mapping roles to granular permissions',
    columns: [
      { name: 'role_id', type: 'UUID', constraints: 'REFERENCES roles(id) ON DELETE CASCADE', description: 'Role ID' },
      { name: 'permission_id', type: 'UUID', constraints: 'REFERENCES permissions(id) ON DELETE CASCADE', description: 'Permission ID' }
    ],
    sqlDDL: `CREATE TABLE role_permissions (
  role_id UUID REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);`
  },
  {
    name: 'patients',
    category: 'Patient Management',
    description: 'Master patient records with clinical demographics and unique Reference ID',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Internal patient UUID' },
      { name: 'ref_number', type: 'VARCHAR(30)', constraints: 'UNIQUE NOT NULL', description: 'Unique human readable patient ref (e.g. GC-2026-8812)' },
      { name: 'full_name', type: 'VARCHAR(150)', constraints: 'NOT NULL', description: 'Patient legal name' },
      { name: 'dob', type: 'DATE', constraints: 'NOT NULL', description: 'Date of birth' },
      { name: 'age', type: 'INTEGER', constraints: 'NOT NULL', description: 'Calculated patient age' },
      { name: 'gender', type: 'VARCHAR(10)', constraints: 'NOT NULL CHECK (gender IN (\'Male\', \'Female\', \'Other\'))', description: 'Gender for reference interval calculation' },
      { name: 'mobile', type: 'VARCHAR(15)', constraints: 'NOT NULL', description: 'Registered 10-digit mobile number' },
      { name: 'email', type: 'VARCHAR(255)', constraints: '', description: 'Patient email' },
      { name: 'address', type: 'TEXT', constraints: '', description: 'Street address' },
      { name: 'city', type: 'VARCHAR(100)', constraints: 'NOT NULL', description: 'City' },
      { name: 'pincode', type: 'VARCHAR(10)', constraints: 'NOT NULL', description: 'PIN Code' },
      { name: 'blood_group', type: 'VARCHAR(5)', constraints: '', description: 'Blood group ABO/Rh' },
      { name: 'referring_doctor_id', type: 'UUID', constraints: 'REFERENCES doctors(id)', description: 'Referring clinician' },
      { name: 'outstanding_balance', type: 'DECIMAL(10,2)', constraints: 'DEFAULT 0.00', description: 'Due balance amount' }
    ],
    sqlDDL: `CREATE TABLE patients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ref_number VARCHAR(30) UNIQUE NOT NULL,
  full_name VARCHAR(150) NOT NULL,
  dob DATE NOT NULL,
  age INTEGER NOT NULL,
  gender VARCHAR(10) NOT NULL CHECK (gender IN ('Male', 'Female', 'Other')),
  mobile VARCHAR(15) NOT NULL,
  alt_mobile VARCHAR(15),
  email VARCHAR(255),
  address TEXT,
  city VARCHAR(100) NOT NULL,
  district VARCHAR(100),
  state VARCHAR(100),
  pincode VARCHAR(10) NOT NULL,
  blood_group VARCHAR(5),
  referring_doctor_id UUID REFERENCES doctors(id),
  medical_history TEXT,
  outstanding_balance DECIMAL(10,2) DEFAULT 0.00,
  created_at TIMESTAMPTZ DEFAULT clock_timestamp()
);
CREATE INDEX idx_patients_mobile ON patients(mobile);
CREATE INDEX idx_patients_ref ON patients(ref_number);`
  },
  {
    name: 'patient_contacts',
    category: 'Patient Management',
    description: 'Alternative contacts, guardians, emergency contact details',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Contact ID' },
      { name: 'patient_id', type: 'UUID', constraints: 'REFERENCES patients(id) ON DELETE CASCADE', description: 'Parent patient' },
      { name: 'contact_name', type: 'VARCHAR(150)', constraints: 'NOT NULL', description: 'Guardian or relative name' },
      { name: 'relation', type: 'VARCHAR(50)', constraints: 'NOT NULL', description: 'Relationship' },
      { name: 'phone', type: 'VARCHAR(15)', constraints: 'NOT NULL', description: 'Emergency phone' }
    ],
    sqlDDL: `CREATE TABLE patient_contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES patients(id) ON DELETE CASCADE,
  contact_name VARCHAR(150) NOT NULL,
  relation VARCHAR(50) NOT NULL,
  phone VARCHAR(15) NOT NULL
);`
  },
  {
    name: 'doctors',
    category: 'Clinical Network',
    description: 'Referring doctors, clinics, hospital affiliations, and referral analytics',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Doctor ID' },
      { name: 'name', type: 'VARCHAR(150)', constraints: 'NOT NULL', description: 'Doctor name with title' },
      { name: 'qualification', type: 'VARCHAR(100)', constraints: 'NOT NULL', description: 'MBBS, MD, MS, etc.' },
      { name: 'specialization', type: 'VARCHAR(100)', constraints: 'NOT NULL', description: 'Cardiology, General Medicine, etc.' },
      { name: 'hospital', type: 'VARCHAR(200)', constraints: 'NOT NULL', description: 'Clinic or hospital affiliation' },
      { name: 'mobile', type: 'VARCHAR(15)', constraints: 'NOT NULL', description: 'Mobile contact' },
      { name: 'commission_percent', type: 'DECIMAL(5,2)', constraints: 'DEFAULT 0.00', description: 'Referral incentive rate' }
    ],
    sqlDDL: `CREATE TABLE doctors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(150) NOT NULL,
  qualification VARCHAR(100) NOT NULL,
  specialization VARCHAR(100) NOT NULL,
  hospital VARCHAR(200) NOT NULL,
  mobile VARCHAR(15) NOT NULL,
  email VARCHAR(255),
  address TEXT,
  commission_percent DECIMAL(5,2) DEFAULT 0.00,
  created_at TIMESTAMPTZ DEFAULT clock_timestamp()
);`
  },
  {
    name: 'appointments',
    category: 'Scheduling & Bookings',
    description: 'Patient clinic visits and home sample collection appointments',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Appointment ID' },
      { name: 'patient_id', type: 'UUID', constraints: 'REFERENCES patients(id)', description: 'Registered patient (if existing)' },
      { name: 'patient_name', type: 'VARCHAR(150)', constraints: 'NOT NULL', description: 'Patient name' },
      { name: 'mobile', type: 'VARCHAR(15)', constraints: 'NOT NULL', description: 'Patient phone' },
      { name: 'appointment_date', type: 'DATE', constraints: 'NOT NULL', description: 'Scheduled date' },
      { name: 'time_slot', type: 'VARCHAR(20)', constraints: 'NOT NULL', description: 'Scheduled time' },
      { name: 'is_home_collection', type: 'BOOLEAN', constraints: 'DEFAULT false', description: 'Home visit request flag' },
      { name: 'status', type: 'VARCHAR(20)', constraints: 'DEFAULT \'BOOKED\'', description: 'BOOKED, WALK_IN, COMPLETED, CANCELLED' }
    ],
    sqlDDL: `CREATE TABLE appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES patients(id),
  patient_name VARCHAR(150) NOT NULL,
  mobile VARCHAR(15) NOT NULL,
  appointment_date DATE NOT NULL,
  time_slot VARCHAR(20) NOT NULL,
  is_home_collection BOOLEAN DEFAULT false,
  collection_address TEXT,
  referring_doctor_id UUID REFERENCES doctors(id),
  status VARCHAR(20) DEFAULT 'BOOKED',
  created_at TIMESTAMPTZ DEFAULT clock_timestamp()
);`
  },
  {
    name: 'departments',
    category: 'Diagnostic Catalog',
    description: 'Laboratory sections: Pathology, Biochemistry, Microbiology, Radiology, etc.',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Department ID' },
      { name: 'name', type: 'VARCHAR(100)', constraints: 'UNIQUE NOT NULL', description: 'Department Name' },
      { name: 'code', type: 'VARCHAR(20)', constraints: 'UNIQUE NOT NULL', description: 'Short code' }
    ],
    sqlDDL: `CREATE TABLE departments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) UNIQUE NOT NULL,
  code VARCHAR(20) UNIQUE NOT NULL,
  head_of_department VARCHAR(150)
);`
  },
  {
    name: 'test_categories',
    category: 'Diagnostic Catalog',
    description: 'Categories (Hematology, Serology, Hormones, Urine, etc.)',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Category ID' },
      { name: 'department_id', type: 'UUID', constraints: 'REFERENCES departments(id)', description: 'Parent department' },
      { name: 'name', type: 'VARCHAR(100)', constraints: 'UNIQUE NOT NULL', description: 'Category name' }
    ],
    sqlDDL: `CREATE TABLE test_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  department_id UUID REFERENCES departments(id),
  name VARCHAR(100) UNIQUE NOT NULL,
  description TEXT
);`
  },
  {
    name: 'tests',
    category: 'Diagnostic Catalog',
    description: 'Master diagnostic tests catalogue with pricing, specimen, and turnaround time',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Test ID' },
      { name: 'code', type: 'VARCHAR(30)', constraints: 'UNIQUE NOT NULL', description: 'Test Code (e.g. CBC-01, LFT-02)' },
      { name: 'name', type: 'VARCHAR(200)', constraints: 'NOT NULL', description: 'Full investigation name' },
      { name: 'category_id', type: 'UUID', constraints: 'REFERENCES test_categories(id)', description: 'Test category' },
      { name: 'sample_type', type: 'VARCHAR(50)', constraints: 'NOT NULL', description: 'Whole Blood, Serum, Urine, etc.' },
      { name: 'container_type', type: 'VARCHAR(50)', constraints: 'NOT NULL', description: 'EDTA Purple, SST Gold, Plain Red' },
      { name: 'fasting_required', type: 'BOOLEAN', constraints: 'DEFAULT false', description: '10-12 hrs fasting necessary' },
      { name: 'processing_time_mins', type: 'INTEGER', constraints: 'DEFAULT 120', description: 'Standard turnaround time' },
      { name: 'price', type: 'DECIMAL(10,2)', constraints: 'NOT NULL', description: 'Test price in INR' },
      { name: 'is_active', type: 'BOOLEAN', constraints: 'DEFAULT true', description: 'Active status' }
    ],
    sqlDDL: `CREATE TABLE tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(30) UNIQUE NOT NULL,
  name VARCHAR(200) NOT NULL,
  category_id UUID REFERENCES test_categories(id),
  sample_type VARCHAR(50) NOT NULL,
  container_type VARCHAR(50) NOT NULL,
  sample_volume VARCHAR(20) DEFAULT '2-3 mL',
  collection_instructions TEXT,
  fasting_required BOOLEAN DEFAULT false,
  preparation_instructions TEXT,
  processing_time_mins INTEGER DEFAULT 120,
  price DECIMAL(10,2) NOT NULL,
  discount_eligible BOOLEAN DEFAULT true,
  is_active BOOLEAN DEFAULT true
);`
  },
  {
    name: 'test_parameters',
    category: 'Diagnostic Catalog',
    description: 'Parameters belonging to an investigation (e.g., Hemoglobin, RBC, Platelet in CBC)',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Parameter ID' },
      { name: 'test_id', type: 'UUID', constraints: 'REFERENCES tests(id) ON DELETE CASCADE', description: 'Parent test' },
      { name: 'name', type: 'VARCHAR(150)', constraints: 'NOT NULL', description: 'Parameter Name' },
      { name: 'code', type: 'VARCHAR(30)', constraints: 'NOT NULL', description: 'Parameter code' },
      { name: 'unit', type: 'VARCHAR(30)', constraints: 'NOT NULL', description: 'g/dL, mg/dL, /cumm' },
      { name: 'input_type', type: 'VARCHAR(20)', constraints: 'DEFAULT \'numeric\'', description: 'numeric, text, or qualitative' },
      { name: 'method', type: 'VARCHAR(100)', constraints: '', description: 'Spectrophotometry, Flow Cytometry, ELISA' }
    ],
    sqlDDL: `CREATE TABLE test_parameters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  test_id UUID REFERENCES tests(id) ON DELETE CASCADE,
  name VARCHAR(150) NOT NULL,
  code VARCHAR(30) NOT NULL,
  unit VARCHAR(30) NOT NULL,
  input_type VARCHAR(20) DEFAULT 'numeric' CHECK (input_type IN ('numeric', 'text', 'qualitative')),
  method VARCHAR(100)
);`
  },
  {
    name: 'reference_ranges',
    category: 'Diagnostic Catalog',
    description: 'Biological Reference Intervals split by Age, Gender, and Method',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Range ID' },
      { name: 'parameter_id', type: 'UUID', constraints: 'REFERENCES test_parameters(id) ON DELETE CASCADE', description: 'Parameter' },
      { name: 'gender', type: 'VARCHAR(10)', constraints: 'DEFAULT \'ALL\'', description: 'ALL, Male, Female' },
      { name: 'min_age_years', type: 'INTEGER', constraints: 'DEFAULT 0', description: 'Minimum age bracket' },
      { name: 'max_age_years', type: 'INTEGER', constraints: 'DEFAULT 120', description: 'Maximum age bracket' },
      { name: 'normal_min', type: 'DECIMAL(10,2)', constraints: '', description: 'Lower normal limit' },
      { name: 'normal_max', type: 'DECIMAL(10,2)', constraints: '', description: 'Upper normal limit' },
      { name: 'critical_low', type: 'DECIMAL(10,2)', constraints: '', description: 'Critical panic alert low' },
      { name: 'critical_high', type: 'DECIMAL(10,2)', constraints: '', description: 'Critical panic alert high' },
      { name: 'text_range', type: 'VARCHAR(100)', constraints: '', description: 'Descriptive reference range' }
    ],
    sqlDDL: `CREATE TABLE reference_ranges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  parameter_id UUID REFERENCES test_parameters(id) ON DELETE CASCADE,
  gender VARCHAR(10) DEFAULT 'ALL' CHECK (gender IN ('ALL', 'Male', 'Female')),
  min_age_years INTEGER DEFAULT 0,
  max_age_years INTEGER DEFAULT 120,
  normal_min DECIMAL(10,2),
  normal_max DECIMAL(10,2),
  critical_low DECIMAL(10,2),
  critical_high DECIMAL(10,2),
  text_range VARCHAR(100),
  unit VARCHAR(30) NOT NULL
);`
  },
  {
    name: 'test_packages',
    category: 'Diagnostic Packages',
    description: 'Bundled diagnostic packages (Full Body, Diabetic, Cardiac Checkup)',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Package ID' },
      { name: 'code', type: 'VARCHAR(30)', constraints: 'UNIQUE NOT NULL', description: 'Package Code' },
      { name: 'name', type: 'VARCHAR(200)', constraints: 'NOT NULL', description: 'Package title' },
      { name: 'package_price', type: 'DECIMAL(10,2)', constraints: 'NOT NULL', description: 'Discounted bundle price' },
      { name: 'discount_percent', type: 'DECIMAL(5,2)', constraints: 'DEFAULT 0.00', description: 'Savings %' }
    ],
    sqlDDL: `CREATE TABLE test_packages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(30) UNIQUE NOT NULL,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  package_price DECIMAL(10,2) NOT NULL,
  discount_percent DECIMAL(5,2) DEFAULT 0.00,
  is_active BOOLEAN DEFAULT true
);`
  },
  {
    name: 'package_tests',
    category: 'Diagnostic Packages',
    description: 'Junction table linking tests to packages',
    columns: [
      { name: 'package_id', type: 'UUID', constraints: 'REFERENCES test_packages(id) ON DELETE CASCADE', description: 'Package ID' },
      { name: 'test_id', type: 'UUID', constraints: 'REFERENCES tests(id) ON DELETE CASCADE', description: 'Test ID' }
    ],
    sqlDDL: `CREATE TABLE package_tests (
  package_id UUID REFERENCES test_packages(id) ON DELETE CASCADE,
  test_id UUID REFERENCES tests(id) ON DELETE CASCADE,
  PRIMARY KEY (package_id, test_id)
);`
  },
  {
    name: 'bookings',
    category: 'Billing & Order Entry',
    description: 'Patient test booking encounter and financial summary',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Booking ID' },
      { name: 'invoice_number', type: 'VARCHAR(50)', constraints: 'UNIQUE NOT NULL', description: 'Tax Invoice Number' },
      { name: 'patient_id', type: 'UUID', constraints: 'REFERENCES patients(id)', description: 'Patient record' },
      { name: 'total_amount', type: 'DECIMAL(10,2)', constraints: 'NOT NULL', description: 'Subtotal' },
      { name: 'discount_amount', type: 'DECIMAL(10,2)', constraints: 'DEFAULT 0.00', description: 'Discount' },
      { name: 'net_payable', type: 'DECIMAL(10,2)', constraints: 'NOT NULL', description: 'Final payable' },
      { name: 'paid_amount', type: 'DECIMAL(10,2)', constraints: 'NOT NULL', description: 'Amount collected' },
      { name: 'due_amount', type: 'DECIMAL(10,2)', constraints: 'DEFAULT 0.00', description: 'Balance due' },
      { name: 'status', type: 'VARCHAR(30)', constraints: 'DEFAULT \'PENDING_SAMPLE\'', description: 'Workflow status' }
    ],
    sqlDDL: `CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number VARCHAR(50) UNIQUE NOT NULL,
  patient_id UUID REFERENCES patients(id) NOT NULL,
  referring_doctor_id UUID REFERENCES doctors(id),
  total_amount DECIMAL(10,2) NOT NULL,
  discount_amount DECIMAL(10,2) DEFAULT 0.00,
  net_payable DECIMAL(10,2) NOT NULL,
  paid_amount DECIMAL(10,2) NOT NULL,
  due_amount DECIMAL(10,2) DEFAULT 0.00,
  payment_method VARCHAR(20) NOT NULL,
  status VARCHAR(30) DEFAULT 'PENDING_SAMPLE',
  created_at TIMESTAMPTZ DEFAULT clock_timestamp()
);`
  },
  {
    name: 'booking_tests',
    category: 'Billing & Order Entry',
    description: 'Individual test items included in an order',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Line ID' },
      { name: 'booking_id', type: 'UUID', constraints: 'REFERENCES bookings(id) ON DELETE CASCADE', description: 'Booking' },
      { name: 'test_id', type: 'UUID', constraints: 'REFERENCES tests(id)', description: 'Test' },
      { name: 'charged_price', type: 'DECIMAL(10,2)', constraints: 'NOT NULL', description: 'Price billed' }
    ],
    sqlDDL: `CREATE TABLE booking_tests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES bookings(id) ON DELETE CASCADE,
  test_id UUID REFERENCES tests(id),
  charged_price DECIMAL(10,2) NOT NULL
);`
  },
  {
    name: 'invoices',
    category: 'Billing & Order Entry',
    description: 'Compliant GST invoices generated for diagnostic encounters',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Invoice ID' },
      { name: 'booking_id', type: 'UUID', constraints: 'REFERENCES bookings(id)', description: 'Booking reference' },
      { name: 'invoice_number', type: 'VARCHAR(50)', constraints: 'UNIQUE NOT NULL', description: 'Number' },
      { name: 'gstin', type: 'VARCHAR(20)', constraints: '', description: 'Lab GSTIN' },
      { name: 'cgst', type: 'DECIMAL(10,2)', constraints: 'DEFAULT 0.00', description: 'CGST' },
      { name: 'sgst', type: 'DECIMAL(10,2)', constraints: 'DEFAULT 0.00', description: 'SGST' }
    ],
    sqlDDL: `CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES bookings(id) NOT NULL,
  invoice_number VARCHAR(50) UNIQUE NOT NULL,
  patient_id UUID REFERENCES patients(id) NOT NULL,
  subtotal DECIMAL(10,2) NOT NULL,
  tax_amount DECIMAL(10,2) DEFAULT 0.00,
  net_amount DECIMAL(10,2) NOT NULL,
  generated_at TIMESTAMPTZ DEFAULT clock_timestamp()
);`
  },
  {
    name: 'payments',
    category: 'Billing & Order Entry',
    description: 'Payment collection audit log (Cash, UPI, Card, NetBanking)',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Payment ID' },
      { name: 'booking_id', type: 'UUID', constraints: 'REFERENCES bookings(id)', description: 'Booking' },
      { name: 'amount', type: 'DECIMAL(10,2)', constraints: 'NOT NULL', description: 'Amount received' },
      { name: 'method', type: 'VARCHAR(20)', constraints: 'NOT NULL', description: 'Cash / UPI / Card' },
      { name: 'txn_reference', type: 'VARCHAR(100)', constraints: '', description: 'UPI Ref ID or Card Auth Code' }
    ],
    sqlDDL: `CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES bookings(id) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  method VARCHAR(20) NOT NULL CHECK (method IN ('Cash', 'UPI', 'Debit Card', 'Credit Card', 'Bank Transfer')),
  txn_reference VARCHAR(100),
  collected_by UUID REFERENCES users(id),
  collected_at TIMESTAMPTZ DEFAULT clock_timestamp()
);`
  },
  {
    name: 'samples',
    category: 'Sample Collection & Tracking',
    description: 'Specimen containers barcoded with Code128 / QR codes',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Sample ID' },
      { name: 'barcode', type: 'VARCHAR(50)', constraints: 'UNIQUE NOT NULL', description: 'Barcode value' },
      { name: 'booking_id', type: 'UUID', constraints: 'REFERENCES bookings(id)', description: 'Booking' },
      { name: 'sample_type', type: 'VARCHAR(50)', constraints: 'NOT NULL', description: 'EDTA Blood, Serum, Urine' },
      { name: 'status', type: 'VARCHAR(30)', constraints: 'DEFAULT \'COLLECTION_PENDING\'', description: 'Sample progression' },
      { name: 'collected_at', type: 'TIMESTAMPTZ', constraints: '', description: 'Phlebotomy timestamp' },
      { name: 'rejection_reason', type: 'TEXT', constraints: '', description: 'Hemolyzed, Clotted, Insufficient' }
    ],
    sqlDDL: `CREATE TABLE samples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  barcode VARCHAR(50) UNIQUE NOT NULL,
  booking_id UUID REFERENCES bookings(id) NOT NULL,
  patient_id UUID REFERENCES patients(id) NOT NULL,
  sample_type VARCHAR(50) NOT NULL,
  container_type VARCHAR(50) NOT NULL,
  status VARCHAR(30) DEFAULT 'COLLECTION_PENDING',
  collected_by UUID REFERENCES users(id),
  collected_at TIMESTAMPTZ,
  rejection_reason TEXT,
  created_at TIMESTAMPTZ DEFAULT clock_timestamp()
);
CREATE INDEX idx_samples_barcode ON samples(barcode);`
  },
  {
    name: 'sample_tracking',
    category: 'Sample Collection & Tracking',
    description: 'Audit log of every physical sample handoff and location scan',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Log ID' },
      { name: 'sample_id', type: 'UUID', constraints: 'REFERENCES samples(id) ON DELETE CASCADE', description: 'Sample' },
      { name: 'status', type: 'VARCHAR(50)', constraints: 'NOT NULL', description: 'New Status' },
      { name: 'scanned_by', type: 'UUID', constraints: 'REFERENCES users(id)', description: 'Technician/Phlebotomist' }
    ],
    sqlDDL: `CREATE TABLE sample_tracking (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sample_id UUID REFERENCES samples(id) ON DELETE CASCADE,
  status VARCHAR(50) NOT NULL,
  scanned_by UUID REFERENCES users(id),
  scanned_at TIMESTAMPTZ DEFAULT clock_timestamp(),
  remarks TEXT
);`
  },
  {
    name: 'test_assignments',
    category: 'Laboratory Processing',
    description: 'Workstation assignments mapping tests to instruments and technicians',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Assignment ID' },
      { name: 'booking_id', type: 'UUID', constraints: 'REFERENCES bookings(id)', description: 'Booking' },
      { name: 'technician_id', type: 'UUID', constraints: 'REFERENCES users(id)', description: 'Technician' },
      { name: 'equipment_id', type: 'UUID', constraints: 'REFERENCES equipment(id)', description: 'Analyzer used' }
    ],
    sqlDDL: `CREATE TABLE test_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES bookings(id) NOT NULL,
  test_id UUID REFERENCES tests(id) NOT NULL,
  technician_id UUID REFERENCES users(id),
  equipment_id UUID REFERENCES equipment(id),
  assigned_at TIMESTAMPTZ DEFAULT clock_timestamp()
);`
  },
  {
    name: 'test_results',
    category: 'Result Entry & Verification',
    description: 'Quantitative and qualitative observed laboratory values with flags',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Result ID' },
      { name: 'booking_id', type: 'UUID', constraints: 'REFERENCES bookings(id)', description: 'Booking' },
      { name: 'parameter_id', type: 'UUID', constraints: 'REFERENCES test_parameters(id)', description: 'Parameter' },
      { name: 'observed_value', type: 'TEXT', constraints: 'NOT NULL', description: 'Value measured' },
      { name: 'flag', type: 'VARCHAR(20)', constraints: 'NOT NULL', description: 'NORMAL, LOW, HIGH, CRITICAL_LOW, CRITICAL_HIGH' },
      { name: 'entered_by', type: 'UUID', constraints: 'REFERENCES users(id)', description: 'Technician' }
    ],
    sqlDDL: `CREATE TABLE test_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES bookings(id) NOT NULL,
  parameter_id UUID REFERENCES test_parameters(id) NOT NULL,
  observed_value TEXT NOT NULL,
  flag VARCHAR(20) NOT NULL CHECK (flag IN ('NORMAL', 'LOW', 'HIGH', 'CRITICAL_LOW', 'CRITICAL_HIGH')),
  technician_id UUID REFERENCES users(id) NOT NULL,
  entered_at TIMESTAMPTZ DEFAULT clock_timestamp(),
  remarks TEXT
);`
  },
  {
    name: 'result_verifications',
    category: 'Result Entry & Verification',
    description: 'Doctor / Pathologist digital verification and clinical interpretations',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Verification ID' },
      { name: 'booking_id', type: 'UUID', constraints: 'REFERENCES bookings(id)', description: 'Booking' },
      { name: 'pathologist_id', type: 'UUID', constraints: 'REFERENCES users(id)', description: 'Verifying Pathologist' },
      { name: 'clinical_remarks', type: 'TEXT', constraints: '', description: 'Diagnostic notes' },
      { name: 'status', type: 'VARCHAR(20)', constraints: 'NOT NULL', description: 'VERIFIED, REJECTED, CORRECTION_REQUESTED' }
    ],
    sqlDDL: `CREATE TABLE result_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES bookings(id) NOT NULL,
  pathologist_id UUID REFERENCES users(id) NOT NULL,
  clinical_remarks TEXT,
  interpretation TEXT,
  status VARCHAR(20) NOT NULL CHECK (status IN ('VERIFIED', 'REJECTED', 'CORRECTION_REQUESTED')),
  verified_at TIMESTAMPTZ DEFAULT clock_timestamp()
);`
  },
  {
    name: 'reports',
    category: 'Report Management',
    description: 'Diagnostic report records with QR verification codes and publication status',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Report ID' },
      { name: 'report_number', type: 'VARCHAR(50)', constraints: 'UNIQUE NOT NULL', description: 'e.g. RPT-2026-9041' },
      { name: 'booking_id', type: 'UUID', constraints: 'REFERENCES bookings(id)', description: 'Booking' },
      { name: 'status', type: 'VARCHAR(30)', constraints: 'DEFAULT \'PENDING_ENTRY\'', description: 'Report status' },
      { name: 'qr_verification_code', type: 'VARCHAR(100)', constraints: 'NOT NULL', description: 'Online verification hash' },
      { name: 'download_count', type: 'INTEGER', constraints: 'DEFAULT 0', description: 'Patient access counter' }
    ],
    sqlDDL: `CREATE TABLE reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_number VARCHAR(50) UNIQUE NOT NULL,
  booking_id UUID REFERENCES bookings(id) NOT NULL,
  patient_id UUID REFERENCES patients(id) NOT NULL,
  status VARCHAR(30) DEFAULT 'PENDING_ENTRY' CHECK (status IN ('PENDING_ENTRY', 'UNDER_PROCESSING', 'AWAITING_VERIFICATION', 'VERIFIED', 'PUBLISHED', 'REJECTED')),
  qr_verification_code VARCHAR(100) NOT NULL,
  published_at TIMESTAMPTZ,
  download_count INTEGER DEFAULT 0,
  version INTEGER DEFAULT 1
);
CREATE INDEX idx_reports_booking ON reports(booking_id);`
  },
  {
    name: 'report_files',
    category: 'Report Management',
    description: 'Encrypted storage references for compiled PDF diagnostic reports',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'File ID' },
      { name: 'report_id', type: 'UUID', constraints: 'REFERENCES reports(id) ON DELETE CASCADE', description: 'Report' },
      { name: 'storage_path', type: 'TEXT', constraints: 'NOT NULL', description: 'Private bucket storage key' },
      { name: 'file_size_bytes', type: 'BIGINT', constraints: 'NOT NULL', description: 'File size' }
    ],
    sqlDDL: `CREATE TABLE report_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID REFERENCES reports(id) ON DELETE CASCADE,
  storage_path TEXT NOT NULL,
  file_size_bytes BIGINT NOT NULL,
  checksum_sha256 VARCHAR(64) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT clock_timestamp()
);`
  },
  {
    name: 'report_versions',
    category: 'Report Management',
    description: 'Version history when reports are amended or reissued',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Version ID' },
      { name: 'report_id', type: 'UUID', constraints: 'REFERENCES reports(id)', description: 'Report' },
      { name: 'version_number', type: 'INTEGER', constraints: 'NOT NULL', description: 'v1, v2, v3' },
      { name: 'amendment_reason', type: 'TEXT', constraints: 'NOT NULL', description: 'Clinical justification' }
    ],
    sqlDDL: `CREATE TABLE report_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID REFERENCES reports(id) NOT NULL,
  version_number INTEGER NOT NULL,
  amendment_reason TEXT NOT NULL,
  amended_by UUID REFERENCES users(id) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT clock_timestamp()
);`
  },
  {
    name: 'report_access_logs',
    category: 'Security & Audit',
    description: 'Access log tracking who downloaded or viewed patient reports',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Access ID' },
      { name: 'report_id', type: 'UUID', constraints: 'REFERENCES reports(id)', description: 'Report' },
      { name: 'accessor_type', type: 'VARCHAR(20)', constraints: 'NOT NULL', description: 'PATIENT, STAFF, DOCTOR' },
      { name: 'ip_address', type: 'VARCHAR(45)', constraints: 'NOT NULL', description: 'Client IP' }
    ],
    sqlDDL: `CREATE TABLE report_access_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID REFERENCES reports(id) NOT NULL,
  accessor_type VARCHAR(20) NOT NULL CHECK (accessor_type IN ('PATIENT', 'STAFF', 'DOCTOR')),
  ip_address VARCHAR(45) NOT NULL,
  user_agent TEXT,
  accessed_at TIMESTAMPTZ DEFAULT clock_timestamp()
);`
  },
  {
    name: 'otp_verifications',
    category: 'Patient Portal Security',
    description: 'Cryptographically hashed SMS OTP tokens with rate limiting & expiry',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'OTP ID' },
      { name: 'mobile', type: 'VARCHAR(15)', constraints: 'NOT NULL', description: 'Target 10-digit mobile' },
      { name: 'otp_hash', type: 'TEXT', constraints: 'NOT NULL', description: 'Hashed OTP token' },
      { name: 'reference_number', type: 'VARCHAR(30)', constraints: '', description: 'Specific test ref checked' },
      { name: 'is_verified', type: 'BOOLEAN', constraints: 'DEFAULT false', description: 'Redemption flag' },
      { name: 'attempts', type: 'INTEGER', constraints: 'DEFAULT 0', description: 'Failed attempts counter' },
      { name: 'expires_at', type: 'TIMESTAMPTZ', constraints: 'NOT NULL', description: 'Expiration cutoff' }
    ],
    sqlDDL: `CREATE TABLE otp_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mobile VARCHAR(15) NOT NULL,
  otp_hash TEXT NOT NULL,
  reference_number VARCHAR(30),
  is_verified BOOLEAN DEFAULT false,
  attempts INTEGER DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT clock_timestamp()
);
CREATE INDEX idx_otp_mobile ON otp_verifications(mobile);`
  },
  {
    name: 'staff',
    category: 'Staff & Personnel',
    description: 'Technicians, pathologists, phlebotomists, and admin employment records',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Staff ID' },
      { name: 'employee_id', type: 'VARCHAR(30)', constraints: 'UNIQUE NOT NULL', description: 'e.g. EMP-101' },
      { name: 'name', type: 'VARCHAR(150)', constraints: 'NOT NULL', description: 'Full name' },
      { name: 'designation', type: 'VARCHAR(100)', constraints: 'NOT NULL', description: 'Job Title' },
      { name: 'qualification', type: 'VARCHAR(100)', constraints: 'NOT NULL', description: 'Degree/Certification' },
      { name: 'shift', type: 'VARCHAR(50)', constraints: 'NOT NULL', description: 'Morning / Evening / Night' }
    ],
    sqlDDL: `CREATE TABLE staff (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id VARCHAR(30) UNIQUE NOT NULL,
  user_id UUID REFERENCES users(id),
  name VARCHAR(150) NOT NULL,
  designation VARCHAR(100) NOT NULL,
  department VARCHAR(100) NOT NULL,
  qualification VARCHAR(100) NOT NULL,
  mobile VARCHAR(15) NOT NULL,
  email VARCHAR(255),
  shift VARCHAR(50) NOT NULL,
  is_active BOOLEAN DEFAULT true,
  joining_date DATE NOT NULL
);`
  },
  {
    name: 'attendance',
    category: 'Staff & Personnel',
    description: 'Biometric and manual shift attendance logging',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Attendance ID' },
      { name: 'staff_id', type: 'UUID', constraints: 'REFERENCES staff(id)', description: 'Employee' },
      { name: 'date', type: 'DATE', constraints: 'NOT NULL', description: 'Work Date' },
      { name: 'clock_in', type: 'TIMESTAMPTZ', constraints: '', description: 'Shift start' },
      { name: 'clock_out', type: 'TIMESTAMPTZ', constraints: '', description: 'Shift end' }
    ],
    sqlDDL: `CREATE TABLE attendance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_id UUID REFERENCES staff(id) NOT NULL,
  date DATE NOT NULL,
  clock_in TIMESTAMPTZ,
  clock_out TIMESTAMPTZ,
  status VARCHAR(20) DEFAULT 'PRESENT'
);`
  },
  {
    name: 'inventory_items',
    category: 'Inventory & Consumables',
    description: 'Laboratory reagents, vacutainers, test kits, slides, and glassware',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Item ID' },
      { name: 'name', type: 'VARCHAR(150)', constraints: 'NOT NULL', description: 'Product Name' },
      { name: 'category', type: 'VARCHAR(50)', constraints: 'NOT NULL', description: 'Reagents, Tubes, Kits' },
      { name: 'batch_number', type: 'VARCHAR(50)', constraints: 'NOT NULL', description: 'Lot / Batch No' },
      { name: 'current_stock', type: 'INTEGER', constraints: 'NOT NULL', description: 'Quantity remaining' },
      { name: 'min_stock_alert', type: 'INTEGER', constraints: 'NOT NULL', description: 'Reorder trigger' },
      { name: 'expiry_date', type: 'DATE', constraints: 'NOT NULL', description: 'Expiration date' }
    ],
    sqlDDL: `CREATE TABLE inventory_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(150) NOT NULL,
  category VARCHAR(50) NOT NULL,
  batch_number VARCHAR(50) NOT NULL,
  current_stock INTEGER NOT NULL,
  min_stock_alert INTEGER NOT NULL,
  unit VARCHAR(30) NOT NULL,
  unit_cost DECIMAL(10,2) NOT NULL,
  expiry_date DATE NOT NULL,
  supplier_id UUID REFERENCES suppliers(id),
  created_at TIMESTAMPTZ DEFAULT clock_timestamp()
);`
  },
  {
    name: 'inventory_transactions',
    category: 'Inventory & Consumables',
    description: 'Stock-in purchases and stock-out laboratory consumption audits',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Transaction ID' },
      { name: 'item_id', type: 'UUID', constraints: 'REFERENCES inventory_items(id)', description: 'Item' },
      { name: 'type', type: 'VARCHAR(10)', constraints: 'NOT NULL', description: 'IN or OUT' },
      { name: 'quantity', type: 'INTEGER', constraints: 'NOT NULL', description: 'Quantity' },
      { name: 'reason', type: 'VARCHAR(100)', constraints: '', description: 'Test runs, Expiry, Replenishment' }
    ],
    sqlDDL: `CREATE TABLE inventory_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id UUID REFERENCES inventory_items(id) NOT NULL,
  type VARCHAR(10) NOT NULL CHECK (type IN ('IN', 'OUT')),
  quantity INTEGER NOT NULL,
  reason VARCHAR(100),
  transacted_by UUID REFERENCES users(id),
  transacted_at TIMESTAMPTZ DEFAULT clock_timestamp()
);`
  },
  {
    name: 'suppliers',
    category: 'Inventory & Consumables',
    description: 'Medical device and reagent chemical vendors',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Supplier ID' },
      { name: 'name', type: 'VARCHAR(150)', constraints: 'NOT NULL', description: 'Company name' },
      { name: 'contact_person', type: 'VARCHAR(100)', constraints: '', description: 'Representative' },
      { name: 'phone', type: 'VARCHAR(15)', constraints: 'NOT NULL', description: 'Contact' }
    ],
    sqlDDL: `CREATE TABLE suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(150) NOT NULL,
  contact_person VARCHAR(100),
  phone VARCHAR(15) NOT NULL,
  email VARCHAR(255),
  gstin VARCHAR(20),
  address TEXT
);`
  },
  {
    name: 'equipment',
    category: 'Instruments & Quality Control',
    description: 'Automated analyzers, centrifuges, microscopes, and spectrophotometers',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Equipment ID' },
      { name: 'name', type: 'VARCHAR(150)', constraints: 'NOT NULL', description: 'Machine name' },
      { name: 'model', type: 'VARCHAR(100)', constraints: 'NOT NULL', description: 'Model number' },
      { name: 'serial_number', type: 'VARCHAR(100)', constraints: 'UNIQUE NOT NULL', description: 'Serial No' },
      { name: 'last_calibration_date', type: 'DATE', constraints: 'NOT NULL', description: 'Last QA Calibration' },
      { name: 'next_calibration_date', type: 'DATE', constraints: 'NOT NULL', description: 'Upcoming Due Date' },
      { name: 'status', type: 'VARCHAR(30)', constraints: 'DEFAULT \'Operational\'', description: 'Operational, Due, Breakdown' }
    ],
    sqlDDL: `CREATE TABLE equipment (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(150) NOT NULL,
  model VARCHAR(100) NOT NULL,
  serial_number VARCHAR(100) UNIQUE NOT NULL,
  manufacturer VARCHAR(100) NOT NULL,
  department VARCHAR(100) NOT NULL,
  purchase_date DATE NOT NULL,
  last_calibration_date DATE NOT NULL,
  next_calibration_date DATE NOT NULL,
  maintenance_schedule VARCHAR(50) DEFAULT 'Quarterly',
  status VARCHAR(30) DEFAULT 'Operational' CHECK (status IN ('Operational', 'Calibration Due', 'Under Maintenance', 'Breakdown'))
);`
  },
  {
    name: 'equipment_maintenance',
    category: 'Instruments & Quality Control',
    description: 'NABL-compliant calibration certificates and breakdown service logs',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Log ID' },
      { name: 'equipment_id', type: 'UUID', constraints: 'REFERENCES equipment(id)', description: 'Instrument' },
      { name: 'service_date', type: 'DATE', constraints: 'NOT NULL', description: 'Service Date' },
      { name: 'service_engineer', type: 'VARCHAR(150)', constraints: 'NOT NULL', description: 'Engineer name' },
      { name: 'calibration_status', type: 'VARCHAR(20)', constraints: 'NOT NULL', description: 'PASSED or FAILED' }
    ],
    sqlDDL: `CREATE TABLE equipment_maintenance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  equipment_id UUID REFERENCES equipment(id) NOT NULL,
  service_date DATE NOT NULL,
  service_type VARCHAR(50) NOT NULL,
  service_engineer VARCHAR(150) NOT NULL,
  calibration_status VARCHAR(20) NOT NULL,
  findings TEXT,
  certificate_url TEXT
);`
  },
  {
    name: 'expenses',
    category: 'Accounts & Finance',
    description: 'Daily operational expenses (reagent purchase, rent, utilities, maintenance)',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Expense ID' },
      { name: 'category', type: 'VARCHAR(50)', constraints: 'NOT NULL', description: 'Reagents, Salary, Rent, Utilities' },
      { name: 'amount', type: 'DECIMAL(10,2)', constraints: 'NOT NULL', description: 'Amount in INR' },
      { name: 'payment_method', type: 'VARCHAR(20)', constraints: 'NOT NULL', description: 'UPI, Cash, Bank Transfer' },
      { name: 'recorded_by', type: 'UUID', constraints: 'REFERENCES users(id)', description: 'Accountant' }
    ],
    sqlDDL: `CREATE TABLE expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  date DATE NOT NULL,
  category VARCHAR(50) NOT NULL,
  title VARCHAR(200) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  payment_method VARCHAR(20) NOT NULL,
  vendor_name VARCHAR(150),
  bill_number VARCHAR(50),
  recorded_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ DEFAULT clock_timestamp()
);`
  },
  {
    name: 'notifications',
    category: 'Alerts & Communications',
    description: 'System alerts for critical panic values, ready reports, low inventory, dues',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Alert ID' },
      { name: 'title', type: 'VARCHAR(200)', constraints: 'NOT NULL', description: 'Subject' },
      { name: 'message', type: 'TEXT', constraints: 'NOT NULL', description: 'Body' },
      { name: 'type', type: 'VARCHAR(20)', constraints: 'NOT NULL', description: 'CRITICAL, REPORT, SAMPLE, PAYMENT, INFO' },
      { name: 'is_read', type: 'BOOLEAN', constraints: 'DEFAULT false', description: 'Read status' }
    ],
    sqlDDL: `CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(20) NOT NULL CHECK (type IN ('CRITICAL', 'REPORT', 'SAMPLE', 'PAYMENT', 'INFO')),
  recipient_role VARCHAR(50),
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT clock_timestamp()
);`
  },
  {
    name: 'audit_logs',
    category: 'Security & Audit',
    description: 'Immutable forensic audit trail of all clinical and administrative actions',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Log ID' },
      { name: 'user_id', type: 'UUID', constraints: 'REFERENCES users(id)', description: 'Acting user' },
      { name: 'action', type: 'VARCHAR(100)', constraints: 'NOT NULL', description: 'Action slug' },
      { name: 'entity_name', type: 'VARCHAR(50)', constraints: 'NOT NULL', description: 'Target table' },
      { name: 'entity_id', type: 'UUID', constraints: '', description: 'Target record' },
      { name: 'ip_address', type: 'VARCHAR(45)', constraints: '', description: 'Client IP' },
      { name: 'details_json', type: 'JSONB', constraints: '', description: 'Diff state' }
    ],
    sqlDDL: `CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id),
  action VARCHAR(100) NOT NULL,
  entity_name VARCHAR(50) NOT NULL,
  entity_id UUID,
  ip_address VARCHAR(45),
  details_json JSONB,
  created_at TIMESTAMPTZ DEFAULT clock_timestamp()
);`
  },
  {
    name: 'laboratory_settings',
    category: 'System Configuration',
    description: 'Central laboratory branding, NABL accreditation details, GSTIN, report templates',
    columns: [
      { name: 'id', type: 'UUID', constraints: 'PRIMARY KEY DEFAULT gen_random_uuid()', description: 'Settings ID' },
      { name: 'lab_name', type: 'VARCHAR(200)', constraints: 'NOT NULL', description: 'Lab Trade Name' },
      { name: 'address', type: 'TEXT', constraints: 'NOT NULL', description: 'Physical address' },
      { name: 'phone', type: 'VARCHAR(20)', constraints: 'NOT NULL', description: 'Contact phone' },
      { name: 'email', type: 'VARCHAR(255)', constraints: 'NOT NULL', description: 'Official email' },
      { name: 'gstin', type: 'VARCHAR(20)', constraints: '', description: 'GSTIN' },
      { name: 'nabl_accreditation_number', type: 'VARCHAR(50)', constraints: '', description: 'NABL cert number' }
    ],
    sqlDDL: `CREATE TABLE laboratory_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lab_name VARCHAR(200) NOT NULL,
  tagline VARCHAR(255),
  address TEXT NOT NULL,
  city_state VARCHAR(100) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  emergency_phone VARCHAR(20),
  email VARCHAR(255) NOT NULL,
  website VARCHAR(255),
  gstin VARCHAR(20),
  nabl_accreditation_number VARCHAR(50),
  report_header_notice TEXT,
  report_footer_disclaimer TEXT,
  otp_expiry_minutes INTEGER DEFAULT 10,
  sms_gateway_enabled BOOLEAN DEFAULT true,
  auto_publish_enabled BOOLEAN DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT clock_timestamp()
);`
  }
];
