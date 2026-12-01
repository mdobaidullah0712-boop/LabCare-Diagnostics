# Laboratory & Diagnostic Management System (LDMS)
**Enterprise-Grade Laboratory Information Management System (LIMS) & Online Patient Report Portal**

---

## 🏥 Platform Overview
The **Laboratory & Diagnostic Management System (LDMS)** is a modern, enterprise-ready, dual-application healthcare SaaS platform engineered for diagnostic centers, clinical pathology laboratories, imaging centers, and multi-specialty diagnostic chains in India.

The platform unites **two distinct web applications** under one centralized database, state management, and report generation architecture:

1. **Admin / Laboratory Management Portal (`admin.yourdomain.com`)**:
   Full-featured operations suite for laboratory directors, consultant pathologists, medical laboratory technologists, phlebotomists, front-desk receptionists, and accounts personnel.
2. **Patient Report Download Portal (`reports.yourdomain.com`)**:
   Simple, high-security, mobile-first public website where patients can verify their identity using **Reference Numbers or Registered Mobile Numbers + OTP** to track, view, and download NABL-compliant diagnostic test reports with digital signatures and QR verification.

---

## 🌟 Key Functional Modules

### 1. Patient Report Download Portal (Application 2)
- **Zero Administrative Exposure**: Strict medical privacy separation in compliance with the Digital Personal Data Protection (DPDP) Act and HIPAA standards.
- **Dual Lookup Options**:
  - **Option 1: Search by Reference Number** (e.g., `GC-2026-8812`) → Prompts OTP to registered mobile number.
  - **Option 2: Search by Registered 10-Digit Mobile Number** (e.g., `9820098200`) → Sends secure OTP.
- **OTP Verification Engine**: Real-time 6-digit code authentication with timer, resend rate-limiting, and simulated instant testing mode (`123456`).
- **Live Status Tracking**:
  - `Under Processing`: Sample in analyzer.
  - `Awaiting Verification`: Parameter entry complete, awaiting pathologist sign-off.
  - `Published & Ready`: Finalized with digital signature stamp and authentic QR verification code.
- **Interactive PDF Diagnostic Report Engine**:
  - Full-fidelity A4 layout ready for browser printing or saving as PDF.
  - NABL ISO 15189 accreditation headers, specimen collection and reception timestamps.
  - High/Low/Critical abnormal parameter flags.
  - Digital signature seal for Consultant Pathologist (*Dr. Ananya Mukherjee, MD*) and Medical Lab Technologist.
  - Dynamic QR Code for instant third-party validation.
- **Test Catalog & Pricing**: Interactive directory with sample requirements, turnaround time (TAT), and fasting instructions.
- **Book Home Sample Collection**: Phlebotomist home visit booking request form.

---

### 2. Laboratory Management Admin Portal (Application 1)
- **Real-Time Operational Dashboard**:
  - 14 live statistical counters (Today's patients, tests booked, pending samples, samples in processing, reports awaiting verification, published reports, total revenue, dues).
  - 8 Interactive Recharts visual charts:
    1. Daily Patient Registration Trend (Area Chart)
    2. Monthly Revenue vs Operating Expense (Bar Chart)
    3. Test Category Distribution by Discipline (Donut Chart)
    4. Physical Sample Processing Pipeline (Horizontal Bar Chart)
    5. Diagnostic Report Turnaround Status (Bar Chart)
    6. Top Diagnostic Tests Ordered (Horizontal Bar Chart)
    7. Payment Tender Breakdown (Pie Chart: UPI, Cash, Cards)
    8. Year-over-Year Enterprise Growth (Line Chart)
  - Date Filters: *Today, Yesterday, Last 7 Days, This Month, All Time*.
- **Patient Demographics & Master Directory**:
  - Full CRUD with automated Patient Reference Numbers (`GC-2026-XXXX`).
  - Configurable duplicate detection on 10-digit mobile number.
  - Comprehensive clinical history, visit history, and outstanding balance logs.
- **Appointment & Phlebotomy Scheduling**:
  - Walk-in appointments and scheduled home phlebotomist dispatches.
  - Status management: *Booked, Walk-in, Completed, Cancelled*.
- **Diagnostic Test & Investigation Catalog**:
  - Pre-loaded with tests across Hematology, Biochemistry, Clinical Pathology, Hormones, Urine, and Serology.
  - Configurable age- and gender-specific reference ranges, critical low/high panic cutoffs, specimen and container types, fasting instructions, and turnaround times.
- **Health Packages Master**:
  - Bundled profiles (Executive Full Body, Diabetic Care, Acute Fever Screen, Senior Citizen Vital Organ Screen) with automated discount and pricing calculations.
- **Point-of-Sale (POS) Billing & Invoicing Desk**:
  - Multi-step cashier workflow: Select patient, add tests/packages, apply discount %/₹, collect advance payment, track balance dues.
  - Compliant GST tax invoice generation.
  - Dual print formats: **A4 Formal Tax Invoice** and **Thermal 80mm Cash Slip** with Code128 barcodes.
- **Sample Collection & Barcode Accessioning**:
  - Automated Barcode Generation (Code128 format).
  - Accessioning tracking: *Collection Pending, Collected, Received in Lab, Accepted, In Analyzer, Rejected, Recollection Required*.
  - Standardized rejection auditing with clinical causes (Hemolyzed, Clotted, Insufficient volume, Lipemic).
  - Printable vacutainer tube sticker labels (50mm x 25mm).
- **Laboratory Processing Workflow Pipeline**:
  - 8-stage visual Kanban pipeline: *Registration → Billing → Phlebotomy → Processing → Result Entry → Doctor Review → Published → Patient Portal*.
- **Technician Result Entry Workstation**:
  - Worklist of pending analyzer runs.
  - Automated parameter flagging against age & gender biological intervals (*Low, Normal, High, Critical Low, Critical High*).
  - Real-time panic value alerts.
  - Save as draft or submit for pathologist review.
- **Consultant Pathologist Verification Station**:
  - Dedicated doctor authorization queue.
  - Review abnormal flags, add clinical remarks and diagnostic interpretations.
  - One-click *Authorize & Digitally Sign* with instant publication to Patient Portal.
- **Reports Management & Archive**:
  - Version history and download tracking counter.
  - Full-fidelity PDF generation and multi-page print layout.
- **Doctor & Referral Network**:
  - Referring physician database, incentive calculation, and referral revenue analytics.
- **Staff & HR Directory**:
  - Roster of pathologists, technologists, phlebotomists, and accountants with shifts and qualifications.
- **Inventory & Consumables Warehouse**:
  - Reagent packs, vacutainer tubes, rapid test cards.
  - Batch number and expiration tracking.
  - Automated low-stock and expiry warnings with stock in/out logging.
- **Biomedical Equipment & QC**:
  - Automated analyzers (Sysmex XN-550, Roche Cobas c311, Bio-Rad D-10 HPLC, Olympus Microscopes).
  - Preventive maintenance schedules and calibration validation logs.
- **Accounts & Financial Ledger**:
  - Daily cash/UPI/card reconciliation.
  - Operating disbursements and petty cash register.
  - Automated Profit & Loss (P&L) statement.
- **Analytics & MIS Reports**:
  - One-click CSV and Excel export for daily collections, doctor referrals, test frequencies, and patient registers.
- **Notification & Critical Alert Center**:
  - Real-time alerts for critical panic values, low inventory, and authorized reports.
- **Database Schema Explorer (40 Tables)**:
  - Interactive visual documentation of all 40 normalized PostgreSQL tables with foreign key constraints, indexes, and full SQL DDL migration scripts.
- **System & Branding Configuration**:
  - Laboratory branding, NABL accreditation number, GSTIN, report template disclaimers, OTP expiry, and security settings.

---

## 🗄️ Database Architecture (All 40 Normalized Tables)

| # | Table Name | Category | Primary Key | Description |
|---|---|---|---|---|
| 1 | `users` | Auth & Security | UUID | System users, staff, technologists, pathologists |
| 2 | `roles` | Auth & Security | UUID | RBAC roles (Super Admin, Pathologist, etc.) |
| 3 | `permissions` | Auth & Security | UUID | Granular action privileges |
| 4 | `role_permissions` | Auth & Security | Composite | Junction table mapping roles to permissions |
| 5 | `patients` | Patient Master | UUID | Master demographics & reference numbers |
| 6 | `patient_contacts` | Patient Master | UUID | Guardian & emergency contact numbers |
| 7 | `doctors` | Clinical Network | UUID | Referring physicians, hospitals, and commissions |
| 8 | `appointments` | Scheduling | UUID | In-lab bookings and home collection visits |
| 9 | `departments` | Diagnostic Master | UUID | Laboratory sections (Hematology, Biochemistry, etc.) |
| 10 | `test_categories` | Diagnostic Master | UUID | Categorical classification of investigations |
| 11 | `tests` | Diagnostic Master | UUID | Diagnostic tests catalog, specimens, and pricing |
| 12 | `test_parameters` | Diagnostic Master | UUID | Individual clinical parameters per test |
| 13 | `reference_ranges` | Diagnostic Master | UUID | Biological reference intervals (Age/Gender specific) |
| 14 | `test_packages` | Diagnostic Packages | UUID | Bundled health checkup packages |
| 15 | `package_tests` | Diagnostic Packages | Composite | Junction mapping packages to tests |
| 16 | `bookings` | Billing & POS | UUID | Encounters, net billed, and payment statuses |
| 17 | `booking_tests` | Billing & POS | UUID | Line items billed per booking |
| 18 | `invoices` | Billing & POS | UUID | Compliant GST invoices |
| 19 | `payments` | Billing & POS | UUID | Payment tenders (Cash, UPI, Card, NetBanking) |
| 20 | `samples` | Accessioning | UUID | Physical specimen containers & barcodes |
| 21 | `sample_tracking` | Accessioning | UUID | Audit trail of physical specimen scans |
| 22 | `test_assignments` | Processing | UUID | Machine & technician bench assignments |
| 23 | `test_results` | Results | UUID | Quantitative & qualitative measured values |
| 24 | `result_verifications` | Results | UUID | Pathologist verification and clinical remarks |
| 25 | `reports` | Reports | UUID | Compiled diagnostic reports & verification tokens |
| 26 | `report_files` | Reports | UUID | Private cloud storage file references (PDF) |
| 27 | `report_versions` | Reports | UUID | Version audit logs for amended/reissued reports |
| 28 | `report_access_logs` | Security & Audit | UUID | Patient & staff access history |
| 29 | `otp_verifications` | Security | UUID | Hashed SMS OTP tokens with expiry & rate-limiting |
| 30 | `staff` | Human Resources | UUID | Employee employment records & designations |
| 31 | `attendance` | Human Resources | UUID | Staff shift logs |
| 32 | `inventory_items` | Inventory | UUID | Reagents, vacutainers, kits, lots & expiry |
| 33 | `inventory_transactions` | Inventory | UUID | Stock-in purchases and lab test consumption |
| 34 | `suppliers` | Inventory | UUID | Medical device & reagent vendors |
| 35 | `equipment` | Biomedical QC | UUID | Automated analyzers and instrument master |
| 36 | `equipment_maintenance` | Biomedical QC | UUID | Calibration certificates and service logs |
| 37 | `expenses` | Financials | UUID | Operational disbursements & petty cash |
| 38 | `notifications` | Alerts | UUID | System alerts for critical panic values & reports |
| 39 | `audit_logs` | Security & Audit | UUID | Immutable forensic audit log |
| 40 | `laboratory_settings` | System Config | UUID | Branding, NABL certification, GSTIN & templates |

*The complete SQL DDL script for all 40 tables can be inspected and copied in one click inside the Admin Portal under the **Database Schema (40)** tab.*

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- npm or pnpm

### Installation & Development
```bash
# 1. Install dependencies
npm install

# 2. Run local development server
npm run dev

# 3. Build production bundle
npm run build

# 4. Preview production build
npm run preview
```

---

## 🧪 Demo Walkthrough

Try the complete clinical workflow from end-to-end:
1. **Patient Registration**: Open Admin Portal → `Patients` → Register new patient (e.g. `GC-2026-8825`).
2. **Test Booking & POS Billing**: Go to `Test Booking & POS` → Select patient → Add *Complete Blood Count* + *Lipid Profile* → Collect UPI payment → Generate Invoice & Thermal Receipt.
3. **Specimen Collection**: Go to `Sample Collection` → Scan barcode `SMP-XXXX` → Mark sample as `Accepted` → Click `Run Test`.
4. **Result Entry**: Go to `Result Entry (Tech)` → Enter observed values (e.g. Hb `14.2`, Cholesterol `230` [auto-flags as High]) → Click `Submit for Pathologist Verification`.
5. **Pathologist Review & Digital Signature**: Switch to `Report Verification` → Review findings → Add clinical interpretation → Click `Authorize & Publish to Patient Portal`.
6. **Patient Report Download**: Click `Patient Report Portal` on the top bar → Enter the Patient Reference Number (`GC-2026-8825`) or Mobile Number → Enter OTP `123456` → Instantly view, print, or download the official PDF diagnostic report with QR code!
