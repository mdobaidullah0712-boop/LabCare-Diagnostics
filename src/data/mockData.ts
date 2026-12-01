import {
  Patient,
  Doctor,
  DiagnosticTest,
  TestPackage,
  Appointment,
  TestBooking,
  DiagnosticSample,
  DiagnosticReport,
  InventoryItem,
  Equipment,
  ExpenseRecord,
  StaffMember,
  NotificationItem,
  LabSettings,
  SmsGatewaySettings,
  DispatchedSms,
  BulkSalaryDisbursementVoucher
} from '../types';

export const INITIAL_LAB_SETTINGS: LabSettings = {
  labName: 'LabCare Diagnostics & Research Centre',
  tagline: 'Precision Diagnostics & Clinical Pathology Services',
  address: 'Plot 42, Healthcare City, Opposite Civil Hospital, Ring Road',
  cityState: 'Mumbai, Maharashtra - 400012',
  phone: '+91 22 2845 9900',
  emergencyPhone: '+91 98200 12345',
  email: 'info@labcarediagnostics.com',
  website: 'https://labcare.diagnostics.in',
  gstin: '27AABCL8842K1Z9',
  nablAccreditationNumber: 'NABL-MC-5421',
  reportHeaderNotice: 'An ISO 15189:2022 & NABL Accredited Medical Testing Laboratory',
  reportFooterDisclaimer: 'This electronic laboratory report is verified by an authorized pathologist and complies with the Digital Signature Act. Partial reproduction of this document is prohibited.',
  currencySymbol: '₹',
  taxRatePercent: 0, // Diagnostic medical testing in India is typically GST exempt
  otpExpiryMinutes: 10,
  smsGatewayEnabled: true,
  autoPublishEnabled: false,
  enableBookSampleCollection: true,
  enableDownloadReports: true,
  sessionTimeoutMinutes: 30
};

export const INITIAL_DOCTORS: Doctor[] = [
  {
    id: 'DOC-101',
    name: 'Dr. Rajesh Sharma, MD (Medicine)',
    qualification: 'MBBS, MD (General Medicine)',
    specialization: 'Internal Medicine',
    hospital: 'Apollo Life Hospital, Mumbai',
    mobile: '9820112233',
    email: 'dr.sharma@apollolife.com',
    address: 'Suite 401, Medical Enclave, Dadar, Mumbai',
    commissionPercent: 12,
    totalReferredCount: 42,
    totalRevenueGenerated: 84600,
    joinedDate: '2026-01-15'
  },
  {
    id: 'DOC-102',
    name: 'Dr. Sunita Kulkarni, MS (OBGYN)',
    qualification: 'MBBS, MS (Obstetrics & Gynecology)',
    specialization: 'Women Health & Endocrinology',
    hospital: 'Kulkarni Maternity & Surgical Clinic',
    mobile: '9820223344',
    email: 'dr.sunita@kulkarniclinic.in',
    address: 'Near Shiv Temple, Chembur, Mumbai',
    commissionPercent: 10,
    totalReferredCount: 38,
    totalRevenueGenerated: 62400,
    joinedDate: '2026-02-01'
  },
  {
    id: 'DOC-103',
    name: 'Dr. Arvind Mehta, MD, DM (Cardiology)',
    qualification: 'MBBS, MD, DM (Cardiology), FACC',
    specialization: 'Cardiologist',
    hospital: 'Heartbeat Super-Specialty Centre',
    mobile: '9820334455',
    email: 'dr.mehta@heartbeatcare.com',
    address: 'Bandra West, Mumbai',
    commissionPercent: 15,
    totalReferredCount: 29,
    totalRevenueGenerated: 79200,
    joinedDate: '2026-02-18'
  },
  {
    id: 'DOC-104',
    name: 'Dr. Priya Nambiar, MD (Pediatrics)',
    qualification: 'MBBS, MD (Pediatrics), DNB',
    specialization: 'Pediatrician',
    hospital: 'Little Angels Child Clinic',
    mobile: '9820445566',
    email: 'dr.priya@littleangels.in',
    address: 'Andheri East, Mumbai',
    commissionPercent: 10,
    totalReferredCount: 22,
    totalRevenueGenerated: 34500,
    joinedDate: '2026-03-10'
  }
];

export const INITIAL_TESTS: DiagnosticTest[] = [
  {
    id: 'TEST-CBC',
    code: 'HEM-001',
    name: 'Complete Blood Count (CBC) with ESR',
    category: 'Hematology',
    department: 'Pathology & Hematology',
    sampleType: 'EDTA Blood',
    containerType: 'Purple EDTA',
    sampleVolume: '2.0 mL',
    collectionInstructions: 'Draw EDTA tube, invert 8-10 times gently. Do not shake.',
    fastingRequired: false,
    processingTimeMinutes: 45,
    price: 450,
    discountEligible: true,
    active: true,
    parameters: [
      {
        id: 'CBC-HB',
        name: 'Hemoglobin (Hb)',
        code: 'HB',
        unit: 'g/dL',
        inputType: 'numeric',
        method: 'Cyanmethemoglobin / SLS Method',
        referenceRanges: [
          { id: 'R1', gender: 'Male', minAgeYears: 15, maxAgeYears: 120, normalMin: 13.5, normalMax: 17.5, criticalLow: 7.0, criticalHigh: 20.0, unit: 'g/dL' },
          { id: 'R2', gender: 'Female', minAgeYears: 15, maxAgeYears: 120, normalMin: 12.0, normalMax: 15.5, criticalLow: 6.5, criticalHigh: 19.0, unit: 'g/dL' }
        ]
      },
      {
        id: 'CBC-RBC',
        name: 'Total RBC Count',
        code: 'RBC',
        unit: 'mil/µL',
        inputType: 'numeric',
        method: 'Impedance Cell Counter',
        referenceRanges: [
          { id: 'R3', gender: 'Male', minAgeYears: 15, maxAgeYears: 120, normalMin: 4.5, normalMax: 5.9, criticalLow: 2.5, criticalHigh: 7.0, unit: 'mil/µL' },
          { id: 'R4', gender: 'Female', minAgeYears: 15, maxAgeYears: 120, normalMin: 4.0, normalMax: 5.2, criticalLow: 2.2, criticalHigh: 6.5, unit: 'mil/µL' }
        ]
      },
      {
        id: 'CBC-WBC',
        name: 'Total Leucocyte Count (TLC / WBC)',
        code: 'TLC',
        unit: '/µL',
        inputType: 'numeric',
        method: 'Flow Cytometry Laser Scatter',
        referenceRanges: [
          { id: 'R5', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 4000, normalMax: 11000, criticalLow: 2000, criticalHigh: 30000, unit: '/µL' }
        ]
      },
      {
        id: 'CBC-NEUT',
        name: 'Neutrophils',
        code: 'NEUT',
        unit: '%',
        inputType: 'numeric',
        referenceRanges: [
          { id: 'R6', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 40, normalMax: 70, unit: '%' }
        ]
      },
      {
        id: 'CBC-LYMPH',
        name: 'Lymphocytes',
        code: 'LYMPH',
        unit: '%',
        inputType: 'numeric',
        referenceRanges: [
          { id: 'R7', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 20, normalMax: 40, unit: '%' }
        ]
      },
      {
        id: 'CBC-PLT',
        name: 'Platelet Count',
        code: 'PLT',
        unit: 'Lakh/cumm',
        inputType: 'numeric',
        method: 'Optical Laser Counting',
        referenceRanges: [
          { id: 'R8', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 1.5, normalMax: 4.5, criticalLow: 0.5, criticalHigh: 10.0, unit: 'Lakh/cumm' }
        ]
      },
      {
        id: 'CBC-ESR',
        name: 'Erythrocyte Sedimentation Rate (ESR)',
        code: 'ESR',
        unit: 'mm/hr',
        inputType: 'numeric',
        method: 'Westergren Method',
        referenceRanges: [
          { id: 'R9', gender: 'Male', minAgeYears: 15, maxAgeYears: 120, normalMin: 0, normalMax: 15, unit: 'mm/hr' },
          { id: 'R10', gender: 'Female', minAgeYears: 15, maxAgeYears: 120, normalMin: 0, normalMax: 20, unit: 'mm/hr' }
        ]
      }
    ]
  },
  {
    id: 'TEST-LFT',
    code: 'BIO-002',
    name: 'Liver Function Test (LFT Profile)',
    category: 'Biochemistry',
    department: 'Biochemistry',
    sampleType: 'Serum',
    containerType: 'Gold SST',
    sampleVolume: '3.0 mL',
    collectionInstructions: 'Allow clot for 30 minutes, centrifuge at 3000 RPM for 10 mins.',
    fastingRequired: true,
    preparationInstructions: 'Overnight fasting (8-10 hours) recommended.',
    processingTimeMinutes: 60,
    price: 850,
    discountEligible: true,
    active: true,
    parameters: [
      {
        id: 'LFT-TBIL',
        name: 'Bilirubin Total',
        code: 'TBIL',
        unit: 'mg/dL',
        inputType: 'numeric',
        method: 'Diazo Method',
        referenceRanges: [
          { id: 'R11', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 0.2, normalMax: 1.2, criticalHigh: 5.0, unit: 'mg/dL' }
        ]
      },
      {
        id: 'LFT-DBIL',
        name: 'Bilirubin Direct',
        code: 'DBIL',
        unit: 'mg/dL',
        inputType: 'numeric',
        referenceRanges: [
          { id: 'R12', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 0.0, normalMax: 0.3, unit: 'mg/dL' }
        ]
      },
      {
        id: 'LFT-SGOT',
        name: 'SGOT / AST',
        code: 'SGOT',
        unit: 'U/L',
        inputType: 'numeric',
        method: 'IFCC UV without P5P',
        referenceRanges: [
          { id: 'R13', gender: 'Male', minAgeYears: 0, maxAgeYears: 120, normalMin: 5, normalMax: 40, criticalHigh: 250, unit: 'U/L' },
          { id: 'R14', gender: 'Female', minAgeYears: 0, maxAgeYears: 120, normalMin: 5, normalMax: 35, criticalHigh: 200, unit: 'U/L' }
        ]
      },
      {
        id: 'LFT-SGPT',
        name: 'SGPT / ALT',
        code: 'SGPT',
        unit: 'U/L',
        inputType: 'numeric',
        method: 'IFCC UV without P5P',
        referenceRanges: [
          { id: 'R15', gender: 'Male', minAgeYears: 0, maxAgeYears: 120, normalMin: 5, normalMax: 45, criticalHigh: 300, unit: 'U/L' },
          { id: 'R16', gender: 'Female', minAgeYears: 0, maxAgeYears: 120, normalMin: 5, normalMax: 35, criticalHigh: 250, unit: 'U/L' }
        ]
      },
      {
        id: 'LFT-ALP',
        name: 'Alkaline Phosphatase (ALP)',
        code: 'ALP',
        unit: 'U/L',
        inputType: 'numeric',
        referenceRanges: [
          { id: 'R17', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 30, normalMax: 120, unit: 'U/L' }
        ]
      },
      {
        id: 'LFT-PROT',
        name: 'Total Protein',
        code: 'PROT',
        unit: 'g/dL',
        inputType: 'numeric',
        referenceRanges: [
          { id: 'R18', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 6.4, normalMax: 8.3, unit: 'g/dL' }
        ]
      },
      {
        id: 'LFT-ALB',
        name: 'Serum Albumin',
        code: 'ALB',
        unit: 'g/dL',
        inputType: 'numeric',
        referenceRanges: [
          { id: 'R19', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 3.5, normalMax: 5.2, unit: 'g/dL' }
        ]
      }
    ]
  },
  {
    id: 'TEST-KFT',
    code: 'BIO-003',
    name: 'Kidney Function Test (KFT / RFT Profile)',
    category: 'Biochemistry',
    department: 'Biochemistry',
    sampleType: 'Serum',
    containerType: 'Gold SST',
    sampleVolume: '2.5 mL',
    collectionInstructions: 'Centrifuge promptly. Keep serum cold if transport is delayed.',
    fastingRequired: false,
    processingTimeMinutes: 60,
    price: 750,
    discountEligible: true,
    active: true,
    parameters: [
      {
        id: 'KFT-UREA',
        name: 'Blood Urea',
        code: 'UREA',
        unit: 'mg/dL',
        inputType: 'numeric',
        method: 'GLDH Kinetic',
        referenceRanges: [
          { id: 'R20', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 15, normalMax: 40, criticalHigh: 100, unit: 'mg/dL' }
        ]
      },
      {
        id: 'KFT-CREAT',
        name: 'Serum Creatinine',
        code: 'CREAT',
        unit: 'mg/dL',
        inputType: 'numeric',
        method: 'Jaffe Modified Kinetic IDMS-aligned',
        referenceRanges: [
          { id: 'R21', gender: 'Male', minAgeYears: 15, maxAgeYears: 120, normalMin: 0.7, normalMax: 1.3, criticalHigh: 4.0, unit: 'mg/dL' },
          { id: 'R22', gender: 'Female', minAgeYears: 15, maxAgeYears: 120, normalMin: 0.5, normalMax: 1.1, criticalHigh: 3.5, unit: 'mg/dL' }
        ]
      },
      {
        id: 'KFT-URIC',
        name: 'Serum Uric Acid',
        code: 'URIC',
        unit: 'mg/dL',
        inputType: 'numeric',
        referenceRanges: [
          { id: 'R23', gender: 'Male', minAgeYears: 15, maxAgeYears: 120, normalMin: 3.5, normalMax: 7.2, unit: 'mg/dL' },
          { id: 'R24', gender: 'Female', minAgeYears: 15, maxAgeYears: 120, normalMin: 2.6, normalMax: 6.0, unit: 'mg/dL' }
        ]
      },
      {
        id: 'KFT-NA',
        name: 'Serum Sodium (Na+)',
        code: 'NA',
        unit: 'mEq/L',
        inputType: 'numeric',
        method: 'Direct Ion Selective Electrode (ISE)',
        referenceRanges: [
          { id: 'R25', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 136, normalMax: 145, criticalLow: 120, criticalHigh: 160, unit: 'mEq/L' }
        ]
      },
      {
        id: 'KFT-K',
        name: 'Serum Potassium (K+)',
        code: 'K',
        unit: 'mEq/L',
        inputType: 'numeric',
        method: 'Direct Ion Selective Electrode (ISE)',
        referenceRanges: [
          { id: 'R26', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 3.5, normalMax: 5.1, criticalLow: 2.8, criticalHigh: 6.5, unit: 'mEq/L' }
        ]
      }
    ]
  },
  {
    id: 'TEST-LIPID',
    code: 'BIO-004',
    name: 'Lipid Profile Comprehensive',
    category: 'Biochemistry',
    department: 'Biochemistry',
    sampleType: 'Serum',
    containerType: 'Gold SST',
    sampleVolume: '2.5 mL',
    collectionInstructions: 'Strict 10-12 hours fasting required. Only water permitted.',
    fastingRequired: true,
    processingTimeMinutes: 60,
    price: 800,
    discountEligible: true,
    active: true,
    parameters: [
      {
        id: 'LIP-CHOL',
        name: 'Cholesterol - Total',
        code: 'CHOL',
        unit: 'mg/dL',
        inputType: 'numeric',
        method: 'CHOD-PAP Enzymatic',
        referenceRanges: [
          { id: 'R27', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 125, normalMax: 200, criticalHigh: 300, unit: 'mg/dL' }
        ]
      },
      {
        id: 'LIP-TRIG',
        name: 'Triglycerides',
        code: 'TRIG',
        unit: 'mg/dL',
        inputType: 'numeric',
        method: 'GPO-PAP Enzymatic',
        referenceRanges: [
          { id: 'R28', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 60, normalMax: 150, criticalHigh: 500, unit: 'mg/dL' }
        ]
      },
      {
        id: 'LIP-HDL',
        name: 'HDL Cholesterol (Good Cholesterol)',
        code: 'HDL',
        unit: 'mg/dL',
        inputType: 'numeric',
        referenceRanges: [
          { id: 'R29', gender: 'Male', minAgeYears: 0, maxAgeYears: 120, normalMin: 40, normalMax: 60, unit: 'mg/dL' },
          { id: 'R30', gender: 'Female', minAgeYears: 0, maxAgeYears: 120, normalMin: 50, normalMax: 70, unit: 'mg/dL' }
        ]
      },
      {
        id: 'LIP-LDL',
        name: 'LDL Cholesterol (Calculated)',
        code: 'LDL',
        unit: 'mg/dL',
        inputType: 'numeric',
        referenceRanges: [
          { id: 'R31', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 60, normalMax: 100, criticalHigh: 190, unit: 'mg/dL' }
        ]
      },
      {
        id: 'LIP-VLDL',
        name: 'VLDL Cholesterol',
        code: 'VLDL',
        unit: 'mg/dL',
        inputType: 'numeric',
        referenceRanges: [
          { id: 'R32', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 10, normalMax: 30, unit: 'mg/dL' }
        ]
      }
    ]
  },
  {
    id: 'TEST-HBA1C',
    code: 'DIA-001',
    name: 'HbA1c (Glycated Hemoglobin) & eAG',
    category: 'Diabetes Profile',
    department: 'Biochemistry / Endocrinology',
    sampleType: 'EDTA Blood',
    containerType: 'Purple EDTA',
    sampleVolume: '2.0 mL',
    collectionInstructions: 'No fasting required. Run on NGSP-certified HPLC analyzer.',
    fastingRequired: false,
    processingTimeMinutes: 45,
    price: 600,
    discountEligible: true,
    active: true,
    parameters: [
      {
        id: 'HBA1C-VAL',
        name: 'HbA1c (Glycated Hemoglobin)',
        code: 'HBA1C',
        unit: '%',
        inputType: 'numeric',
        method: 'High Performance Liquid Chromatography (HPLC)',
        referenceRanges: [
          { id: 'R33', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 4.0, normalMax: 5.6, criticalHigh: 12.0, textRange: 'Normal: <5.7%, Prediabetes: 5.7-6.4%, Diabetes: >=6.5%', unit: '%' }
        ]
      },
      {
        id: 'HBA1C-EAG',
        name: 'Estimated Average Glucose (eAG)',
        code: 'EAG',
        unit: 'mg/dL',
        inputType: 'numeric',
        referenceRanges: [
          { id: 'R34', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 70, normalMax: 114, unit: 'mg/dL' }
        ]
      }
    ]
  },
  {
    id: 'TEST-THYROID',
    code: 'HOR-001',
    name: 'Thyroid Profile Total (T3, T4, TSH)',
    category: 'Hormones & Endocrine',
    department: 'Immunology',
    sampleType: 'Serum',
    containerType: 'Gold SST',
    sampleVolume: '2.5 mL',
    collectionInstructions: 'Collect early morning before taking thyroid medications.',
    fastingRequired: false,
    processingTimeMinutes: 90,
    price: 650,
    discountEligible: true,
    active: true,
    parameters: [
      {
        id: 'THY-T3',
        name: 'Triiodothyronine (Total T3)',
        code: 'T3',
        unit: 'ng/dL',
        inputType: 'numeric',
        method: 'Chemiluminescent Microparticle Immunoassay (CMIA)',
        referenceRanges: [
          { id: 'R35', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 80, normalMax: 200, unit: 'ng/dL' }
        ]
      },
      {
        id: 'THY-T4',
        name: 'Thyroxine (Total T4)',
        code: 'T4',
        unit: 'µg/dL',
        inputType: 'numeric',
        method: 'CMIA',
        referenceRanges: [
          { id: 'R36', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 5.1, normalMax: 14.1, unit: 'µg/dL' }
        ]
      },
      {
        id: 'THY-TSH',
        name: 'Thyroid Stimulating Hormone (Ultrasensitive TSH)',
        code: 'TSH',
        unit: 'µIU/mL',
        inputType: 'numeric',
        method: 'Ultra-sensitive 3rd Gen CMIA',
        referenceRanges: [
          { id: 'R37', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 0.35, normalMax: 4.94, criticalLow: 0.05, criticalHigh: 20.0, unit: 'µIU/mL' }
        ]
      }
    ]
  },
  {
    id: 'TEST-URINE',
    code: 'CLN-001',
    name: 'Urine Routine & Microscopic Examination',
    category: 'Urine Examination',
    department: 'Clinical Pathology',
    sampleType: 'Urine',
    containerType: 'Sterile Urine Container',
    sampleVolume: '15-20 mL',
    collectionInstructions: 'Clean catch midstream morning urine sample in sterile container.',
    fastingRequired: false,
    processingTimeMinutes: 30,
    price: 300,
    discountEligible: true,
    active: true,
    parameters: [
      {
        id: 'URN-COLOR',
        name: 'Colour & Appearance',
        code: 'URN_COL',
        unit: '',
        inputType: 'qualitative',
        referenceRanges: [
          { id: 'R38', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, textRange: 'Pale Yellow / Clear', unit: '' }
        ]
      },
      {
        id: 'URN-PH',
        name: 'Reaction (pH)',
        code: 'URN_PH',
        unit: '',
        inputType: 'numeric',
        referenceRanges: [
          { id: 'R39', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 5.0, normalMax: 8.0, unit: '' }
        ]
      },
      {
        id: 'URN-SUG',
        name: 'Urine Glucose (Sugar)',
        code: 'URN_SUG',
        unit: '',
        inputType: 'qualitative',
        referenceRanges: [
          { id: 'R40', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, textRange: 'Nil / Negative', unit: '' }
        ]
      },
      {
        id: 'URN-ALB',
        name: 'Urine Protein (Albumin)',
        code: 'URN_ALB',
        unit: '',
        inputType: 'qualitative',
        referenceRanges: [
          { id: 'R41', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, textRange: 'Nil / Negative', unit: '' }
        ]
      },
      {
        id: 'URN-PUS',
        name: 'Pus Cells (WBCs)',
        code: 'URN_PUS',
        unit: '/HPF',
        inputType: 'numeric',
        referenceRanges: [
          { id: 'R42', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 0, normalMax: 5, criticalHigh: 25, unit: '/HPF' }
        ]
      },
      {
        id: 'URN-RBC',
        name: 'Red Blood Cells (RBCs)',
        code: 'URN_RBC',
        unit: '/HPF',
        inputType: 'numeric',
        referenceRanges: [
          { id: 'R43', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, normalMin: 0, normalMax: 2, criticalHigh: 15, unit: '/HPF' }
        ]
      }
    ]
  },
  {
    id: 'TEST-DENGUE',
    code: 'SER-001',
    name: 'Dengue Virus Antigen (NS1) & Antibodies (IgM/IgG)',
    category: 'Serology & Immunology',
    department: 'Serology',
    sampleType: 'Serum',
    containerType: 'Gold SST',
    sampleVolume: '2.0 mL',
    collectionInstructions: 'Serum separated within 2 hours of phlebotomy.',
    fastingRequired: false,
    processingTimeMinutes: 45,
    price: 1100,
    discountEligible: true,
    active: true,
    parameters: [
      {
        id: 'DEN-NS1',
        name: 'Dengue NS1 Antigen',
        code: 'NS1',
        unit: '',
        inputType: 'qualitative',
        method: 'Immunochromatographic Assay',
        referenceRanges: [
          { id: 'R44', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, textRange: 'Negative / Non-Reactive', unit: '' }
        ]
      },
      {
        id: 'DEN-IGM',
        name: 'Dengue IgM Antibodies',
        code: 'IGM',
        unit: '',
        inputType: 'qualitative',
        referenceRanges: [
          { id: 'R45', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, textRange: 'Negative / Non-Reactive', unit: '' }
        ]
      },
      {
        id: 'DEN-IGG',
        name: 'Dengue IgG Antibodies',
        code: 'IGG',
        unit: '',
        inputType: 'qualitative',
        referenceRanges: [
          { id: 'R46', gender: 'ALL', minAgeYears: 0, maxAgeYears: 120, textRange: 'Negative / Non-Reactive', unit: '' }
        ]
      }
    ]
  }
];

export const INITIAL_PACKAGES: TestPackage[] = [
  {
    id: 'PKG-FULL-BODY',
    name: 'Executive Full Body Health Checkup',
    code: 'PKG-001',
    description: 'Comprehensive annual wellness package covering 62 vital organ parameters: CBC, LFT, KFT, Lipid Profile, Thyroid T3/T4/TSH, HbA1c, and Urine Routine.',
    includedTestIds: ['TEST-CBC', 'TEST-LFT', 'TEST-KFT', 'TEST-LIPID', 'TEST-THYROID', 'TEST-HBA1C', 'TEST-URINE'],
    totalActualPrice: 3550,
    packagePrice: 1999,
    discountPercent: 43.7,
    active: true,
    idealFor: 'Adults aged 25+ seeking routine preventive health screening'
  },
  {
    id: 'PKG-DIABETIC',
    name: 'Comprehensive Diabetic Care Profile',
    code: 'PKG-002',
    description: 'Monitors glycemic control, kidney vulnerability, and lipid health: HbA1c, KFT (Serum Creatinine & Urea), Lipid Profile, and Urine Routine.',
    includedTestIds: ['TEST-HBA1C', 'TEST-KFT', 'TEST-LIPID', 'TEST-URINE'],
    totalActualPrice: 2450,
    packagePrice: 1499,
    discountPercent: 38.8,
    active: true,
    idealFor: 'Diabetic and prediabetic patients quarterly/annual monitoring'
  },
  {
    id: 'PKG-FEVER',
    name: 'Acute Fever & Infection Screen',
    code: 'PKG-003',
    description: 'Fast-track emergency evaluation for viral/bacterial infections: Complete Blood Count, Dengue Combo (NS1 + IgM + IgG), and Urine Routine.',
    includedTestIds: ['TEST-CBC', 'TEST-DENGUE', 'TEST-URINE'],
    totalActualPrice: 1850,
    packagePrice: 1299,
    discountPercent: 29.8,
    active: true,
    idealFor: 'Patients experiencing fever, chills, joint pain, or suspected dengue'
  },
  {
    id: 'PKG-SENIOR',
    name: 'Senior Citizen Vital Organ Screen',
    code: 'PKG-004',
    description: 'Specialized geriatric diagnostic profile covering liver, kidney, hematology, lipid, and thyroid health.',
    includedTestIds: ['TEST-CBC', 'TEST-LFT', 'TEST-KFT', 'TEST-LIPID', 'TEST-THYROID'],
    totalActualPrice: 3450,
    packagePrice: 1799,
    discountPercent: 47.8,
    active: true,
    idealFor: 'Seniors aged 60+ for chronic ailment tracking'
  }
];

export const INITIAL_PATIENTS: Patient[] = [];

export const DEFAULT_STAFF_SIGNATURES: Record<string, string> = {
  SUPER_ADMIN: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 80' width='240' height='80'><path d='M20,55 C40,25 50,60 70,30 C85,15 95,45 110,35 C125,25 140,50 160,30 C175,15 190,45 220,35 M40,65 C90,60 150,55 210,50' fill='none' stroke='%231e3a8a' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'/><text x='35' y='72' font-family='cursive,serif' font-style='italic' font-size='12' fill='%231e3a8a'>Md. Obaidullah</text></svg>",
  LAB_ADMIN: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 80' width='240' height='80'><path d='M20,55 C40,25 50,60 70,30 C85,15 95,45 110,35 C125,25 140,50 160,30 C175,15 190,45 220,35 M40,65 C90,60 150,55 210,50' fill='none' stroke='%231e3a8a' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'/><text x='35' y='72' font-family='cursive,serif' font-style='italic' font-size='12' fill='%231e3a8a'>Md. Obaidullah</text></svg>",
  PATHOLOGIST: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 80' width='240' height='80'><path d='M20,60 C35,20 45,70 60,35 C75,15 85,45 100,25 C115,10 130,50 150,30 C170,15 185,40 215,30 M30,68 C80,62 140,58 205,52' fill='none' stroke='%23059669' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'/><text x='35' y='74' font-family='cursive,serif' font-style='italic' font-size='11' fill='%23059669'>Dr. A. Mukherjee</text></svg>",
  TECHNICIAN: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 80' width='240' height='80'><path d='M25,55 C40,30 55,60 75,35 C90,20 105,45 125,30 C140,20 160,45 190,35 M35,65 C85,60 145,55 200,52' fill='none' stroke='%232563eb' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/><text x='40' y='72' font-family='cursive,serif' font-style='italic' font-size='11' fill='%232563eb'>Ramesh Patel</text></svg>",
  PHLEBOTOMIST: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 80' width='240' height='80'><path d='M20,50 C40,25 60,55 80,30 C95,15 110,40 135,25 C150,15 175,40 210,30 M30,62 C80,58 140,54 195,50' fill='none' stroke='%23d97706' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/><text x='35' y='72' font-family='cursive,serif' font-style='italic' font-size='11' fill='%23d97706'>Sunita Verma</text></svg>",
  RECEPTIONIST: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 80' width='240' height='80'><path d='M25,52 C45,28 65,58 85,32 C100,18 115,42 140,28 C155,18 180,42 215,32 M35,64 C85,60 145,56 205,52' fill='none' stroke='%237c3aed' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/><text x='40' y='72' font-family='cursive,serif' font-style='italic' font-size='11' fill='%237c3aed'>Neha Rao</text></svg>",
  ACCOUNTANT: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 80' width='240' height='80'><path d='M20,55 C40,30 60,60 80,35 C95,20 110,45 130,30 C145,20 165,45 200,35 M30,65 C80,60 140,55 195,50' fill='none' stroke='%230284c7' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/><text x='35' y='72' font-family='cursive,serif' font-style='italic' font-size='11' fill='%230284c7'>Vikram Joshi</text></svg>",
  INVENTORY_MANAGER: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 240 80' width='240' height='80'><path d='M20,50 C40,25 60,55 80,30 C95,15 110,40 135,25 C150,15 175,40 210,30 M30,62 C80,58 140,54 195,50' fill='none' stroke='%230d9488' stroke-width='2.2' stroke-linecap='round' stroke-linejoin='round'/><text x='35' y='72' font-family='cursive,serif' font-style='italic' font-size='11' fill='%230d9488'>Amitabh Das</text></svg>"
};

export const INITIAL_STAFF: StaffMember[] = [
  {
    id: 'STF-00',
    employeeId: 'ADM-001',
    name: 'Md. Obaidullah (Super Admin)',
    parentsName: 'Mohammed Noorullah (Father)',
    loginPassword: 'Admin@Super2026#',
    role: 'SUPER_ADMIN',
    designation: 'Chief Technology Officer & System Owner',
    department: 'Executive Administration & IT',
    qualification: 'B.Tech (Computer Science), Healthcare Systems Architect',
    mobile: '9820099887',
    altMobile: '9820099888',
    email: 'admin@labcare.diagnostics.in',
    address: 'Penthouse 14, Royal Crest Residency, Bandra West',
    city: 'Mumbai',
    district: 'Mumbai Suburban',
    state: 'Maharashtra',
    pincode: '400050',
    dob: '1986-04-12',
    age: 40,
    gender: 'Male',
    bloodGroup: 'O+',
    nationalId: 'ABCD-9821-4412',
    dutySchedule: '24/7 Enterprise Root Access',
    active: true,
    joiningDate: '2019-10-01',
    salaryMonthly: 250000,
    deductionPf: 15000,
    deductionPt: 200,
    deductionTds: 25000,
    deductionOther: 0,
    totalDeductions: 40200,
    netSalaryMonthly: 209800,
    emergencyContactName: 'Fatima Obaidullah',
    emergencyContactRelation: 'Spouse',
    emergencyContactPhone: '9820099889',
    bankName: 'HDFC Bank Ltd',
    bankAccountNumber: '50100449102911',
    bankIfsc: 'HDFC0000084',
    signatureUrl: DEFAULT_STAFF_SIGNATURES.SUPER_ADMIN,
    permissions: ['all.system', 'all.users', 'all.reports', 'all.billing', 'all.settings']
  },
  {
    id: 'STF-01',
    employeeId: 'EMP-101',
    name: 'Dr. Ananya Mukherjee, MD',
    parentsName: 'Late Bimal Chandra Mukherjee (Father)',
    loginPassword: 'Patho@Ananya2026!',
    role: 'PATHOLOGIST',
    designation: 'Chief Consultant Pathologist & Lab Director',
    department: 'Pathology & Quality Control',
    qualification: 'MBBS, MD (Pathology), DNB, FICP',
    medicalRegistrationNumber: 'MCI-2008-44219',
    mobile: '9820011100',
    altMobile: '9820011101',
    email: 'dr.ananya@labcare.diagnostics.in',
    address: 'A-402, Sea Green Apartments, Worli Sea Face',
    city: 'Mumbai',
    district: 'Mumbai City',
    state: 'Maharashtra',
    pincode: '400018',
    dob: '1979-08-23',
    age: 47,
    gender: 'Female',
    bloodGroup: 'B+',
    nationalId: '8841-2910-3341',
    dutySchedule: '09:00 AM - 05:00 PM (Mon-Sat)',
    active: true,
    joiningDate: '2020-01-15',
    salaryMonthly: 185000,
    deductionPf: 11100,
    deductionPt: 200,
    deductionTds: 18500,
    deductionOther: 0,
    totalDeductions: 29800,
    netSalaryMonthly: 155200,
    emergencyContactName: 'Subir Mukherjee',
    emergencyContactRelation: 'Spouse',
    emergencyContactPhone: '9820011102',
    bankName: 'ICICI Bank',
    bankAccountNumber: '002101589412',
    bankIfsc: 'ICIC0000021',
    signatureUrl: DEFAULT_STAFF_SIGNATURES.PATHOLOGIST,
    permissions: ['results.verify', 'reports.publish', 'qc.calibrate', 'clinical.audit']
  },
  {
    id: 'STF-02',
    employeeId: 'EMP-102',
    name: 'Ramesh Patel, DMLT',
    parentsName: 'Kantilal J. Patel (Father)',
    loginPassword: 'Tech@Ramesh2026$',
    role: 'TECHNICIAN',
    designation: 'Senior Medical Laboratory Technologist',
    department: 'Clinical Biochemistry & Hematology',
    qualification: 'B.Sc (MLT), DMLT (KEM Hospital Mumbai)',
    mobile: '9820022200',
    altMobile: '9820022201',
    email: 'ramesh.patel@labcare.diagnostics.in',
    address: 'B-12, Gayatri Niwas, Near Station Road, Dadar East',
    city: 'Mumbai',
    district: 'Mumbai City',
    state: 'Maharashtra',
    pincode: '400014',
    dob: '1990-11-14',
    age: 36,
    gender: 'Male',
    bloodGroup: 'A+',
    nationalId: '7721-3940-1092',
    dutySchedule: '07:30 AM - 03:30 PM (Morning Shift)',
    active: true,
    joiningDate: '2021-04-10',
    salaryMonthly: 55000,
    deductionPf: 3300,
    deductionPt: 200,
    deductionTds: 2000,
    deductionOther: 0,
    totalDeductions: 5500,
    netSalaryMonthly: 49500,
    emergencyContactName: 'Sarita Patel',
    emergencyContactRelation: 'Mother',
    emergencyContactPhone: '9820022203',
    bankName: 'State Bank of India',
    bankAccountNumber: '30491820491',
    bankIfsc: 'SBIN0000300',
    signatureUrl: DEFAULT_STAFF_SIGNATURES.TECHNICIAN,
    permissions: ['results.entry', 'analyzer.run', 'samples.receive']
  },
  {
    id: 'STF-03',
    employeeId: 'EMP-103',
    name: 'Sunita Verma',
    parentsName: 'Devendra Prasad Verma (Father)',
    loginPassword: 'Phleb@Sunita2026&',
    role: 'PHLEBOTOMIST',
    designation: 'Lead Phlebotomist & Sample Curator',
    department: 'Phlebotomy & Sample Reception',
    qualification: 'Certified Phlebotomy Technician (CPT), General Nursing',
    mobile: '9820033300',
    altMobile: '9820033301',
    email: 'sunita.v@labcare.diagnostics.in',
    address: 'Flat 104, Sai Sadan CHS, Chembur Colony',
    city: 'Mumbai',
    district: 'Mumbai Suburban',
    state: 'Maharashtra',
    pincode: '400071',
    dob: '1995-02-18',
    age: 31,
    gender: 'Female',
    bloodGroup: 'AB+',
    nationalId: '9912-4029-1920',
    dutySchedule: '07:00 AM - 03:00 PM (Field & Lab)',
    active: true,
    joiningDate: '2022-06-01',
    salaryMonthly: 42000,
    deductionPf: 2520,
    deductionPt: 200,
    deductionTds: 1000,
    deductionOther: 0,
    totalDeductions: 3720,
    netSalaryMonthly: 38280,
    emergencyContactName: 'Prakash Verma',
    emergencyContactRelation: 'Brother',
    emergencyContactPhone: '9820033304',
    bankName: 'Axis Bank',
    bankAccountNumber: '91501004829104',
    bankIfsc: 'UTIB0000150',
    signatureUrl: DEFAULT_STAFF_SIGNATURES.PHLEBOTOMIST,
    permissions: ['samples.collect', 'barcodes.print', 'home.visit']
  },
  {
    id: 'STF-04',
    employeeId: 'EMP-104',
    name: 'Neha Rao',
    parentsName: 'Rameshwar K. Rao (Father)',
    loginPassword: 'Front@Neha2026*',
    role: 'RECEPTIONIST',
    designation: 'Front Desk & Patient Care Executive',
    department: 'Administration & Billing',
    qualification: 'B.Com, Diploma in Hospital Administration',
    mobile: '9820044400',
    altMobile: '9820044401',
    email: 'neha.rao@labcare.diagnostics.in',
    address: 'Room 18, Chawl No 4, Tilak Nagar, Kurla East',
    city: 'Mumbai',
    district: 'Mumbai Suburban',
    state: 'Maharashtra',
    pincode: '400024',
    dob: '1998-07-29',
    age: 28,
    gender: 'Female',
    bloodGroup: 'O+',
    nationalId: '3341-9029-4410',
    dutySchedule: '08:00 AM - 04:00 PM',
    active: true,
    joiningDate: '2023-02-15',
    salaryMonthly: 38000,
    deductionPf: 2280,
    deductionPt: 200,
    deductionTds: 500,
    deductionOther: 0,
    totalDeductions: 2980,
    netSalaryMonthly: 35020,
    emergencyContactName: 'Sudha Rao',
    emergencyContactRelation: 'Mother',
    emergencyContactPhone: '9820044402',
    bankName: 'Kotak Mahindra Bank',
    bankAccountNumber: '4491029102',
    bankIfsc: 'KKBK0000642',
    signatureUrl: DEFAULT_STAFF_SIGNATURES.RECEPTIONIST,
    permissions: ['patients.register', 'billing.pos', 'appointments.book']
  },
  {
    id: 'STF-05',
    employeeId: 'EMP-105',
    name: 'Vikram Joshi',
    parentsName: 'Prabhakar Ganesh Joshi (Father)',
    loginPassword: 'Accounts@Vikram2026^',
    role: 'ACCOUNTANT',
    designation: 'Finance & Accounts Manager',
    department: 'Accounts & Billing',
    qualification: 'M.Com, Certified Tally Prime & GST Auditor',
    mobile: '9820055500',
    altMobile: '9820055501',
    email: 'accounts@labcare.diagnostics.in',
    address: 'C-201, Shree Siddhivinayak Heights, Vile Parle East',
    city: 'Mumbai',
    district: 'Mumbai Suburban',
    state: 'Maharashtra',
    pincode: '400057',
    dob: '1989-10-05',
    age: 37,
    gender: 'Male',
    bloodGroup: 'B-',
    nationalId: '1092-4491-8821',
    dutySchedule: '10:00 AM - 06:00 PM',
    active: true,
    joiningDate: '2021-09-01',
    salaryMonthly: 68000,
    deductionPf: 4080,
    deductionPt: 200,
    deductionTds: 3500,
    deductionOther: 0,
    totalDeductions: 7780,
    netSalaryMonthly: 60220,
    emergencyContactName: 'Meera Joshi',
    emergencyContactRelation: 'Spouse',
    emergencyContactPhone: '9820055502',
    bankName: 'Bank of Baroda',
    bankAccountNumber: '0482010009182',
    bankIfsc: 'BARB0VILEPA',
    signatureUrl: DEFAULT_STAFF_SIGNATURES.ACCOUNTANT,
    permissions: ['accounts.ledger', 'expenses.record', 'reports.financial']
  },
  {
    id: 'STF-06',
    employeeId: 'EMP-106',
    name: 'Amitabh Das',
    parentsName: 'Sanjay Kumar Das (Father)',
    loginPassword: 'Stock@Amitabh2026%',
    role: 'INVENTORY_MANAGER',
    designation: 'Inventory & Consumables Officer',
    department: 'Supply Chain & Reagents Warehouse',
    qualification: 'B.Sc (Chemistry), Diploma in Supply Chain',
    mobile: '9820066600',
    altMobile: '9820066601',
    email: 'inventory@labcare.diagnostics.in',
    address: 'Flat 502, Orchid Meadows, Thane West',
    city: 'Thane',
    district: 'Thane',
    state: 'Maharashtra',
    pincode: '400602',
    dob: '1992-05-19',
    age: 34,
    gender: 'Male',
    bloodGroup: 'A-',
    nationalId: '5541-8891-2091',
    dutySchedule: '09:30 AM - 05:30 PM',
    active: true,
    joiningDate: '2022-11-01',
    salaryMonthly: 46000,
    deductionPf: 2760,
    deductionPt: 200,
    deductionTds: 1200,
    deductionOther: 0,
    totalDeductions: 4160,
    netSalaryMonthly: 41840,
    emergencyContactName: 'Rina Das',
    emergencyContactRelation: 'Spouse',
    emergencyContactPhone: '9820066602',
    bankName: 'Punjab National Bank',
    bankAccountNumber: '19280001004819',
    bankIfsc: 'PUNB0192800',
    signatureUrl: DEFAULT_STAFF_SIGNATURES.INVENTORY_MANAGER,
    permissions: ['inventory.manage', 'reagents.order', 'vendors.track']
  }
];

export const INITIAL_BOOKINGS: TestBooking[] = [];

export const INITIAL_SAMPLES: DiagnosticSample[] = [];

export const INITIAL_REPORTS: DiagnosticReport[] = [];

export const INITIAL_APPOINTMENTS: Appointment[] = [];

export const INITIAL_INVENTORY: InventoryItem[] = [
  {
    id: 'INV-01',
    name: 'K2-EDTA Blood Collection Tubes 3mL (Purple)',
    category: 'Collection Tubes',
    batchNumber: 'EDTA-2026-88',
    currentStock: 480,
    minStockAlert: 100,
    unit: 'Tubes',
    unitCost: 6.5,
    expiryDate: '2027-08-30',
    supplierName: 'BD Diagnostics India',
    status: 'In Stock'
  },
  {
    id: 'INV-02',
    name: 'SST Gel & Clot Activator Tubes 4mL (Gold)',
    category: 'Collection Tubes',
    batchNumber: 'SST-2026-12',
    currentStock: 350,
    minStockAlert: 100,
    unit: 'Tubes',
    unitCost: 8.0,
    expiryDate: '2027-09-15',
    supplierName: 'BD Diagnostics India',
    status: 'In Stock'
  },
  {
    id: 'INV-03',
    name: 'Sysmex Cellpack DCL Hematology Reagent',
    category: 'Reagents',
    batchNumber: 'SYX-9014-A',
    currentStock: 4,
    minStockAlert: 3,
    unit: '20L Pack',
    unitCost: 8400,
    expiryDate: '2027-02-28',
    supplierName: 'Transasia Bio-Medicals Ltd.',
    status: 'In Stock'
  },
  {
    id: 'INV-04',
    name: 'Roche Cobas c311 Lipid Cassette Reagent',
    category: 'Reagents',
    batchNumber: 'RCH-LIP-44',
    currentStock: 2,
    minStockAlert: 3,
    unit: 'Kits (250 tests)',
    unitCost: 14500,
    expiryDate: '2026-12-20',
    supplierName: 'Roche Diagnostics India',
    status: 'Low Stock'
  },
  {
    id: 'INV-05',
    name: 'Dengue NS1 Ag + Ab Rapid Card Combo',
    category: 'Test Kits',
    batchNumber: 'DNG-2026-301',
    currentStock: 45,
    minStockAlert: 20,
    unit: 'Cards',
    unitCost: 280,
    expiryDate: '2027-05-30',
    supplierName: 'J. Mitra & Co. Pvt Ltd',
    status: 'In Stock'
  },
  {
    id: 'INV-06',
    name: 'Sterile Urine Collection Cups (60 mL)',
    category: 'Consumables',
    batchNumber: 'URN-2026-55',
    currentStock: 18,
    minStockAlert: 50,
    unit: 'Units',
    unitCost: 5.0,
    expiryDate: '2028-01-01',
    supplierName: 'Tarsons Products Ltd',
    status: 'Low Stock'
  }
];

export const INITIAL_EQUIPMENT: Equipment[] = [
  {
    id: 'EQP-01',
    name: 'Sysmex XN-550 Automated 5-Part Hematology Analyzer',
    model: 'XN-550',
    serialNumber: 'XN550-99412',
    manufacturer: 'Sysmex Corporation, Japan',
    department: 'Hematology',
    purchaseDate: '2022-03-10',
    lastCalibrationDate: '2026-10-15',
    nextCalibrationDate: '2027-01-15',
    maintenanceSchedule: 'Quarterly NABL Validation',
    status: 'Operational'
  },
  {
    id: 'EQP-02',
    name: 'Roche Cobas c311 Clinical Chemistry Analyzer',
    model: 'Cobas c 311',
    serialNumber: 'RCH-C311-8841',
    manufacturer: 'Roche Diagnostics, Switzerland',
    department: 'Biochemistry',
    purchaseDate: '2021-08-20',
    lastCalibrationDate: '2026-11-01',
    nextCalibrationDate: '2026-12-01',
    maintenanceSchedule: 'Monthly Multi-Calibrator Run',
    status: 'Operational'
  },
  {
    id: 'EQP-03',
    name: 'Bio-Rad D-10 HPLC Hemoglobin Analyzer',
    model: 'D-10 Dual Program',
    serialNumber: 'BR-D10-1109',
    manufacturer: 'Bio-Rad Laboratories, USA',
    department: 'Endocrinology / Diabetes',
    purchaseDate: '2023-01-14',
    lastCalibrationDate: '2026-10-28',
    nextCalibrationDate: '2026-11-28',
    maintenanceSchedule: 'Monthly Column QC & Calibration',
    status: 'Operational'
  },
  {
    id: 'EQP-04',
    name: 'Olympus CX23 Binocular LED Clinical Microscope',
    model: 'CX23-RFS2',
    serialNumber: 'OLY-CX23-5591',
    manufacturer: 'Olympus Corporation',
    department: 'Clinical Pathology',
    purchaseDate: '2020-05-18',
    lastCalibrationDate: '2026-05-10',
    nextCalibrationDate: '2026-11-10',
    maintenanceSchedule: 'Biannual Stage & Optical Alignment',
    status: 'Calibration Due'
  }
];

export const INITIAL_EXPENSES: ExpenseRecord[] = [
  {
    id: 'EXP-101',
    date: '2026-11-18',
    category: 'Reagent Purchase',
    title: 'Sysmex Hematology Cellpack & Lyse Reagents',
    amount: 16800,
    paymentMethod: 'Bank Transfer',
    vendorName: 'Transasia Bio-Medicals Ltd',
    billNumber: 'TBM-INV-8842',
    recordedBy: 'Vikram Joshi (Accountant)'
  },
  {
    id: 'EXP-102',
    date: '2026-11-17',
    category: 'Consumables',
    title: 'BD Vacutainer Purple & Gold Collection Tubes (Box of 500)',
    amount: 7250,
    paymentMethod: 'UPI',
    vendorName: 'BD Medical Supplies India',
    billNumber: 'BD-88419',
    recordedBy: 'Vikram Joshi (Accountant)'
  },
  {
    id: 'EXP-103',
    date: '2026-11-15',
    category: 'Utilities & Power',
    title: 'Laboratory Air Conditioning & Backup DG Set Fuel',
    amount: 12400,
    paymentMethod: 'Bank Transfer',
    vendorName: 'Maharashra State Electricity & Indian Oil',
    billNumber: 'MSEDCL-9921',
    recordedBy: 'Vikram Joshi (Accountant)'
  },
  {
    id: 'EXP-104',
    date: '2026-11-12',
    category: 'Equipment Maintenance',
    title: 'Cobas c311 Annual Preventive Maintenance AMC Service',
    amount: 18500,
    paymentMethod: 'Bank Transfer',
    vendorName: 'Roche Diagnostics India Services',
    billNumber: 'RCH-AMC-109',
    recordedBy: 'Vikram Joshi (Accountant)'
  }
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'NOTIF-03',
    title: 'Low Stock Alert: Roche Cobas Lipid Cassette',
    message: 'Only 2 units left in inventory (Reorder threshold: 3). Please place purchase order with Roche Diagnostics.',
    type: 'CRITICAL',
    timestamp: '2026-11-19T09:00:00Z',
    read: false,
    linkTab: 'inventory'
  },
  {
    id: 'NOTIF-04',
    title: 'Equipment Calibration Due',
    message: 'Olympus CX23 Binocular Microscope calibration validation is due. Schedule service engineer.',
    type: 'INFO',
    timestamp: '2026-11-19T08:00:00Z',
    read: true,
    linkTab: 'equipment'
  }
];

export const INITIAL_SMS_GATEWAY_SETTINGS: SmsGatewaySettings = {
  enabled: false,
  provider: 'FAST2SMS',
  apiKey: '',
  senderId: 'LABCR',
  dltTemplateId: '1107161582910481923',
  webhookUrl: '',
  autoForwardToMobile: false
};

export const INITIAL_DISPATCHED_SMS: DispatchedSms[] = [];

export const INITIAL_BULK_SALARY_VOUCHERS: BulkSalaryDisbursementVoucher[] = [
  {
    id: 'BSV-202610-01',
    masterReference: 'UTR-SAL-202610-847219',
    disbursementDate: '2026-10-31',
    payrollMonth: '2026-10',
    paymentMethod: 'Bank Transfer',
    totalGross: 684000,
    totalDeductions: 73620,
    totalNet: 610380,
    beneficiariesCount: 7,
    recordedBy: 'Super Admin (Bulk Payroll Engine)',
    status: 'SETTLED',
    createdAt: '2026-10-31T17:30:00.000Z',
    paidStaff: [
      {
        staffId: 'STF-00',
        employeeId: 'ADM-001',
        name: 'Md. Obaidullah (Super Admin)',
        role: 'SUPER_ADMIN',
        designation: 'Chief Technology Officer & System Owner',
        department: 'Executive Administration & IT',
        parentsName: 'Md. Israfil Sk (Father)',
        bankName: 'HDFC Bank Ltd',
        bankAccountNumber: '50100449102911',
        bankIfsc: 'HDFC0000084',
        gross: 250000,
        pf: 15000,
        pt: 200,
        tds: 12500,
        other: 0,
        totalDeductions: 27700,
        netSalary: 222300,
        subVoucher: 'UTR-SAL-202610-847219-01'
      },
      {
        staffId: 'STF-03',
        employeeId: 'EMP-103',
        name: 'Sunita Verma',
        role: 'PHLEBOTOMIST',
        designation: 'Lead Phlebotomist & Sample Curator',
        department: 'Phlebotomy & Sample Reception',
        parentsName: 'Devendra Prasad Verma (Father)',
        bankName: 'Axis Bank',
        bankAccountNumber: '915010044829104',
        bankIfsc: 'UTIB0000150',
        gross: 42000,
        pf: 2520,
        pt: 200,
        tds: 0,
        other: 0,
        totalDeductions: 2720,
        netSalary: 39280,
        subVoucher: 'UTR-SAL-202610-847219-02'
      }
    ]
  },
  {
    id: 'BSV-202609-01',
    masterReference: 'UTR-SAL-202609-729104',
    disbursementDate: '2026-09-30',
    payrollMonth: '2026-09',
    paymentMethod: 'Bank Transfer',
    totalGross: 684000,
    totalDeductions: 73620,
    totalNet: 610380,
    beneficiariesCount: 7,
    recordedBy: 'Super Admin (Bulk Payroll Engine)',
    status: 'SETTLED',
    createdAt: '2026-09-30T16:45:00.000Z',
    paidStaff: [
      {
        staffId: 'STF-00',
        employeeId: 'ADM-001',
        name: 'Md. Obaidullah (Super Admin)',
        role: 'SUPER_ADMIN',
        designation: 'Chief Technology Officer & System Owner',
        department: 'Executive Administration & IT',
        parentsName: 'Md. Israfil Sk (Father)',
        bankName: 'HDFC Bank Ltd',
        bankAccountNumber: '50100449102911',
        bankIfsc: 'HDFC0000084',
        gross: 250000,
        pf: 15000,
        pt: 200,
        tds: 12500,
        other: 0,
        totalDeductions: 27700,
        netSalary: 222300,
        subVoucher: 'UTR-SAL-202609-729104-01'
      },
      {
        staffId: 'STF-03',
        employeeId: 'EMP-103',
        name: 'Sunita Verma',
        role: 'PHLEBOTOMIST',
        designation: 'Lead Phlebotomist & Sample Curator',
        department: 'Phlebotomy & Sample Reception',
        parentsName: 'Devendra Prasad Verma (Father)',
        bankName: 'Axis Bank',
        bankAccountNumber: '915010044829104',
        bankIfsc: 'UTIB0000150',
        gross: 42000,
        pf: 2520,
        pt: 200,
        tds: 0,
        other: 0,
        totalDeductions: 2720,
        netSalary: 39280,
        subVoucher: 'UTR-SAL-202609-729104-02'
      }
    ]
  }
];
