import { Patient, TestBooking, LabSettings, DiagnosticReport, DiagnosticTest, TestPackage, Appointment, DiagnosticSample } from '../types';
import { resolveDiagnosticTestItem } from './testUtils';
import { escapeHtml } from './security';

const EXCLUDED_PRINT_INVOICES = new Set([
  'INV-2026-09046',
  'INV-2026-09059',
  'INV-2026-09058',
  'INV-2026-09060'
]);

interface PrintCatalogItem {
  id: string;
  code: string;
  name: string;
  category: string;
  sampleType: string;
  price: number;
  source: string;
}

function buildPatientPrintBillingSummary(
  patient: Patient,
  bookings: TestBooking[],
  tests: DiagnosticTest[],
  packages: TestPackage[] = []
) {
  const patientBookings = bookings.filter(
    b =>
      (b.patientId === patient.id || b.patientRef === patient.refNumber) &&
      !EXCLUDED_PRINT_INVOICES.has(b.invoiceNumber)
  );

  const catalogItemsMap = new Map<string, PrintCatalogItem>();
  const addItem = (idOrName: string, source: string) => {
    const resolved = resolveDiagnosticTestItem(idOrName, tests);
    if (!catalogItemsMap.has(resolved.id)) {
      catalogItemsMap.set(resolved.id, {
        id: resolved.id,
        code: resolved.code,
        name: resolved.name,
        category: resolved.category,
        sampleType: resolved.sampleType,
        price: resolved.price,
        source
      });
    }
  };

  if (patient.selectedTestIds && patient.selectedTestIds.length > 0) {
    patient.selectedTestIds.forEach(id => addItem(id, 'Master Catalog Registration'));
  }

  if (patient.selectedTestNames && patient.selectedTestNames.length > 0) {
    patient.selectedTestNames.forEach(tName => {
      const resolved = resolveDiagnosticTestItem(tName, tests);
      const alreadyHas = Array.from(catalogItemsMap.values()).some(
        item => item.name.trim().toLowerCase() === resolved.name.trim().toLowerCase()
      );
      if (!alreadyHas) {
        addItem(tName, 'Master Catalog Registration');
      }
    });
  }

  // Merge updated tests/packages added during POS Billing encounters
  patientBookings.forEach(b => {
    (b.testIds || []).forEach(tid => {
      const resolved = resolveDiagnosticTestItem(tid, tests);
      const alreadyHas = Array.from(catalogItemsMap.values()).some(
        item => item.id === resolved.id || item.name.trim().toLowerCase() === resolved.name.trim().toLowerCase()
      );
      if (!alreadyHas) {
        addItem(tid, `POS Billing (${b.invoiceNumber})`);
      }
    });
    (b.packageIds || []).forEach(pid => {
      const pkg = packages.find(p => p.id === pid);
      if (pkg && !catalogItemsMap.has(pkg.id)) {
        catalogItemsMap.set(pkg.id, {
          id: pkg.id,
          code: 'PKG',
          name: pkg.name,
          category: 'Health Package',
          sampleType: 'Multiple',
          price: pkg.packagePrice,
          source: `POS Billing (${b.invoiceNumber})`
        });
      }
    });
  });

  const catalogItems = Array.from(catalogItemsMap.values());
  const totalCatalogMoney = catalogItems.reduce((acc, item) => acc + (item.price || 0), 0);
  const totalDiscount = patientBookings.reduce((sum, b) => sum + (b.discountAmount || 0), 0);
  const totalPaidFromBookings = patientBookings.reduce((sum, b) => sum + (b.paidAmount || 0), 0);
  const totalDueFromBookings = patientBookings.reduce((sum, b) => sum + (b.dueAmount || 0), 0);

  const isExplicitlyPaid =
    patient.paymentStatus === 'PAID' && (patient.outstandingBalance || 0) <= 0;
  const bookingsFullySettled =
    patientBookings.length > 0 && totalPaidFromBookings > 0 && totalDueFromBookings === 0;

  const dueBalance =
    (patient.outstandingBalance || 0) > 0
      ? patient.outstandingBalance
      : isExplicitlyPaid || bookingsFullySettled
      ? 0
      : Math.max(0, totalCatalogMoney - totalDiscount - totalPaidFromBookings);

  const totalPaid =
    isExplicitlyPaid && totalPaidFromBookings === 0
      ? Math.max(0, totalCatalogMoney - totalDiscount)
      : totalPaidFromBookings;

  return {
    patientBookings,
    catalogItems,
    totalCatalogMoney,
    totalDiscount,
    totalPaid,
    dueBalance
  };
}

/**
 * Generates an isolated A4 Patient Registration Slip / EHR Card
 * Features full registration details, colored header/footer, demographics, special instructions,
 * and Diagnostic Investigation Master Catalog breakdown with Total Money calculation.
 */
export function generatePatientA4Html(
  patient: Patient,
  settings: LabSettings,
  bookings: TestBooking[] = [],
  tests: DiagnosticTest[] = [],
  packages: TestPackage[] = []
): string {
  const {
    catalogItems,
    totalCatalogMoney,
    totalDiscount,
    dueBalance
  } = buildPatientPrintBillingSummary(patient, bookings, tests, packages);

  return `
    <div style="max-width: 820px; margin: 0 auto; padding: 20px; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; background: #ffffff;">
      
      <!-- Top Decorative Color Accent Strip -->
      <div style="height: 5px; width: 100%; background: linear-gradient(90deg, #1d4ed8 0%, #0d9488 50%, #4338ca 100%); border-radius: 4px; margin-bottom: 12px;"></div>

      <!-- Premium Colored Header -->
      <div style="background: linear-gradient(135deg, #1e3a8a 0%, #1e40af 50%, #0f766e 100%); color: #ffffff; padding: 18px 22px; border-radius: 12px; margin-bottom: 16px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 50px; height: 50px; background: #ffffff; color: #1e3a8a; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 22px; border: 2px solid #2dd4bf; flex-shrink: 0;">
            LC
          </div>
          <div>
            <h1 style="margin: 0; font-size: 22px; font-weight: 900; color: #ffffff; letter-spacing: -0.5px;">${escapeHtml(settings.labName)}</h1>
            <p style="margin: 2px 0 0 0; font-size: 11px; color: #5eead4; font-weight: 600;">${escapeHtml(settings.tagline)}</p>
            <p style="margin: 2px 0 0 0; font-size: 10px; color: #e0e7ff;">${escapeHtml(settings.address)}, ${escapeHtml(settings.cityState)}</p>
            <p style="margin: 2px 0 0 0; font-size: 10px; color: #c7d2fe; font-family: monospace;">Ph: ${escapeHtml(settings.phone)} | Web: ${escapeHtml(settings.website)} | GSTIN: ${escapeHtml(settings.gstin)}</p>
          </div>
        </div>
        <div style="text-align: right;">
          <div style="background: rgba(45, 212, 191, 0.2); border: 1px solid #2dd4bf; color: #ccfbf1; font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 6px; display: inline-block; text-transform: uppercase;">
            NABL ISO 15189:2022 Certified
          </div>
          <p style="margin: 3px 0 0 0; font-size: 10px; color: #e0e7ff; font-family: monospace;">NABL Accr: ${escapeHtml(settings.nablAccreditationNumber)}</p>
          <div style="margin-top: 5px; background: #ffffff; padding: 4px 10px; border-radius: 6px; display: inline-block; text-align: center;">
            <div style="font-family: monospace; font-size: 15px; font-weight: 900; color: #1e3a8a; letter-spacing: 2px;">*${escapeHtml(patient.refNumber)}*</div>
            <span style="font-size: 9px; font-weight: 700; color: #334155; display: block;">${escapeHtml(patient.refNumber)}</span>
          </div>
        </div>
      </div>

      <!-- Card Title & Barcode Overview Banner -->
      <div style="display: flex; justify-content: space-between; align-items: center; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; padding: 12px 16px; margin-bottom: 16px;">
        <div>
          <span style="font-size: 10px; font-weight: 800; color: #1d4ed8; text-transform: uppercase; letter-spacing: 0.5px;">Patient Registration Card & Comprehensive Clinical EHR Dossier</span>
          <h2 style="margin: 2px 0 0 0; font-size: 20px; font-weight: 900; color: #0f172a;">${escapeHtml(patient.name)}</h2>
          ${patient.parentOrSpouseName ? `<span style="font-size: 12px; color: #475569; font-weight: 600;">Parents / Spouse: <strong style="color: #1e40af;">${escapeHtml(patient.parentOrSpouseName)}</strong></span>` : ''}
        </div>
        <div style="text-align: right;">
          <span style="font-size: 11px; color: #1e40af; font-weight: 700;">UHID: <strong style="font-family: monospace;">${escapeHtml(patient.id)}</strong></span><br />
          <span style="font-size: 11px; color: #64748b; font-family: monospace;">Reg Date: ${escapeHtml(new Date(patient.registrationDate).toLocaleDateString())}</span>
        </div>
      </div>

      <!-- Complete Demographics Grid (All Form Details) -->
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px; margin-bottom: 16px;">
        <div>
          <span style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600; display: block;">Age / Gender</span>
          <strong style="font-size: 13px; color: #0f172a;">${escapeHtml(patient.age)} Yrs / ${escapeHtml(patient.gender)}</strong>
        </div>
        <div>
          <span style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600; display: block;">Date of Birth</span>
          <strong style="font-size: 13px; color: #0f172a;">${patient.dob ? escapeHtml(new Date(patient.dob).toLocaleDateString()) : 'Not recorded'}</strong>
        </div>
        <div>
          <span style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600; display: block;">Parents / Spouse</span>
          <strong style="font-size: 13px; color: #0f172a;">${escapeHtml(patient.parentOrSpouseName || 'Not specified')}</strong>
        </div>
        <div>
          <span style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600; display: block;">Blood Group</span>
          <strong style="font-size: 13px; color: #0f172a;">${escapeHtml(patient.bloodGroup || 'Not specified')}</strong>
        </div>

        <div>
          <span style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600; display: block;">Contact Mobile</span>
          <strong style="font-size: 13px; color: #0f172a; font-family: monospace;">+91 ${escapeHtml(patient.mobile)}</strong>
        </div>
        <div>
          <span style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600; display: block;">Alt Mobile</span>
          <span style="font-size: 12px; color: #334155; font-family: monospace;">${patient.altMobile ? '+91 ' + escapeHtml(patient.altMobile) : 'None'}</span>
        </div>
        <div>
          <span style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600; display: block;">Email Address</span>
          <span style="font-size: 12px; color: #334155;">${escapeHtml(patient.email || 'None')}</span>
        </div>
        <div>
          <span style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600; display: block;">Referring Doctor</span>
          <strong style="font-size: 12px; color: #1e40af;">${escapeHtml(patient.referringDoctorName || 'Self / General OPD')}</strong>
        </div>

        <div style="grid-column: span 2;">
          <span style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600; display: block;">Full Residential Address</span>
          <span style="font-size: 12px; color: #334155;">${escapeHtml(patient.address || 'Address not specified')}</span>
        </div>
        <div>
          <span style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600; display: block;">City, District & State</span>
          <span style="font-size: 12px; color: #334155;">${escapeHtml(patient.city || 'N/A')}${patient.district ? ', ' + escapeHtml(patient.district) : ''}${patient.state ? ', ' + escapeHtml(patient.state) : ''}</span>
        </div>
        <div>
          <span style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 600; display: block;">PIN Code & Due Balance</span>
          <span style="font-size: 12px; color: #334155; font-family: monospace;">PIN: ${escapeHtml(patient.pincode || 'N/A')}</span><br />
          <strong style="font-size: 13px; color: ${patient.outstandingBalance > 0 ? '#dc2626' : '#16a34a'}; font-family: monospace;">Due: ₹${patient.outstandingBalance.toFixed(2)}</strong>
        </div>
      </div>

      <!-- Specific Tests / Special Instructions -->
      ${patient.specialInstructions ? `
        <div style="background: #f0fdf4; border: 1px solid #bbf7d0; border-left: 4px solid #16a34a; padding: 10px 14px; border-radius: 8px; margin-bottom: 16px;">
          <strong style="font-size: 11px; color: #15803d; text-transform: uppercase; display: block; margin-bottom: 2px;">Specific Tests / Special Instructions</strong>
          <p style="margin: 0; font-size: 12px; color: #166534; font-weight: 500;">${escapeHtml(patient.specialInstructions)}</p>
        </div>
      ` : ''}

      <!-- Clinical & Medical History -->
      ${patient.medicalHistory ? `
        <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-left: 4px solid #2563eb; padding: 10px 14px; border-radius: 8px; margin-bottom: 16px;">
          <strong style="font-size: 11px; color: #1e40af; text-transform: uppercase; display: block; margin-bottom: 2px;">Clinical & Medical History</strong>
          <p style="margin: 0; font-size: 12px; color: #1e3a8a;">${escapeHtml(patient.medicalHistory)}</p>
        </div>
      ` : ''}

      <!-- Diagnostic Investigation Master Catalog Section & Total Money -->
      <div style="background: #ffffff; border: 1.5px solid #2563eb; border-radius: 10px; padding: 14px 16px; margin-bottom: 16px; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1.5px solid #e2e8f0; padding-bottom: 10px; margin-bottom: 12px;">
          <div>
            <span style="font-size: 10px; font-weight: 800; color: #2563eb; text-transform: uppercase; letter-spacing: 0.5px; display: block;">
              Diagnostic Investigation Master Catalog
            </span>
            <h3 style="margin: 2px 0 0 0; font-size: 14px; font-weight: 900; color: #0f172a;">
              Diagnostic Test & Investigation Catalog
            </h3>
            <span style="font-size: 11px; color: #64748b;">
              Official prescribed investigations with NABL catalog rates & total charges
            </span>
          </div>
          <div style="text-align: right; background: #eff6ff; border: 1.5px solid #bfdbfe; border-radius: 8px; padding: 6px 14px;">
            <span style="font-size: 10px; font-weight: 800; color: #1e40af; text-transform: uppercase; display: block;">
              Total Investigation Catalog Money
            </span>
            <span style="font-size: 19px; font-weight: 900; color: #1d4ed8; font-family: monospace;">
              ₹${totalCatalogMoney.toFixed(2)}
            </span>
          </div>
        </div>

        ${catalogItems.length === 0 ? `
          <div style="padding: 12px; text-align: center; color: #64748b; font-size: 11px; background: #f8fafc; border-radius: 8px; border: 1px dashed #cbd5e1;">
            <span>No diagnostic tests currently selected from the Master Catalog for this patient.</span><br />
            <strong style="color: #0f172a; font-size: 12px; margin-top: 4px; display: inline-block;">Total Money (Catalog Value): ₹0.00</strong>
          </div>
        ` : `
          <table style="width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 12px;">
            <thead>
              <tr style="background: #f1f5f9; border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; text-align: left;">
                <th style="padding: 6px 8px; font-weight: 700; width: 30px;">#</th>
                <th style="padding: 6px 8px; font-weight: 700; width: 85px;">Test Code</th>
                <th style="padding: 6px 8px; font-weight: 700;">Investigation Name (Master Catalog)</th>
                <th style="padding: 6px 8px; font-weight: 700;">Discipline / Dept</th>
                <th style="padding: 6px 8px; font-weight: 700;">Specimen</th>
                <th style="padding: 6px 8px; font-weight: 700; text-align: right; width: 120px;">Catalog Price (₹)</th>
              </tr>
            </thead>
            <tbody>
              ${catalogItems.map((item, idx) => `
                <tr style="border-bottom: 1px solid #e2e8f0; background: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
                  <td style="padding: 6px 8px; color: #64748b;">${idx + 1}</td>
                  <td style="padding: 6px 8px; font-family: monospace; font-weight: 700; color: #2563eb;">${escapeHtml(item.code)}</td>
                  <td style="padding: 6px 8px; font-weight: 700; color: #0f172a;">${escapeHtml(item.name)}</td>
                  <td style="padding: 6px 8px; color: #475569;">${escapeHtml(item.category)}</td>
                  <td style="padding: 6px 8px; color: #475569;">${escapeHtml(item.sampleType)}</td>
                  <td style="padding: 6px 8px; text-align: right; font-family: monospace; font-weight: 700; color: #0f172a;">₹${item.price.toFixed(2)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>

          <!-- Financial Summary: Total Money on the basis of Diagnostic Investigation Master Catalog -->
          <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 11px;">
            <div>
              <span style="color: #64748b;">Total Investigations Selected: <strong>${catalogItems.length} test(s)</strong></span>
            </div>
            <div style="display: flex; gap: 14px; align-items: center; font-family: monospace;">
              <div>
                <span style="color: #64748b; font-size: 10px; display: block; text-transform: uppercase;">Gross Catalog Value:</span>
                <strong style="color: #0f172a; font-size: 13px;">₹${totalCatalogMoney.toFixed(2)}</strong>
              </div>
              ${totalDiscount > 0 ? `
                <div>
                  <span style="color: #16a34a; font-size: 10px; display: block; text-transform: uppercase;">Discount:</span>
                  <strong style="color: #16a34a; font-size: 13px;">-₹${totalDiscount.toFixed(2)}</strong>
                </div>
              ` : ''}
              <div>
                <span style="color: ${dueBalance > 0 ? '#dc2626' : '#64748b'}; font-size: 10px; display: block; text-transform: uppercase; font-weight: 700;">Balance Due:</span>
                <strong style="color: ${dueBalance > 0 ? '#dc2626' : '#059669'}; font-size: 14px; font-weight: 900;">₹${dueBalance.toFixed(2)}</strong>
              </div>
            </div>
          </div>
        `}
      </div>

      <!-- Premium Colored Footer -->
      <div style="margin-top: 18px;">
        <div style="height: 4px; width: 100%; background: linear-gradient(90deg, #1d4ed8 0%, #0d9488 50%, #4338ca 100%); border-radius: 4px; margin-bottom: 10px;"></div>
        <div style="background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%); color: #e2e8f0; padding: 14px 18px; border-radius: 10px; display: flex; justify-content: space-between; align-items: center; font-size: 10px;">
          <div>
            <span style="color: #2dd4bf; font-weight: 700; font-size: 11px;">Patient Online Diagnostic Portal:</span> <strong style="color: #ffffff;">${escapeHtml(settings.website || 'http://10.251.9.231:5173/reports')}</strong><br />
            <span style="color: #94a3b8;">Login via Reference No: <strong style="color: #ffffff;">${escapeHtml(patient.refNumber)}</strong> or Mobile: <strong style="color: #ffffff;">+91 ${escapeHtml(patient.mobile)}</strong></span>
          </div>
          <div style="text-align: right;">
            <span style="color: #94a3b8;">Printed: ${new Date().toLocaleString()}</span><br />
            <strong style="color: #38bdf8; font-size: 10px;">Official Patient Registration & EHR Dossier • Indian DPDP & NABL Compliant</strong>
          </div>
        </div>
      </div>
    </div>
  `;
}

/**
 * Generates an isolated 88mm Thermal POS Slip for Patient Registration / Receipt
 */
export function generatePatientThermal88mmHtml(
  patient: Patient,
  settings: LabSettings,
  bookings: TestBooking[] = [],
  tests: DiagnosticTest[] = [],
  packages: TestPackage[] = []
): string {
  const {
    patientBookings,
    catalogItems: thermalItems,
    totalCatalogMoney,
    totalPaid,
    dueBalance
  } = buildPatientPrintBillingSummary(patient, bookings, tests, packages);

  return `
    <div style="width: 76mm; margin: 0 auto; padding: 4px; font-family: 'Courier New', Courier, monospace; font-size: 11px; line-height: 1.3; color: #000;">
      <div class="thermal-title" style="font-size: 14px; font-weight: 900; text-align: center; text-transform: uppercase;">
        ${escapeHtml(settings.labName)}
      </div>
      <div class="thermal-subtitle" style="font-size: 10px; text-align: center; margin-bottom: 4px;">
        ${escapeHtml(settings.tagline)}<br />
        Ph: ${escapeHtml(settings.phone)} | NABL: ${escapeHtml(settings.nablAccreditationNumber)}
      </div>

      <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>
      
      <div style="text-align: center; font-weight: bold; font-size: 12px; margin-bottom: 4px;">
        PATIENT REGISTRATION SLIP
      </div>

      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>DATE:</span>
        <span>${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>REF NO:</span>
        <span style="font-weight: bold; font-size: 13px;">${escapeHtml(patient.refNumber)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>UHID:</span>
        <span>${escapeHtml(patient.id)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>NAME:</span>
        <span style="font-weight: bold;">${escapeHtml(patient.name.toUpperCase())}</span>
      </div>
      ${patient.parentOrSpouseName ? `
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>PARENT/SPOUSE:</span>
        <span>${escapeHtml(patient.parentOrSpouseName.toUpperCase())}</span>
      </div>
      ` : ''}
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>AGE/GENDER:</span>
        <span>${escapeHtml(patient.age)}Y / ${escapeHtml(patient.gender.toUpperCase())}</span>
      </div>
      ${patient.dob ? `
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>DOB:</span>
        <span>${escapeHtml(patient.dob)}</span>
      </div>
      ` : ''}
      ${patient.bloodGroup ? `
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>BLOOD GRP:</span>
        <span>${escapeHtml(patient.bloodGroup)}</span>
      </div>
      ` : ''}
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>MOBILE:</span>
        <span>+91 ${escapeHtml(patient.mobile)}</span>
      </div>
      ${patient.altMobile ? `
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>ALT MOBILE:</span>
        <span>+91 ${escapeHtml(patient.altMobile)}</span>
      </div>
      ` : ''}
      ${patient.city ? `
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>CITY/LOC:</span>
        <span>${escapeHtml(patient.city)}${patient.pincode ? ' - ' + escapeHtml(patient.pincode) : ''}</span>
      </div>
      ` : ''}
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>REF BY:</span>
        <span>${escapeHtml(patient.referringDoctorName || 'DIRECT')}</span>
      </div>

      ${patient.specialInstructions ? `
      <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>
      <div style="font-size: 10px;">
        <strong>INSTRUCTIONS:</strong> ${escapeHtml(patient.specialInstructions)}
      </div>
      ` : ''}

      <!-- Diagnostic Investigation Master Catalog Breakdown -->
      <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>
      <div style="text-align: center; font-weight: 900; font-size: 11px;">
        DIAGNOSTIC TEST CATALOG CHARGES
      </div>
      <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 2px 0;"></div>
      <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 10px; margin-bottom: 2px;">
        <span>INVESTIGATION</span>
        <span>RATE (RS)</span>
      </div>
      ${thermalItems.length === 0 ? `
        <div style="font-size: 9px; text-align: center; color: #555;">No diagnostic tests prescribed</div>
      ` : thermalItems.map(item => `
        <div style="display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 1px;">
          <span>${escapeHtml(item.name)}</span>
          <span>Rs. ${item.price.toFixed(2)}</span>
        </div>
      `).join('')}
      <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 3px 0;"></div>
      <div class="thermal-row" style="display: flex; justify-content: space-between; font-weight: 900; font-size: 12px;">
        <span>TOTAL MONEY (CATALOG):</span>
        <span>Rs. ${totalCatalogMoney.toFixed(2)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between; font-size: 11px;">
        <span>AMOUNT PAID:</span>
        <span>Rs. ${totalPaid.toFixed(2)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between; font-weight: bold; font-size: 11px;">
        <span>BALANCE DUE:</span>
        <span>Rs. ${dueBalance.toFixed(2)}</span>
      </div>

      <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>

      ${patientBookings.length > 0 ? `
        <div style="font-weight: bold; margin-bottom: 2px;">RECENT BOOKINGS:</div>
        ${patientBookings.slice(0, 3).map(b => `
          <div style="font-size: 10px; margin-bottom: 3px;">
            <div style="display: flex; justify-content: space-between;">
              <span>${escapeHtml(b.invoiceNumber)}</span>
              <span>Rs. ${b.netPayable}</span>
            </div>
            <div style="color: #333;">${escapeHtml(b.testIds.map(tid => resolveDiagnosticTestItem(tid, tests).name).join(', '))}</div>
          </div>
        `).join('')}
        <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>
      ` : ''}

      <div class="thermal-double-divider" style="border-top: 2px solid #000; margin: 6px 0;"></div>

      <div style="text-align: center; font-size: 10px; margin-top: 4px;">
        DOWNLOAD YOUR LAB REPORTS:<br />
        <span style="font-weight: bold;">http://10.251.9.231:5173/reports</span><br />
        Enter Ref No: <strong>${escapeHtml(patient.refNumber)}</strong><br />
        *** Thank You ***
      </div>
    </div>
  `;
}

/**
 * Generates an isolated A4 Diagnostic Invoice / Bill Receipt
 */
export function generateInvoiceA4Html(booking: TestBooking, patient: Patient, settings: LabSettings, tests: DiagnosticTest[] = []): string {
  const catalogItemsMap = new Map<string, { id: string; code: string; name: string; department: string; specimen: string; price: number }>();

  // 1. Resolve from booking.testIds
  if (booking.testIds && booking.testIds.length > 0) {
    booking.testIds.forEach(id => {
      const resolved = resolveDiagnosticTestItem(id, tests);
      if (!catalogItemsMap.has(resolved.id)) {
        catalogItemsMap.set(resolved.id, {
          id: resolved.id,
          code: resolved.code,
          name: resolved.name,
          department: resolved.category || 'General Pathology',
          specimen: resolved.sampleType || 'Blood / Serum Specimen',
          price: resolved.price > 0 || resolved.isCustom
            ? resolved.price
            : booking.netPayable / Math.max(1, booking.testIds.length)
        });
      }
    });
  }

  // 2. Fallback to patient.selectedTestIds
  if (catalogItemsMap.size === 0 && patient.selectedTestIds && patient.selectedTestIds.length > 0) {
    patient.selectedTestIds.forEach((id: string) => {
      const resolved = resolveDiagnosticTestItem(id, tests);
      if (!catalogItemsMap.has(resolved.id)) {
        catalogItemsMap.set(resolved.id, {
          id: resolved.id,
          code: resolved.code,
          name: resolved.name,
          department: resolved.category || 'General Pathology',
          specimen: resolved.sampleType || 'Blood / Serum Specimen',
          price: resolved.price
        });
      }
    });
  }

  // 3. Fallback to patient.selectedTestNames
  if (catalogItemsMap.size === 0 && patient.selectedTestNames && patient.selectedTestNames.length > 0) {
    patient.selectedTestNames.forEach(tName => {
      const resolved = resolveDiagnosticTestItem(tName, tests);
      if (!catalogItemsMap.has(resolved.id)) {
        catalogItemsMap.set(resolved.id, {
          id: resolved.id,
          code: resolved.code,
          name: resolved.name,
          department: resolved.category || 'General Pathology',
          specimen: resolved.sampleType || 'Blood / Serum Specimen',
          price: resolved.price
        });
      }
    });
  }

  // 4. Fallback if still empty: match by booking amount or use primary tests
  if (catalogItemsMap.size === 0) {
    const matchedTest = tests.find(t => t.price === booking.netPayable || t.price === booking.totalAmount);
    if (matchedTest) {
      catalogItemsMap.set(matchedTest.id, {
        id: matchedTest.id,
        code: matchedTest.code,
        name: matchedTest.name,
        department: matchedTest.department || matchedTest.category || 'General Pathology',
        specimen: matchedTest.sampleType || 'Blood / Serum Specimen',
        price: matchedTest.price
      });
    } else {
      const defaultTest = tests[0];
      catalogItemsMap.set('DEFAULT-1', {
        id: defaultTest?.id || 'TEST-CBC',
        code: defaultTest?.code || 'HEM-001',
        name: defaultTest?.name || 'Complete Blood Count (CBC) with ESR',
        department: defaultTest?.department || 'Hematology',
        specimen: defaultTest?.sampleType || 'EDTA Blood',
        price: booking.netPayable || defaultTest?.price || 200
      });
    }
  }

  const catalogItems = Array.from(catalogItemsMap.values());
  const totalCatalogMoney = catalogItems.reduce((acc, item) => acc + (item.price || 0), 0);
  const totalDiscount = booking.discountAmount || 0;
  const dueBalance = booking.dueAmount || 0;

  return `
    <div style="max-width: 820px; margin: 0 auto; padding: 24px; font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; background: #ffffff;">
      <!-- Header -->
      <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #2563eb; padding-bottom: 14px; margin-bottom: 18px;">
        <div style="display: flex; align-items: center; gap: 14px;">
          <div style="width: 48px; height: 48px; background: #1e3a8a; color: #ffffff; border-radius: 10px; display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 20px; border: 2px solid #2dd4bf; flex-shrink: 0;">
            LC
          </div>
          <div>
            <h1 style="margin: 0; font-size: 22px; font-weight: 900; color: #1e3a8a; letter-spacing: -0.5px;">${escapeHtml(settings.labName)}</h1>
            <p style="margin: 2px 0; font-size: 11px; color: #0284c7; font-weight: 600;">${escapeHtml(settings.tagline)}</p>
            <p style="margin: 2px 0; font-size: 10px; color: #64748b;">${escapeHtml(settings.address)}, ${escapeHtml(settings.cityState)}</p>
            <p style="margin: 2px 0; font-size: 10px; color: #64748b; font-family: monospace;">Phone: ${escapeHtml(settings.phone)} | GSTIN: ${escapeHtml(settings.gstin)}</p>
          </div>
        </div>
        <div style="text-align: right;">
          <div style="background: #1e3a8a; color: white; padding: 5px 12px; font-weight: 800; font-size: 13px; border-radius: 6px; display: inline-block; letter-spacing: 0.5px;">
            TAX INVOICE / RECEIPT
          </div>
          <p style="margin: 5px 0 0; font-size: 14px; font-weight: 900; font-family: monospace; color: #1e3a8a;">${escapeHtml(booking.invoiceNumber)}</p>
          <p style="margin: 2px 0; font-size: 11px; color: #64748b;">Date: ${escapeHtml(new Date(booking.bookingDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }))} ${escapeHtml(new Date(booking.bookingDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))}</p>
        </div>
      </div>

      <!-- Patient & Booking Meta -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; font-size: 12px;">
        <div>
          <span style="font-size: 10px; color: #1e40af; text-transform: uppercase; font-weight: 700; letter-spacing: 0.5px;">Patient Demographics</span>
          <div style="font-size: 15px; font-weight: 900; color: #0f172a; margin-top: 2px;">${escapeHtml(patient.name)}</div>
          <div style="color: #475569; margin-top: 3px;">Age / Gender: <strong style="color: #0f172a;">${escapeHtml(patient.age)} Yrs / ${escapeHtml(patient.gender)}</strong></div>
          <div style="color: #475569; margin-top: 2px;">Contact Mobile: <strong style="color: #0f172a; font-family: monospace;">+91 ${escapeHtml(patient.mobile)}</strong></div>
          <div style="color: #475569; margin-top: 2px;">Patient Ref / ID: <strong style="font-family: monospace; color: #2563eb;">${escapeHtml(patient.refNumber)}</strong> <span style="color: #94a3b8;">(${escapeHtml(patient.id)})</span></div>
        </div>
        <div>
          <span style="font-size: 10px; color: #1e40af; text-transform: uppercase; font-weight: 700; letter-spacing: 0.5px;">Clinical &amp; Payment Reconciliation</span>
          <div style="margin-top: 3px; color: #475569;">Referring Doctor: <strong style="color: #0f172a;">${escapeHtml(booking.referringDoctorName || patient.referringDoctorName || 'Self / General OPD')}</strong></div>
          <div style="margin-top: 2px; color: #475569;">Payment Method: <strong style="color: #0f172a;">${escapeHtml(booking.paymentMethod)}</strong></div>
          <div style="margin-top: 2px; color: #475569;">Payment Settlement: <strong style="color: ${booking.dueAmount <= 0 ? '#15803d' : '#b45309'}; font-weight: 700;">${booking.dueAmount <= 0 ? 'Fully Paid' : booking.paidAmount > 0 ? 'Partially Paid' : 'Payment Due'}</strong></div>
          <div style="margin-top: 2px; color: #475569;">Specimen Status: <strong style="color: #0f172a;">${escapeHtml(booking.status)}</strong></div>
        </div>
      </div>

      <!-- Diagnostic Test & Investigation Catalog Section (User Requested) -->
      <div style="border: 1px solid #cbd5e1; border-radius: 10px; padding: 14px 16px; margin-bottom: 20px; background: #ffffff;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px;">
          <div>
            <span style="font-size: 10px; font-weight: 800; color: #1e40af; text-transform: uppercase; letter-spacing: 0.5px; background: #eff6ff; padding: 2px 8px; border-radius: 4px; border: 1px solid #bfdbfe;">
              Diagnostic Investigation Master Catalog
            </span>
            <h3 style="margin: 4px 0 0 0; font-size: 15px; font-weight: 800; color: #0f172a;">
              Diagnostic Test &amp; Investigation Catalog
            </h3>
            <p style="margin: 2px 0 0 0; font-size: 11px; color: #64748b;">
              Official prescribed investigations with NABL catalog rates &amp; total charges
            </p>
          </div>
          <div style="text-align: right; background: #eff6ff; border: 1px solid #bfdbfe; padding: 6px 14px; border-radius: 8px;">
            <span style="font-size: 10px; color: #1e40af; font-weight: 700; text-transform: uppercase; display: block; letter-spacing: 0.5px;">
              Total Investigation Catalog Money
            </span>
            <span style="font-size: 18px; font-weight: 900; color: #1d4ed8; font-family: monospace;">
              ₹${totalCatalogMoney.toFixed(2)}
            </span>
          </div>
        </div>

        <table style="width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 12px;">
          <thead>
            <tr style="background: #f8fafc; border-top: 1px solid #cbd5e1; border-bottom: 2px solid #94a3b8; text-align: left;">
              <th style="padding: 8px 10px; width: 35px; color: #475569; font-weight: 700;">#</th>
              <th style="padding: 8px 10px; width: 90px; color: #475569; font-weight: 700;">Test Code</th>
              <th style="padding: 8px 10px; color: #0f172a; font-weight: 800;">Investigation Name (Master Catalog)</th>
              <th style="padding: 8px 10px; color: #475569; font-weight: 700;">Discipline / Dept</th>
              <th style="padding: 8px 10px; color: #475569; font-weight: 700;">Specimen</th>
              <th style="padding: 8px 10px; text-align: right; color: #0f172a; font-weight: 800; width: 110px;">Catalog Price (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${catalogItems.map((item, idx) => `
              <tr style="border-bottom: 1px solid #e2e8f0; background: ${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
                <td style="padding: 8px 10px; color: #64748b; font-family: monospace;">${idx + 1}</td>
                <td style="padding: 8px 10px; font-family: monospace; font-weight: 700; color: #2563eb;">${escapeHtml(item.code)}</td>
                <td style="padding: 8px 10px; font-weight: 700; color: #0f172a;">${escapeHtml(item.name)}</td>
                <td style="padding: 8px 10px; color: #64748b;">${escapeHtml(item.department)}</td>
                <td style="padding: 8px 10px; color: #64748b;">${escapeHtml(item.specimen)}</td>
                <td style="padding: 8px 10px; text-align: right; font-family: monospace; font-weight: 700; color: #0f172a;">₹${item.price.toFixed(2)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <!-- Financial Summary Bar -->
        <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 14px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 8px; font-size: 11px;">
          <div>
            <span style="color: #64748b;">Total Investigations Selected: <strong>${catalogItems.length} test(s)</strong></span>
          </div>
          <div style="display: flex; gap: 14px; align-items: center; font-family: monospace;">
            <div>
              <span style="color: #64748b; font-size: 10px; display: block; text-transform: uppercase;">Gross Catalog Value:</span>
              <strong style="color: #0f172a; font-size: 13px;">₹${totalCatalogMoney.toFixed(2)}</strong>
            </div>
            ${totalDiscount > 0 ? `
              <div>
                <span style="color: #16a34a; font-size: 10px; display: block; text-transform: uppercase;">Discount:</span>
                <strong style="color: #16a34a; font-size: 13px;">-₹${totalDiscount.toFixed(2)}</strong>
              </div>
            ` : ''}
            <div>
              <span style="color: ${dueBalance > 0 ? '#dc2626' : '#64748b'}; font-size: 10px; display: block; text-transform: uppercase; font-weight: 700;">Balance Due:</span>
              <strong style="color: ${dueBalance > 0 ? '#dc2626' : '#059669'}; font-size: 14px; font-weight: 900;">₹${dueBalance.toFixed(2)}</strong>
            </div>
          </div>
        </div>
      </div>

      <!-- Financial Totals Settlement Box -->
      <div style="display: flex; justify-content: flex-end; margin-bottom: 24px;">
        <div style="width: 320px; font-size: 12px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 12px 16px;">
          <div style="display: flex; justify-content: space-between; padding: 4px 0; color: #475569;">
            <span>Subtotal Catalog Value:</span>
            <span style="font-family: monospace; font-weight: 600;">₹${booking.totalAmount.toFixed(2)}</span>
          </div>
          ${booking.discountAmount > 0 ? `
            <div style="display: flex; justify-content: space-between; padding: 4px 0; color: #16a34a;">
              <span>Discount Applied:</span>
              <span style="font-family: monospace; font-weight: 600;">-₹${booking.discountAmount.toFixed(2)}</span>
            </div>
          ` : ''}
          <div style="display: flex; justify-content: space-between; padding: 6px 0; border-top: 2px solid #0f172a; font-weight: 800; font-size: 14px; color: #0f172a;">
            <span>Net Payable:</span>
            <span style="font-family: monospace; color: #1d4ed8;">₹${booking.netPayable.toFixed(2)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 4px 0; color: #059669; font-weight: 700;">
            <span>Paid Amount (${escapeHtml(booking.paymentMethod)}):</span>
            <span style="font-family: monospace;">₹${booking.paidAmount.toFixed(2)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; padding: 4px 0; font-weight: 800; color: ${booking.dueAmount > 0 ? '#dc2626' : '#64748b'}; border-top: 1px dashed #cbd5e1;">
            <span>Balance Due:</span>
            <span style="font-family: monospace; color: ${booking.dueAmount > 0 ? '#dc2626' : '#059669'};">₹${booking.dueAmount.toFixed(2)}</span>
          </div>
        </div>
      </div>

      <!-- Footer & Instructions -->
      <div style="border-top: 1px solid #cbd5e1; padding-top: 14px; display: flex; justify-content: space-between; font-size: 10px; color: #64748b;">
        <div>
          <span>1. Please quote Reference Number <strong>${escapeHtml(patient.refNumber)}</strong> or Invoice <strong>${escapeHtml(booking.invoiceNumber)}</strong> to collect reports.</span><br />
          <span>2. Access &amp; download reports online at <strong>${escapeHtml(settings.website || 'http://10.251.9.231:5173/reports')}</strong>.</span>
        </div>
        <div style="text-align: right;">
          <div style="height: 35px;"></div>
          <span style="border-top: 1px solid #94a3b8; padding-top: 4px; display: inline-block;">Authorized Signatory / Cashier</span>
        </div>
      </div>
    </div>
  `;
}

/**
 * Generates an isolated 88mm Thermal POS Slip for Billing / Invoices
 */
export function generateInvoiceThermal88mmHtml(booking: TestBooking, patient: Patient, settings: LabSettings, tests: DiagnosticTest[] = []): string {
  const resolvedTests = booking.testIds.map(id => {
    const resolved = resolveDiagnosticTestItem(id, tests);
    return {
      id: resolved.id,
      name: resolved.name,
      price:
        resolved.price > 0 || resolved.isCustom
          ? resolved.price
          : booking.netPayable / Math.max(1, booking.testIds.length)
    };
  });

  return `
    <div style="width: 76mm; margin: 0 auto; padding: 4px; font-family: 'Courier New', Courier, monospace; font-size: 11px; line-height: 1.3; color: #000;">
      <div class="thermal-title" style="font-size: 14px; font-weight: 900; text-align: center; text-transform: uppercase;">
        ${escapeHtml(settings.labName)}
      </div>
      <div class="thermal-subtitle" style="font-size: 10px; text-align: center; margin-bottom: 4px;">
        ${escapeHtml(settings.tagline)}<br />
        Ph: ${escapeHtml(settings.phone)} | GST: ${escapeHtml(settings.gstin)}
      </div>

      <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>
      
      <div style="text-align: center; font-weight: bold; font-size: 12px; margin-bottom: 4px;">
        DIAGNOSTIC BILL / CASH RECEIPT
      </div>

      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>BILL NO:</span>
        <span style="font-weight: bold;">${escapeHtml(booking.invoiceNumber)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>DATE:</span>
        <span>${escapeHtml(new Date(booking.bookingDate).toLocaleDateString())} ${escapeHtml(new Date(booking.bookingDate).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>REF NO:</span>
        <span style="font-weight: bold;">${escapeHtml(patient.refNumber)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>PATIENT:</span>
        <span style="font-weight: bold;">${escapeHtml(patient.name.toUpperCase())}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>AGE/SEX:</span>
        <span>${escapeHtml(patient.age)}Y / ${escapeHtml(patient.gender.toUpperCase())}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>PHONE:</span>
        <span>+91 ${escapeHtml(patient.mobile)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>REF DOC:</span>
        <span>${escapeHtml(booking.referringDoctorName || patient.referringDoctorName || 'DIRECT')}</span>
      </div>

      <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>

      <div style="font-weight: bold; display: flex; justify-content: space-between; margin-bottom: 2px;">
        <span>TEST DESCRIPTION</span>
        <span>AMOUNT</span>
      </div>
      ${resolvedTests.map(t => `
        <div style="display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 2px;">
          <span>${escapeHtml(t.name)}</span>
          <span>${t.price.toFixed(2)}</span>
        </div>
      `).join('')}

      <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>

      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>TOTAL AMOUNT:</span>
        <span>Rs. ${booking.totalAmount.toFixed(2)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>DISCOUNT:</span>
        <span>Rs. ${booking.discountAmount.toFixed(2)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between; font-weight: bold; font-size: 12px;">
        <span>NET PAYABLE:</span>
        <span>Rs. ${booking.netPayable.toFixed(2)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between; font-weight: bold;">
        <span>PAID (${escapeHtml(booking.paymentMethod)}):</span>
        <span>Rs. ${booking.paidAmount.toFixed(2)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between; font-weight: bold;">
        <span>BALANCE DUE:</span>
        <span>Rs. ${booking.dueAmount.toFixed(2)}</span>
      </div>

      <div class="thermal-double-divider" style="border-top: 2px solid #000; margin: 6px 0;"></div>

      <div style="text-align: center; font-size: 10px; margin-top: 4px;">
        GET REPORTS ONLINE:<br />
        <span style="font-weight: bold;">http://10.251.9.231:5173/reports</span><br />
        Ref: <strong>${escapeHtml(patient.refNumber)}</strong> | Mobile: <strong>${escapeHtml(patient.mobile)}</strong><br />
        *** Thank You For Choosing Us ***
      </div>
    </div>
  `;
}

/**
 * Generates an exact barcode sticker card HTML matching the on-screen preview card
 * with real SVG barcode rendering so bars always appear when printed.
 */
function generateBarcodeSvgMarkup(value: string, width = 200, height = 40): string {
  const list: { width: number; isBlack: boolean }[] = [];
  list.push({ width: 2, isBlack: true });
  list.push({ width: 1, isBlack: false });
  list.push({ width: 2, isBlack: true });

  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    const b1 = (code % 3) + 1;
    const b2 = ((code >> 1) % 2) + 1;
    const b3 = ((code >> 2) % 3) + 1;
    const b4 = ((code >> 3) % 2) + 1;

    list.push({ width: b1, isBlack: true });
    list.push({ width: b2, isBlack: false });
    list.push({ width: b3, isBlack: true });
    list.push({ width: b4, isBlack: false });
  }

  list.push({ width: 3, isBlack: true });
  list.push({ width: 1, isBlack: false });
  list.push({ width: 2, isBlack: true });

  let currentX = 0;
  let rects = '';
  for (let idx = 0; idx < list.length; idx++) {
    const bar = list[idx];
    const x = currentX;
    currentX += bar.width * 0.9;
    if (bar.isBlack) {
      rects += `<rect x="${x}" y="0" width="${bar.width * 0.8}" height="32" fill="#0f172a" />`;
    }
  }

  return `
    <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; margin: 4px 0;">
      <svg width="${width}" height="${height}" viewBox="0 0 100 36" preserveAspectRatio="none" style="display: block; width: ${width}px; height: ${height}px; max-width: 100%;">
        <rect width="100%" height="100%" fill="white" />
        <g transform="translate(4, 2)">
          ${rects}
        </g>
      </svg>
      <span style="font-family: monospace; font-size: 11px; font-weight: 700; letter-spacing: 2px; color: #334155; margin-top: 2px;">
        *${escapeHtml(value)}*
      </span>
    </div>
  `;
}

export function generateSampleAccessionCardOnlyHtml(
  sample: {
    barcode: string;
    patientName: string;
    patientRef?: string;
    patientId?: string;
    containerType: string;
    testNames: string[];
  },
  settings: LabSettings,
  isThermal: boolean = false
): string {
  const barcodeSvg = generateBarcodeSvgMarkup(sample.barcode, 200, 42);

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <meta http-equiv="Content-Security-Policy" content="default-src 'self' 'unsafe-inline' data: blob:; script-src 'none'; object-src 'none';" />
        <title>Barcode-${escapeHtml(sample.barcode)}</title>
        <style>
          @page {
            size: ${isThermal ? '80mm auto' : 'auto'};
            margin: ${isThermal ? '2mm 3mm' : '8mm'};
          }
          * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body {
            margin: 0;
            padding: ${isThermal ? '2mm' : '10px'};
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            background: #ffffff;
            display: flex;
            justify-content: ${isThermal ? 'flex-start' : 'center'};
            align-items: flex-start;
          }
          .specimen-card {
            width: ${isThermal ? '74mm' : '360px'};
            max-width: 100%;
            border: 2px dashed #94a3b8;
            border-radius: 12px;
            padding: 14px 16px;
            background: #f8fafc;
            color: #0f172a;
            box-sizing: border-box;
          }
          .top-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-size: 11px;
            color: #64748b;
            font-weight: 600;
            margin-bottom: 4px;
          }
          .patient-title {
            font-weight: 800;
            color: #0f172a;
            font-size: 14px;
            line-height: 1.2;
            margin-bottom: 2px;
          }
          .ref-id-row {
            font-size: 11px;
            color: #475569;
            font-family: monospace;
            margin-bottom: 6px;
          }
          .barcode-container {
            display: flex;
            justify-content: center;
            margin: 6px 0;
          }
          .tests-list {
            font-size: 10px;
            color: #64748b;
            margin-top: 4px;
            line-height: 1.35;
            word-break: break-word;
          }
        </style>
      </head>
      <body>
        <div class="specimen-card">
          <div class="top-row">
            <span>${escapeHtml(settings.labName)}</span>
            <span>${escapeHtml(sample.containerType)}</span>
          </div>
          <div class="patient-title">
            ${escapeHtml(sample.patientName)}
          </div>
          <div class="ref-id-row">
            Ref: ${escapeHtml(sample.patientRef || '')} • ID: ${escapeHtml(sample.patientId || '')}
          </div>
          <div class="barcode-container">
            ${barcodeSvg}
          </div>
          <div class="tests-list">
            ${escapeHtml(sample.testNames.join(', '))}
          </div>
        </div>
      </body>
    </html>
  `;
}

/**
 * Generates an isolated 88mm Thermal POS Slip for Vacutainer Barcode Label
 */
export function generateBarcodeLabelThermalHtml(
  barcodeData: {
    barcode: string;
    patientName: string;
    patientRef: string;
    containerType: string;
    testNames: string[];
    collectedAt?: string;
  },
  settings: LabSettings
): string {
  return `
    <div style="width: 76mm; margin: 0 auto; padding: 4px; font-family: 'Courier New', Courier, monospace; font-size: 11px; line-height: 1.3; color: #000; text-align: center;">
      <div style="font-size: 13px; font-weight: 900; text-transform: uppercase;">${escapeHtml(settings.labName)}</div>
      <div style="font-size: 9px; margin-bottom: 3px;">SAMPLE SPECIMEN VACUTAINER</div>
      <div style="border-top: 1px dashed #000; margin: 3px 0;"></div>
      <div style="display: flex; justify-content: space-between; font-size: 10px; font-weight: bold; margin-bottom: 2px;">
        <span>TYPE: ${escapeHtml(barcodeData.containerType.toUpperCase())}</span>
        <span>${barcodeData.collectedAt ? new Date(barcodeData.collectedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
      <div style="text-align: left; margin: 2px 0;">
        <div style="font-size: 12px; font-weight: 900;">${escapeHtml(barcodeData.patientName.toUpperCase())}</div>
        <div style="font-size: 10px;">REF: <span style="font-weight: bold;">${escapeHtml(barcodeData.patientRef)}</span></div>
      </div>
      <div style="border: 1px solid #000; padding: 6px; margin: 4px 0; background: #fff;">
        <div style="font-size: 20px; font-weight: 900; letter-spacing: 3px; font-family: monospace;">*${escapeHtml(barcodeData.barcode)}*</div>
        <div style="font-size: 10px; font-weight: bold; font-family: monospace; margin-top: 2px;">BARCODE: ${escapeHtml(barcodeData.barcode)}</div>
      </div>
      <div style="text-align: left; font-size: 9px; margin-top: 2px;">
        <strong>TESTS:</strong> ${escapeHtml(barcodeData.testNames.join(', '))}
      </div>
      <div style="border-top: 1px dashed #000; margin: 3px 0;"></div>
      <div style="font-size: 8px;">Keep Refrigerated (2-8°C) • Laboratory Tracking</div>
    </div>
  `;
}

/**
 * Generates an isolated 88mm Thermal POS Slip for Diagnostic Report Summary
 */
export function generateReportSummaryThermal88mmHtml(report: DiagnosticReport, settings: LabSettings): string {
  return `
    <div style="width: 76mm; margin: 0 auto; padding: 4px; font-family: 'Courier New', Courier, monospace; font-size: 11px; line-height: 1.3; color: #000;">
      <div style="font-size: 13px; font-weight: 900; text-align: center; text-transform: uppercase;">
        ${escapeHtml(settings.labName)}
      </div>
      <div style="font-size: 10px; text-align: center;">
        ${escapeHtml(settings.tagline)}<br />
        Accredited ISO 15189:2022 • Ph: ${escapeHtml(settings.phone)}
      </div>
      <div style="border-top: 1px dashed #000; margin: 4px 0;"></div>
      <div style="text-align: center; font-weight: bold; font-size: 12px;">DIAGNOSTIC TEST SUMMARY</div>
      <div style="border-top: 1px dashed #000; margin: 4px 0;"></div>

      <div style="display: flex; justify-content: space-between;"><span>REP NO:</span><span style="font-weight: bold;">${escapeHtml(report.reportNumber)}</span></div>
      <div style="display: flex; justify-content: space-between;"><span>DATE:</span><span>${escapeHtml(new Date(report.sampleCollectionDate).toLocaleDateString())}</span></div>
      <div style="display: flex; justify-content: space-between;"><span>PATIENT:</span><span style="font-weight: bold;">${escapeHtml(report.patientName.toUpperCase())}</span></div>
      <div style="display: flex; justify-content: space-between;"><span>REF NO:</span><span style="font-weight: bold;">${escapeHtml(report.patientRef)}</span></div>
      <div style="display: flex; justify-content: space-between;"><span>STATUS:</span><span style="font-weight: bold;">${escapeHtml(report.status)}</span></div>

      <div style="border-top: 1px dashed #000; margin: 4px 0;"></div>
      <div style="font-weight: bold; font-size: 10px; display: flex; justify-content: space-between;">
        <span>PARAMETER</span>
        <span>RESULT (UNIT)</span>
      </div>
      <div style="border-top: 1px dashed #000; margin: 2px 0;"></div>

      ${report.testGroups.map(grp => `
        <div style="font-weight: bold; font-size: 10px; margin-top: 3px; text-decoration: underline;">${escapeHtml(grp.testName.toUpperCase())}</div>
        ${grp.parameters.map(r => `
          <div style="display: flex; justify-content: space-between; font-size: 10px; margin-bottom: 1px;">
            <span>${escapeHtml(r.parameterName)}</span>
            <span style="font-weight: ${r.flag !== 'NORMAL' ? 'bold' : 'normal'};">
              ${escapeHtml(r.observedValue)} ${escapeHtml(r.unit)} ${r.flag !== 'NORMAL' ? `[${escapeHtml(r.flag)}]` : ''}
            </span>
          </div>
        `).join('')}
      `).join('')}

      <div style="border-top: 1px dashed #000; margin: 4px 0;"></div>
      <div style="font-size: 9px;">VERIFIED BY: <strong>${escapeHtml(report.pathologistName || 'Senior Pathologist')}</strong></div>
      <div style="font-size: 9px;">DIGITALLY SIGNED & NABL VALIDATED</div>
      <div style="border-top: 1px dashed #000; margin: 4px 0;"></div>
      <div style="text-align: center; font-size: 9px;">Full official report with graphs available online at:<br /><strong>http://10.251.9.231:5173/reports</strong></div>
    </div>
  `;
}

/**
 * Generates an isolated 88mm Thermal POS Slip for Daily Revenue & Analytics Summary
 */
export function generateDailySummaryThermal88mmHtml(
  summaryData: {
    totalRevenue: number;
    totalPatients: number;
    totalTests: number;
    cashAmount: number;
    upiAmount: number;
    cardAmount: number;
    totalExpense: number;
    netProfit: number;
  },
  settings: LabSettings
): string {
  return `
    <div style="width: 76mm; margin: 0 auto; padding: 4px; font-family: 'Courier New', Courier, monospace; font-size: 11px; line-height: 1.3; color: #000;">
      <div style="font-size: 13px; font-weight: 900; text-align: center; text-transform: uppercase;">
        ${escapeHtml(settings.labName)}
      </div>
      <div style="font-size: 10px; text-align: center;">
        DAILY MIS & REVENUE SUMMARY<br />
        Date: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </div>
      <div style="border-top: 1px dashed #000; margin: 4px 0;"></div>

      <div style="display: flex; justify-content: space-between;"><span>PATIENTS BILLED:</span><span style="font-weight: bold;">${escapeHtml(summaryData.totalPatients)}</span></div>
      <div style="display: flex; justify-content: space-between;"><span>TESTS PERFORMED:</span><span style="font-weight: bold;">${escapeHtml(summaryData.totalTests)}</span></div>
      <div style="border-top: 1px dashed #000; margin: 4px 0;"></div>

      <div style="font-weight: bold; margin-bottom: 2px;">PAYMENT MODE BREAKDOWN</div>
      <div style="display: flex; justify-content: space-between;"><span>CASH COLLECTION:</span><span>Rs. ${summaryData.cashAmount.toFixed(2)}</span></div>
      <div style="display: flex; justify-content: space-between;"><span>UPI / GPAY / QR:</span><span>Rs. ${summaryData.upiAmount.toFixed(2)}</span></div>
      <div style="display: flex; justify-content: space-between;"><span>CARD / POS:</span><span>Rs. ${summaryData.cardAmount.toFixed(2)}</span></div>

      <div style="border-top: 1px dashed #000; margin: 4px 0;"></div>
      <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 12px;">
        <span>GROSS REVENUE:</span>
        <span>Rs. ${summaryData.totalRevenue.toFixed(2)}</span>
      </div>
      <div style="display: flex; justify-content: space-between;">
        <span>DAILY EXPENSES:</span>
        <span>Rs. ${summaryData.totalExpense.toFixed(2)}</span>
      </div>
      <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 12px;">
        <span>NET SURPLUS:</span>
        <span>Rs. ${summaryData.netProfit.toFixed(2)}</span>
      </div>

      <div style="border-top: 2px solid #000; margin: 6px 0;"></div>
      <div style="text-align: center; font-size: 9px;">Generated by LDMS Central Financial Engine<br />End of Day Audit Record</div>
    </div>
  `;
}

/**
 * Generates an isolated A4 Due Balance Payment & Settlement Receipt
 */
export function generateDuePaymentReceiptA4Html(
  data: {
    receiptNumber: string;
    patient: Patient;
    amountPaid: number;
    previousBalance: number;
    newBalance: number;
    paymentMethod: string;
    date?: string;
    notes?: string;
  },
  settings: LabSettings
): string {
  const isFullyCleared = data.newBalance <= 0;

  return `
    <div style="max-width: 800px; margin: 0 auto; padding: 24px; font-family: 'Inter', -apple-system, sans-serif; color: #0f172a; background: #ffffff;">
      <!-- Top Decorative Accent -->
      <div style="height: 5px; width: 100%; background: linear-gradient(90deg, #16a34a 0%, #0d9488 50%, #2563eb 100%); border-radius: 4px; margin-bottom: 14px;"></div>

      <!-- Header -->
      <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #16a34a; padding-bottom: 14px; margin-bottom: 18px;">
        <div>
          <h1 style="margin: 0; font-size: 24px; font-weight: 900; color: #0f172a;">${escapeHtml(settings.labName)}</h1>
          <p style="margin: 3px 0; font-size: 11px; color: #0d9488; font-weight: 700;">${escapeHtml(settings.tagline)}</p>
          <p style="margin: 2px 0; font-size: 11px; color: #64748b;">${escapeHtml(settings.address)}, ${escapeHtml(settings.cityState)}</p>
          <p style="margin: 2px 0; font-size: 11px; color: #64748b; font-family: monospace;">Ph: ${escapeHtml(settings.phone)} | GSTIN: ${escapeHtml(settings.gstin)}</p>
        </div>
        <div style="text-align: right;">
          <div style="background: #15803d; color: #ffffff; padding: 6px 14px; font-weight: 800; font-size: 13px; border-radius: 6px; display: inline-block; text-transform: uppercase;">
            DUE PAYMENT RECEIPT
          </div>
          <p style="margin: 6px 0 0; font-size: 13px; font-weight: 800; font-family: monospace; color: #0f172a;">${escapeHtml(data.receiptNumber)}</p>
          <p style="margin: 2px 0; font-size: 11px; color: #64748b;">Date: ${escapeHtml(data.date || new Date().toLocaleString())}</p>
        </div>
      </div>

      <!-- Patient Information -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; font-size: 12px;">
        <div>
          <span style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 700; display: block;">Patient Demographics</span>
          <div style="font-size: 15px; font-weight: 800; color: #0f172a; margin-top: 2px;">${escapeHtml(data.patient.name)}</div>
          ${data.patient.parentOrSpouseName ? `<div style="color: #475569; margin-top: 2px;">Relation: <strong>${escapeHtml(data.patient.parentOrSpouseName)}</strong></div>` : ''}
          <div style="color: #475569; margin-top: 2px;">Age/Gender: <strong>${escapeHtml(data.patient.age)} Yrs / ${escapeHtml(data.patient.gender)}</strong></div>
          <div style="color: #475569; margin-top: 2px;">Contact Mobile: <strong style="font-family: monospace;">+91 ${escapeHtml(data.patient.mobile)}</strong></div>
          <div style="color: #475569; margin-top: 2px;">Ref No: <strong style="font-family: monospace; color: #2563eb;">${escapeHtml(data.patient.refNumber)}</strong> (UHID: ${escapeHtml(data.patient.id)})</div>
        </div>
        <div>
          <span style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 700; display: block;">Settlement & Clinical Meta</span>
          <div style="margin-top: 2px; color: #475569;">Referring Doctor: <strong>${escapeHtml(data.patient.referringDoctorName || 'Self / Direct')}</strong></div>
          <div style="margin-top: 2px; color: #475569;">Payment Method: <strong style="color: #0f172a;">${escapeHtml(data.paymentMethod)}</strong></div>
          <div style="margin-top: 2px; color: #475569;">Account Status: <strong style="color: ${isFullyCleared ? '#16a34a' : '#d97706'};">${isFullyCleared ? 'DUE FULLY CLEARED' : 'PARTIALLY CLEARED'}</strong></div>
          ${data.notes ? `<div style="margin-top: 2px; color: #64748b;">Remarks: <em>${escapeHtml(data.notes)}</em></div>` : ''}
        </div>
      </div>

      <!-- Financial Due Clearance Breakdown -->
      <table style="width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 24px;">
        <thead>
          <tr style="background: #f1f5f9; border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; text-align: left;">
            <th style="padding: 10px; font-weight: 700;">Particulars</th>
            <th style="padding: 10px; font-weight: 700; text-align: center;">Transaction Status</th>
            <th style="padding: 10px; font-weight: 700; text-align: right;">Amount (₹)</th>
          </tr>
        </thead>
        <tbody>
          <tr style="border-bottom: 1px solid #e2e8f0;">
            <td style="padding: 10px;">
              <strong style="color: #0f172a;">Previous Outstanding Due Balance</strong>
              <div style="font-size: 11px; color: #64748b;">Accumulated unpaid balance from previous test bookings & laboratory services</div>
            </td>
            <td style="padding: 10px; text-align: center; color: #dc2626; font-weight: 600;">Pending Payment</td>
            <td style="padding: 10px; text-align: right; font-family: monospace; font-size: 13px; font-weight: 700; color: #dc2626;">₹${data.previousBalance.toFixed(2)}</td>
          </tr>
          <tr style="border-bottom: 2px solid #cbd5e1; background: #f0fdf4;">
            <td style="padding: 10px;">
              <strong style="color: #15803d;">Amount Paid & Collected Now</strong>
              <div style="font-size: 11px; color: #166534;">Received via <strong>${escapeHtml(data.paymentMethod)}</strong> (Official Receipt #${escapeHtml(data.receiptNumber)})</div>
            </td>
            <td style="padding: 10px; text-align: center;">
              <span style="background: #dcfce7; color: #15803d; font-weight: 800; font-size: 10px; padding: 3px 8px; border-radius: 4px; border: 1px solid #86efac;">PAID IN FULL</span>
            </td>
            <td style="padding: 10px; text-align: right; font-family: monospace; font-size: 15px; font-weight: 900; color: #16a34a;">- ₹${data.amountPaid.toFixed(2)}</td>
          </tr>
        </tbody>
      </table>

      <!-- Remaining Balance Summary Card -->
      <div style="display: flex; justify-content: flex-end; margin-bottom: 30px;">
        <div style="width: 320px; background: ${isFullyCleared ? '#f0fdf4' : '#fffbeb'}; border: 1.5px solid ${isFullyCleared ? '#86efac' : '#fde68a'}; border-radius: 8px; padding: 14px 16px;">
          <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px; color: #475569;">
            <span>Initial Due Amount:</span>
            <span style="font-family: monospace; font-weight: 600;">₹${data.previousBalance.toFixed(2)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 8px; color: #15803d; font-weight: 600;">
            <span>Payment Collected:</span>
            <span style="font-family: monospace;">₹${data.amountPaid.toFixed(2)}</span>
          </div>
          <div style="display: flex; justify-content: space-between; font-size: 15px; font-weight: 900; border-top: 1.5px solid ${isFullyCleared ? '#bbf7d0' : '#fef3c7'}; padding-top: 8px; color: ${isFullyCleared ? '#15803d' : '#d97706'};">
            <span>Remaining Due Balance:</span>
            <span style="font-family: monospace;">₹${data.newBalance.toFixed(2)}</span>
          </div>
          ${isFullyCleared ? `
            <div style="font-size: 10px; font-weight: 800; color: #16a34a; text-transform: uppercase; text-align: center; margin-top: 6px; letter-spacing: 0.5px;">
              ✓ Outstanding Balance Fully Settled
            </div>
          ` : ''}
        </div>
      </div>

      <!-- Footer & Signatures -->
      <div style="border-top: 1px solid #cbd5e1; padding-top: 14px; display: flex; justify-content: space-between; font-size: 10px; color: #64748b;">
        <div>
          <span>1. This is a computer generated official due settlement cash voucher.</span><br />
          <span>2. Access & check your live account ledger online at <strong>${escapeHtml(settings.website || 'http://10.251.9.231:5173/reports')}</strong>.</span>
        </div>
        <div style="text-align: right;">
          <div style="height: 35px;"></div>
          <span style="border-top: 1px solid #94a3b8; padding-top: 4px; display: inline-block;">Authorized Billing Officer / Cashier</span>
        </div>
      </div>
    </div>
  `;
}

/**
 * Generates an isolated 88mm Thermal POS Slip for Due Balance Payment
 */
export function generateDuePaymentReceiptThermal88mmHtml(
  data: {
    receiptNumber: string;
    patient: Patient;
    amountPaid: number;
    previousBalance: number;
    newBalance: number;
    paymentMethod: string;
    date?: string;
  },
  settings: LabSettings
): string {
  const isFullyCleared = data.newBalance <= 0;

  return `
    <div style="width: 76mm; margin: 0 auto; padding: 4px; font-family: 'Courier New', Courier, monospace; font-size: 11px; line-height: 1.3; color: #000;">
      <div class="thermal-title" style="font-size: 14px; font-weight: 900; text-align: center; text-transform: uppercase;">
        ${escapeHtml(settings.labName)}
      </div>
      <div class="thermal-subtitle" style="font-size: 10px; text-align: center; margin-bottom: 4px;">
        ${escapeHtml(settings.tagline)}<br />
        Ph: ${escapeHtml(settings.phone)} | GST: ${escapeHtml(settings.gstin)}
      </div>

      <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>
      
      <div style="text-align: center; font-weight: 900; font-size: 12px; margin-bottom: 4px;">
        DUE PAYMENT CASH RECEIPT
      </div>

      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>RCP NO:</span>
        <span style="font-weight: bold;">${escapeHtml(data.receiptNumber)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>DATE:</span>
        <span>${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>PATIENT:</span>
        <span style="font-weight: bold;">${escapeHtml(data.patient.name.toUpperCase())}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>REF NO:</span>
        <span style="font-weight: bold;">${escapeHtml(data.patient.refNumber)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>MOBILE:</span>
        <span>+91 ${escapeHtml(data.patient.mobile)}</span>
      </div>

      <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>

      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>PREVIOUS DUE:</span>
        <span>Rs. ${data.previousBalance.toFixed(2)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between; font-weight: 900; font-size: 12px;">
        <span>PAID (${escapeHtml(data.paymentMethod)}):</span>
        <span>Rs. ${data.amountPaid.toFixed(2)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between; font-weight: bold;">
        <span>REMAINING DUE:</span>
        <span>Rs. ${data.newBalance.toFixed(2)}</span>
      </div>

      <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>

      <div style="text-align: center; font-weight: bold; font-size: 11px; margin: 3px 0;">
        ${isFullyCleared ? '*** DUE BALANCE FULLY CLEARED ***' : '*** PARTIAL PAYMENT RECORDED ***'}
      </div>

      <div style="text-align: center; font-size: 9px; margin-top: 4px;">
        Access Reports & Account Online:<br />
        <strong>${escapeHtml(settings.website || 'http://10.251.9.231:5173/reports')}</strong><br />
        *** Thank You For Choosing Us ***
      </div>
    </div>
  `;
}

function buildAppointmentTestSummary(
  appointment: Appointment,
  tests: DiagnosticTest[] = [],
  packages: TestPackage[] = []
) {
  const appointmentTests = (appointment.selectedTestIds || []).map(id =>
    resolveDiagnosticTestItem(id, tests)
  );
  const appointmentPackages = (appointment.selectedPackageIds || [])
    .map(id => packages.find(p => p.id === id))
    .filter((p): p is TestPackage => Boolean(p));
  const testsTotal = appointmentTests.reduce((acc, t) => acc + (t.price || 0), 0);
  const packagesTotal = appointmentPackages.reduce((acc, p) => acc + (p.packagePrice || 0), 0);
  return {
    appointmentTests,
    appointmentPackages,
    totalEstimatedAmount: testsTotal + packagesTotal
  };
}

/**
 * Generates an isolated A4 Appointment Confirmation & Phlebotomy Visit Slip
 */
export function generateAppointmentA4Html(
  appointment: Appointment,
  settings: LabSettings,
  tests: DiagnosticTest[] = [],
  packages: TestPackage[] = []
): string {
  const isHome = appointment.isHomeCollection;
  const { appointmentTests, appointmentPackages, totalEstimatedAmount } = buildAppointmentTestSummary(
    appointment,
    tests,
    packages
  );

  return `
    <div style="max-width: 800px; margin: 0 auto; padding: 24px; font-family: 'Inter', -apple-system, sans-serif; color: #0f172a; background: #ffffff;">
      <!-- Top Colored Accent Bar -->
      <div style="height: 5px; width: 100%; background: linear-gradient(90deg, #2563eb 0%, #0d9488 50%, #16a34a 100%); border-radius: 4px; margin-bottom: 14px;"></div>

      <!-- Header -->
      <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #2563eb; padding-bottom: 14px; margin-bottom: 18px;">
        <div>
          <h1 style="margin: 0; font-size: 24px; font-weight: 900; color: #0f172a;">${escapeHtml(settings.labName)}</h1>
          <p style="margin: 3px 0; font-size: 11px; color: #2563eb; font-weight: 700;">${escapeHtml(settings.tagline)}</p>
          <p style="margin: 2px 0; font-size: 11px; color: #64748b;">${escapeHtml(settings.address)}, ${escapeHtml(settings.cityState)}</p>
          <p style="margin: 2px 0; font-size: 11px; color: #64748b; font-family: monospace;">Ph: ${escapeHtml(settings.phone)} | GSTIN: ${escapeHtml(settings.gstin)}</p>
        </div>
        <div style="text-align: right;">
          <div style="background: ${isHome ? '#0d9488' : '#2563eb'}; color: #ffffff; padding: 6px 14px; font-weight: 800; font-size: 12px; border-radius: 6px; display: inline-block; text-transform: uppercase;">
            ${isHome ? 'HOME PHLEBOTOMY VISIT' : 'IN-LAB APPOINTMENT SLIP'}
          </div>
          <p style="margin: 6px 0 0; font-size: 15px; font-weight: 800; font-family: monospace; color: #0f172a;">${escapeHtml(appointment.id)}</p>
          <p style="margin: 2px 0; font-size: 11px; color: #64748b;">Status: <strong style="color: ${
            appointment.status === 'COMPLETED' ? '#16a34a' :
            appointment.status === 'CANCELLED' ? '#dc2626' : '#2563eb'
          };">${escapeHtml(appointment.status)}</strong></p>
        </div>
      </div>

      <!-- Appointment & Patient Details Grid -->
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px 16px; margin-bottom: 20px; font-size: 12px;">
        <div>
          <span style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 700; display: block;">Patient Information</span>
          <div style="font-size: 15px; font-weight: 800; color: #0f172a; margin-top: 2px;">${escapeHtml(appointment.patientName)}</div>
          ${appointment.parentOrSpouseName ? `<div style="color: #475569; margin-top: 2px;">Relation: <strong>${escapeHtml(appointment.parentOrSpouseName)}</strong></div>` : ''}
          <div style="color: #475569; margin-top: 2px;">Contact Mobile: <strong style="font-family: monospace;">+91 ${escapeHtml(appointment.mobile)}</strong></div>
          <div style="color: #475569; margin-top: 2px;">Visit Mode: <strong style="color: ${isHome ? '#0d9488' : '#2563eb'};">${isHome ? 'Home Sample Collection' : 'Walk-In Diagnostic Center'}</strong></div>
          ${isHome && appointment.collectionAddress ? `
            <div style="color: #475569; margin-top: 4px; padding: 4px 8px; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 6px;">
              <span style="font-size: 10px; color: #dc2626; font-weight: 700; display: block;">Phlebotomy Address:</span>
              ${escapeHtml(appointment.collectionAddress)}
            </div>
          ` : ''}
        </div>
        <div>
          <span style="font-size: 10px; color: #64748b; text-transform: uppercase; font-weight: 700; display: block;">Schedule & Logistics</span>
          <div style="margin-top: 2px; color: #475569;">Scheduled Visit Date: <strong style="color: #0f172a;">${escapeHtml(appointment.date)}</strong></div>
          <div style="margin-top: 2px; color: #475569;">Time Window: <strong style="color: #0f172a;">${escapeHtml(appointment.time)}</strong></div>
          <div style="margin-top: 2px; color: #475569;">Booked At: <span>${escapeHtml(new Date(appointment.createdAt).toLocaleString())}</span></div>
          ${appointment.notes ? `
            <div style="margin-top: 6px; padding: 4px 8px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 6px; color: #1e40af; font-size: 11px;">
              <strong>Special Instructions:</strong> <em>"${escapeHtml(appointment.notes)}"</em>
            </div>
          ` : ''}
        </div>
      </div>

      <!-- Prescribed Investigations Catalog Breakdown -->
      <div style="margin-bottom: 24px;">
        <h4 style="margin: 0 0 8px; font-size: 12px; font-weight: 800; color: #334155; text-transform: uppercase; letter-spacing: 0.5px;">
          Requested Diagnostic Tests & Health Packages
        </h4>
        <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
          <thead>
            <tr style="background: #f1f5f9; border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; text-align: left;">
              <th style="padding: 8px 10px; font-weight: 700;">#</th>
              <th style="padding: 8px 10px; font-weight: 700;">Test / Package Name</th>
              <th style="padding: 8px 10px; font-weight: 700;">Category</th>
              <th style="padding: 8px 10px; font-weight: 700;">Sample Type</th>
              <th style="padding: 8px 10px; font-weight: 700; text-align: right;">Standard Fee (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${appointmentTests.length === 0 && appointmentPackages.length === 0 ? `
              <tr>
                <td colspan="5" style="padding: 14px; text-align: center; color: #94a3b8; font-style: italic;">
                  No specific diagnostic tests pre-selected. Tests will be registered during accessioning at billing desk.
                </td>
              </tr>
            ` : ''}
            ${appointmentTests.map((t, idx) => `
              <tr style="border-bottom: 1px solid #e2e8f0;">
                <td style="padding: 8px 10px; color: #64748b; font-family: monospace;">${idx + 1}</td>
                <td style="padding: 8px 10px; font-weight: 600; color: #0f172a;">${escapeHtml(t.name)} <span style="font-size: 10px; color: #64748b;">(${escapeHtml(t.code)})</span></td>
                <td style="padding: 8px 10px; color: #475569;">${escapeHtml(t.category)}</td>
                <td style="padding: 8px 10px; color: #475569;">${escapeHtml(t.sampleType || 'Blood')}</td>
                <td style="padding: 8px 10px; text-align: right; font-family: monospace; font-weight: 700; color: #0f172a;">₹${t.price.toFixed(2)}</td>
              </tr>
            `).join('')}
            ${appointmentPackages.map((pkg, idx) => `
              <tr style="border-bottom: 1px solid #e2e8f0; background: #faf5ff;">
                <td style="padding: 8px 10px; color: #64748b; font-family: monospace;">${appointmentTests.length + idx + 1}</td>
                <td style="padding: 8px 10px; font-weight: 600; color: #7e22ce;">${escapeHtml(pkg.name)} <span style="font-size: 10px; background: #f3e8ff; padding: 2px 5px; border-radius: 4px;">PACKAGE</span></td>
                <td style="padding: 8px 10px; color: #475569;">Preventive Health</td>
                <td style="padding: 8px 10px; color: #475569;">Multiple</td>
                <td style="padding: 8px 10px; text-align: right; font-family: monospace; font-weight: 700; color: #7e22ce;">₹${pkg.packagePrice.toFixed(2)}</td>
              </tr>
            `).join('')}
            ${totalEstimatedAmount > 0 ? `
              <tr style="background: #f8fafc; border-top: 2px solid #cbd5e1; font-weight: 800;">
                <td colspan="4" style="padding: 10px; text-align: right; color: #334155;">Total Estimated Investigation Charges:</td>
                <td style="padding: 10px; text-align: right; font-family: monospace; font-size: 14px; color: #2563eb;">₹${totalEstimatedAmount.toFixed(2)}</td>
              </tr>
            ` : ''}
          </tbody>
        </table>
      </div>

      <!-- Preparation & Phlebotomy Guidance Banner -->
      <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 10px 14px; margin-bottom: 24px; font-size: 11px; color: #92400e;">
        <strong>Patient Preparation Guidelines:</strong>
        ${isHome ? 'Please keep exact payment or digital UPI ready. Our certified phlebotomist will call prior to arrival with vacutainers and cold chain box.' : 'Please report to the diagnostic reception 10 minutes before your scheduled appointment time.'}
        For fasting investigations (e.g., FBS, Lipid Profile), ensure 10-12 hours of overnight water-only fasting.
      </div>

      <!-- Signatures & Portal Access Footer -->
      <div style="border-top: 1px solid #cbd5e1; padding-top: 14px; display: flex; justify-content: space-between; font-size: 10px; color: #64748b;">
        <div>
          <span>1. Computer generated appointment scheduling record.</span><br />
          <span>2. Live tracking & diagnostic reports download: <strong>${escapeHtml(settings.website || 'http://10.251.9.231:5173/reports')}</strong></span>
        </div>
        <div style="text-align: right;">
          <div style="height: 35px;"></div>
          <span style="border-top: 1px solid #94a3b8; padding-top: 4px; display: inline-block;">Phlebotomy Dispatch & Scheduling Coordinator</span>
        </div>
      </div>
    </div>
  `;
}

/**
 * Generates an isolated 88mm Thermal POS Slip for Appointment Booking
 */
export function generateAppointmentThermal88mmHtml(
  appointment: Appointment,
  settings: LabSettings,
  tests: DiagnosticTest[] = [],
  packages: TestPackage[] = []
): string {
  const isHome = appointment.isHomeCollection;
  const { appointmentTests, appointmentPackages, totalEstimatedAmount } = buildAppointmentTestSummary(
    appointment,
    tests,
    packages
  );

  return `
    <div style="width: 76mm; margin: 0 auto; padding: 4px; font-family: 'Courier New', Courier, monospace; font-size: 11px; line-height: 1.3; color: #000;">
      <div class="thermal-title" style="font-size: 14px; font-weight: 900; text-align: center; text-transform: uppercase;">
        ${escapeHtml(settings.labName)}
      </div>
      <div class="thermal-subtitle" style="font-size: 10px; text-align: center; margin-bottom: 4px;">
        ${escapeHtml(settings.tagline)}<br />
        Ph: ${escapeHtml(settings.phone)} | GST: ${escapeHtml(settings.gstin)}
      </div>

      <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>
      
      <div style="text-align: center; font-weight: 900; font-size: 12px; margin-bottom: 4px;">
        ${isHome ? 'HOME PHLEBOTOMY SLIP' : 'APPOINTMENT CONFIRMATION'}
      </div>

      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>APT ID:</span>
        <span style="font-weight: bold;">${escapeHtml(appointment.id)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>TYPE:</span>
        <span style="font-weight: bold;">${isHome ? 'HOME VISIT' : 'LAB WALK-IN'}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>DATE:</span>
        <span style="font-weight: bold;">${escapeHtml(appointment.date)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>TIME:</span>
        <span>${escapeHtml(appointment.time)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>PATIENT:</span>
        <span style="font-weight: bold;">${escapeHtml(appointment.patientName.toUpperCase())}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>MOBILE:</span>
        <span>+91 ${escapeHtml(appointment.mobile)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>STATUS:</span>
        <span style="font-weight: bold;">${escapeHtml(appointment.status)}</span>
      </div>

      ${isHome && appointment.collectionAddress ? `
        <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>
        <div style="font-size: 10px;">
          <strong>ADDRESS:</strong> ${escapeHtml(appointment.collectionAddress)}
        </div>
      ` : ''}

      ${(appointmentTests.length > 0 || appointmentPackages.length > 0) ? `
        <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>
        <div style="font-weight: bold; margin-bottom: 2px;">TESTS & PACKAGES:</div>
        ${appointmentTests.map(t => `
          <div style="display: flex; justify-content: space-between; font-size: 10px;">
            <span>${escapeHtml(t.name)}</span>
            <span>Rs. ${t.price}</span>
          </div>
        `).join('')}
        ${appointmentPackages.map(pkg => `
          <div style="display: flex; justify-content: space-between; font-size: 10px;">
            <span>${escapeHtml(pkg.name)}</span>
            <span>Rs. ${pkg.packagePrice}</span>
          </div>
        `).join('')}
        ${totalEstimatedAmount > 0 ? `
          <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 3px 0;"></div>
          <div style="display: flex; justify-content: space-between; font-weight: bold;">
            <span>TOTAL ESTIMATE:</span>
            <span>Rs. ${totalEstimatedAmount.toFixed(2)}</span>
          </div>
        ` : ''}
      ` : ''}

      ${appointment.notes ? `
        <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>
        <div style="font-size: 9px; font-style: italic;">
          * Notes: ${escapeHtml(appointment.notes)}
        </div>
      ` : ''}

      <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>

      <div style="text-align: center; font-size: 9px; margin-top: 4px;">
        Track & Download Reports Online:<br />
        <strong>${escapeHtml(settings.website || 'http://10.251.9.231:5173/reports')}</strong><br />
        *** Thank You ***
      </div>
    </div>
  `;
}

/**
 * Generates an isolated A4 Preventive Health Checkup Package Brochure / Quotation Slip
 */
export function generatePackageA4Html(
  pkg: TestPackage,
  settings: LabSettings,
  tests: DiagnosticTest[] = []
): string {
  const packageTests = (pkg.includedTestIds || [])
    .map(id => tests.find(t => t.id === id))
    .filter((t): t is DiagnosticTest => Boolean(t));

  const totalActualSum = packageTests.reduce((sum, t) => sum + (t.price || 0), pkg.totalActualPrice || 0);
  const effectiveActualSum = Math.max(totalActualSum, pkg.totalActualPrice || 0);
  const savingsAmount = Math.max(0, effectiveActualSum - pkg.packagePrice);
  const discountPercent = effectiveActualSum > 0 ? ((savingsAmount / effectiveActualSum) * 100).toFixed(1) : pkg.discountPercent;

  return `
    <div style="max-width: 800px; margin: 0 auto; padding: 24px; font-family: 'Inter', -apple-system, sans-serif; color: #0f172a; background: #ffffff;">
      <!-- Top Colored Accent Bar -->
      <div style="height: 5px; width: 100%; background: linear-gradient(90deg, #0d9488 0%, #16a34a 50%, #2563eb 100%); border-radius: 4px; margin-bottom: 14px;"></div>

      <!-- Header -->
      <div style="display: flex; justify-content: space-between; border-bottom: 2px solid #0d9488; padding-bottom: 14px; margin-bottom: 18px;">
        <div>
          <h1 style="margin: 0; font-size: 24px; font-weight: 900; color: #0f172a;">${escapeHtml(settings.labName)}</h1>
          <p style="margin: 3px 0; font-size: 11px; color: #0d9488; font-weight: 700;">${escapeHtml(settings.tagline)}</p>
          <p style="margin: 2px 0; font-size: 11px; color: #64748b;">${escapeHtml(settings.address)}, ${escapeHtml(settings.cityState)}</p>
          <p style="margin: 2px 0; font-size: 11px; color: #64748b; font-family: monospace;">Ph: ${escapeHtml(settings.phone)} | GSTIN: ${escapeHtml(settings.gstin)}</p>
        </div>
        <div style="text-align: right;">
          <div style="background: #0d9488; color: #ffffff; padding: 6px 14px; font-weight: 800; font-size: 12px; border-radius: 6px; display: inline-block; text-transform: uppercase;">
            HEALTH CHECKUP PACKAGE
          </div>
          <p style="margin: 6px 0 0; font-size: 15px; font-weight: 800; font-family: monospace; color: #0f172a;">${escapeHtml(pkg.code)}</p>
          <p style="margin: 2px 0; font-size: 11px; color: #64748b;">Status: <strong style="color: ${pkg.active ? '#16a34a' : '#dc2626'};">${pkg.active ? 'ACTIVE & AVAILABLE' : 'CURRENTLY PAUSED'}</strong></p>
        </div>
      </div>

      <!-- Package Overview Card -->
      <div style="background: #f0fdfa; border: 1.5px solid #ccfbf1; border-radius: 10px; padding: 16px 20px; margin-bottom: 22px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 16px;">
          <div>
            <span style="font-size: 10px; font-weight: 800; color: #0d9488; text-transform: uppercase; letter-spacing: 0.5px;">PREVENTIVE HEALTH PROFILE</span>
            <h2 style="margin: 3px 0 6px; font-size: 20px; font-weight: 900; color: #0f172a;">${escapeHtml(pkg.name)}</h2>
            <p style="margin: 0; font-size: 12px; color: #475569; line-height: 1.5;">${escapeHtml(pkg.description)}</p>
            ${pkg.idealFor ? `
              <div style="margin-top: 8px; font-size: 11px; color: #0d9488; font-weight: 600;">
                ✓ Recommended For: <strong>${escapeHtml(pkg.idealFor)}</strong>
              </div>
            ` : ''}
          </div>
          <div style="text-align: right; background: #ffffff; padding: 10px 16px; border-radius: 8px; border: 1px solid #99f6e4; flex-shrink: 0;">
            <div style="font-size: 11px; text-decoration: line-through; color: #94a3b8; font-family: monospace;">₹${effectiveActualSum.toFixed(2)}</div>
            <div style="font-size: 24px; font-weight: 900; color: #0d9488; font-family: monospace;">₹${pkg.packagePrice.toFixed(2)}</div>
            <span style="background: #dcfce7; color: #15803d; font-size: 10px; font-weight: 800; padding: 2px 6px; border-radius: 4px; display: inline-block;">
              SAVE ${escapeHtml(discountPercent)}% (₹${savingsAmount.toFixed(2)})
            </span>
          </div>
        </div>
      </div>

      <!-- Included Tests Catalog Breakdown Table -->
      <div style="margin-bottom: 24px;">
        <h4 style="margin: 0 0 8px; font-size: 12px; font-weight: 800; color: #334155; text-transform: uppercase; letter-spacing: 0.5px;">
          Included Clinical Diagnostic Tests (${packageTests.length})
        </h4>
        <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
          <thead>
            <tr style="background: #f1f5f9; border-top: 1px solid #cbd5e1; border-bottom: 1px solid #cbd5e1; text-align: left;">
              <th style="padding: 8px 10px; font-weight: 700; width: 30px;">#</th>
              <th style="padding: 8px 10px; font-weight: 700;">Investigation Name</th>
              <th style="padding: 8px 10px; font-weight: 700;">Department</th>
              <th style="padding: 8px 10px; font-weight: 700;">Specimen Required</th>
              <th style="padding: 8px 10px; font-weight: 700; text-align: right;">Standard Rate (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${packageTests.map((t, idx) => `
              <tr style="border-bottom: 1px solid #e2e8f0;">
                <td style="padding: 8px 10px; color: #64748b; font-family: monospace;">${idx + 1}</td>
                <td style="padding: 8px 10px; font-weight: 600; color: #0f172a;">${escapeHtml(t.name)} <span style="font-size: 10px; color: #64748b;">(${escapeHtml(t.code)})</span></td>
                <td style="padding: 8px 10px; color: #475569;">${escapeHtml(t.category)}</td>
                <td style="padding: 8px 10px; color: #475569;">${escapeHtml(t.sampleType || 'Blood')}</td>
                <td style="padding: 8px 10px; text-align: right; font-family: monospace; font-weight: 600; color: #475569;">₹${t.price.toFixed(2)}</td>
              </tr>
            `).join('')}
            <tr style="background: #f8fafc; border-top: 2px solid #cbd5e1; font-weight: 700;">
              <td colspan="4" style="padding: 8px 10px; text-align: right; color: #64748b;">Individual Investigations Subtotal:</td>
              <td style="padding: 8px 10px; text-align: right; font-family: monospace; color: #64748b; text-decoration: line-through;">₹${effectiveActualSum.toFixed(2)}</td>
            </tr>
            <tr style="background: #f0fdf4; border-top: 1px solid #86efac; font-weight: 900; font-size: 13px;">
              <td colspan="4" style="padding: 10px; text-align: right; color: #166534;">Exclusive Bundled Package Price:</td>
              <td style="padding: 10px; text-align: right; font-family: monospace; font-size: 16px; color: #15803d;">₹${pkg.packagePrice.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Preparation & Phlebotomy Guidance -->
      <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 10px 14px; margin-bottom: 24px; font-size: 11px; color: #92400e;">
        <strong>Patient Fasting & Preparation Guidelines:</strong>
        Overnight fasting (10 to 12 hours) is strongly recommended for glucose, lipid, and liver parameters. You may drink plain water. Avoid alcohol and heavy exercise 24 hours prior to blood collection.
      </div>

      <!-- Signatures & Portal Access Footer -->
      <div style="border-top: 1px solid #cbd5e1; padding-top: 14px; display: flex; justify-content: space-between; font-size: 10px; color: #64748b;">
        <div>
          <span>1. Official NABL accredited preventive health package catalog quotation.</span><br />
          <span>2. Book online or download verified reports: <strong>${escapeHtml(settings.website || 'http://10.251.9.231:5173/reports')}</strong></span>
        </div>
        <div style="text-align: right;">
          <div style="height: 35px;"></div>
          <span style="border-top: 1px solid #94a3b8; padding-top: 4px; display: inline-block;">Authorized Clinical Director / Chief Pathologist</span>
        </div>
      </div>
    </div>
  `;
}

/**
 * Generates an isolated 88mm Thermal POS Slip for Preventive Health Checkup Package
 */
export function generatePackageThermal88mmHtml(
  pkg: TestPackage,
  settings: LabSettings,
  tests: DiagnosticTest[] = []
): string {
  const packageTests = (pkg.includedTestIds || [])
    .map(id => tests.find(t => t.id === id))
    .filter((t): t is DiagnosticTest => Boolean(t));

  const totalActualSum = packageTests.reduce((sum, t) => sum + (t.price || 0), pkg.totalActualPrice || 0);
  const effectiveActualSum = Math.max(totalActualSum, pkg.totalActualPrice || 0);
  const savingsAmount = Math.max(0, effectiveActualSum - pkg.packagePrice);
  const discountPercent = effectiveActualSum > 0 ? ((savingsAmount / effectiveActualSum) * 100).toFixed(1) : pkg.discountPercent;

  return `
    <div style="width: 76mm; margin: 0 auto; padding: 4px; font-family: 'Courier New', Courier, monospace; font-size: 11px; line-height: 1.3; color: #000;">
      <div class="thermal-title" style="font-size: 14px; font-weight: 900; text-align: center; text-transform: uppercase;">
        ${escapeHtml(settings.labName)}
      </div>
      <div class="thermal-subtitle" style="font-size: 10px; text-align: center; margin-bottom: 4px;">
        ${escapeHtml(settings.tagline)}<br />
        Ph: ${escapeHtml(settings.phone)} | GST: ${escapeHtml(settings.gstin)}
      </div>

      <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>
      
      <div style="text-align: center; font-weight: 900; font-size: 12px; margin-bottom: 4px;">
        PREVENTIVE HEALTH PACKAGE
      </div>

      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>CODE:</span>
        <span style="font-weight: bold;">${escapeHtml(pkg.code)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>PACKAGE:</span>
        <span style="font-weight: bold;">${escapeHtml(pkg.name.toUpperCase())}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>STATUS:</span>
        <span>${pkg.active ? 'ACTIVE' : 'DISABLED'}</span>
      </div>

      <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>

      <div style="font-weight: bold; margin-bottom: 2px;">INCLUDED TESTS (${packageTests.length}):</div>
      ${packageTests.map(t => `
        <div style="display: flex; justify-content: space-between; font-size: 10px;">
          <span>${escapeHtml(t.name)}</span>
          <span>Rs. ${t.price}</span>
        </div>
      `).join('')}

      <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>

      <div class="thermal-row" style="display: flex; justify-content: space-between;">
        <span>CATALOG TOTAL:</span>
        <span style="text-decoration: line-through;">Rs. ${effectiveActualSum.toFixed(2)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between; font-weight: 900; font-size: 13px;">
        <span>PACKAGE PRICE:</span>
        <span>Rs. ${pkg.packagePrice.toFixed(2)}</span>
      </div>
      <div class="thermal-row" style="display: flex; justify-content: space-between; font-weight: bold;">
        <span>TOTAL SAVINGS:</span>
        <span>Rs. ${savingsAmount.toFixed(2)} (${escapeHtml(discountPercent)}%)</span>
      </div>

      <div class="thermal-divider" style="border-top: 1px dashed #000; margin: 4px 0;"></div>

      <div style="text-align: center; font-size: 9px; margin-top: 4px;">
        Book or Download Reports Online:<br />
        <strong>${escapeHtml(settings.website || 'http://10.251.9.231:5173/reports')}</strong><br />
        *** Thank You ***
      </div>
    </div>
  `;
}

/**
 * Generates an isolated A4 Specimen Accessioning & Sample Collection Slip
 * Features barcode, patient demographics, clinical tests ordered, specimen tube details,
 * accessioning audit timestamps, and technician signatures.
 */
export function generateSampleAccessionA4Html(
  sample: DiagnosticSample,
  patient: Patient | undefined,
  settings: LabSettings
): string {
  const collectionDateStr = sample.collectionTime
    ? new Date(sample.collectionTime).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      })
    : new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });

  const collectionTimeStr = sample.collectionTime
    ? new Date(sample.collectionTime).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      })
    : new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b; max-width: 800px; margin: 0 auto; padding: 24px; background: #ffffff;">
      
      <!-- Colored Header Banner -->
      <div style="background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%); color: #ffffff; padding: 18px 24px; border-radius: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center;">
        <div>
          <div style="font-size: 20px; font-weight: 800; letter-spacing: -0.5px; margin-bottom: 2px;">
            ${escapeHtml(settings.labName)}
          </div>
          <div style="font-size: 11px; opacity: 0.95; line-height: 1.4;">
            ${escapeHtml(settings.tagline)} • NABL Accr. No: <strong>${escapeHtml(settings.nablAccreditationNumber || 'MC-5421')}</strong>
          </div>
          <div style="font-size: 10px; opacity: 0.85; margin-top: 3px;">
            ${escapeHtml(settings.address)}, ${escapeHtml(settings.cityState)} • Phone: ${escapeHtml(settings.phone)}
          </div>
        </div>
        <div style="text-align: right; background: rgba(255, 255, 255, 0.15); padding: 8px 14px; border-radius: 8px; border: 1px solid rgba(255, 255, 255, 0.25);">
          <div style="font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px; opacity: 0.9;">SPECIMEN ACCESSION SLIP</div>
          <div style="font-size: 15px; font-weight: 800; font-family: monospace;">${escapeHtml(sample.barcode)}</div>
          <div style="font-size: 9px; opacity: 0.9;">STATUS: <strong>${escapeHtml(sample.status)}</strong></div>
        </div>
      </div>

      <!-- Barcode Visual & Accession Summary -->
      <div style="border: 2px solid #e2e8f0; border-radius: 10px; padding: 14px 18px; margin-bottom: 20px; background: #f8fafc; display: flex; justify-content: space-between; align-items: center;">
        <div>
          <div style="font-size: 10px; font-weight: 700; color: #64748b; text-transform: uppercase; margin-bottom: 4px;">SAMPLE BARCODE & TRACKING ID</div>
          <div style="font-family: monospace; font-size: 22px; font-weight: 900; color: #0f172a; letter-spacing: 2px; padding: 2px 6px; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 6px; display: inline-block;">
            *${escapeHtml(sample.barcode)}*
          </div>
          <div style="font-size: 11px; color: #475569; font-weight: 600; margin-top: 4px;">
            Specimen ID: <span style="font-family: monospace; color: #0284c7;">${escapeHtml(sample.id)}</span> • Booking Ref: <span style="font-family: monospace;">${escapeHtml(sample.bookingId)}</span>
          </div>
        </div>
        <div style="text-align: right;">
          <div style="font-size: 10px; color: #64748b; font-weight: 700; text-transform: uppercase;">COLLECTION DATE & TIME</div>
          <div style="font-size: 14px; font-weight: 800; color: #0f172a;">${escapeHtml(collectionDateStr)}</div>
          <div style="font-size: 12px; font-weight: 600; color: #0284c7; font-family: monospace;">${escapeHtml(collectionTimeStr)}</div>
        </div>
      </div>

      <!-- Patient Demographics Section -->
      <div style="border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 18px; margin-bottom: 20px; background: #ffffff;">
        <div style="font-size: 11px; font-weight: 800; color: #0369a1; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px; border-bottom: 1px solid #f1f5f9; padding-bottom: 6px;">
          Patient Demographics & Clinical Information
        </div>
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; font-size: 11px;">
          <div>
            <span style="color: #64748b; font-size: 10px; display: block; font-weight: 600;">PATIENT FULL NAME</span>
            <strong style="color: #0f172a; font-size: 13px;">${escapeHtml(sample.patientName)}</strong>
            ${patient?.parentOrSpouseName ? `<div style="font-size: 10px; color: #0284c7;">Rel: ${escapeHtml(patient.parentOrSpouseName)}</div>` : ''}
          </div>
          <div>
            <span style="color: #64748b; font-size: 10px; display: block; font-weight: 600;">PATIENT REF / ID</span>
            <strong style="color: #0369a1; font-family: monospace; font-size: 12px; display: block;">${escapeHtml(sample.patientRef)}</strong>
            <span style="color: #94a3b8; font-family: monospace; font-size: 10px;">${escapeHtml(sample.patientId)}</span>
          </div>
          <div>
            <span style="color: #64748b; font-size: 10px; display: block; font-weight: 600;">AGE & GENDER</span>
            <span style="color: #0f172a; font-weight: 600;">${patient?.age ? `${escapeHtml(patient.age)} Yrs / ${escapeHtml(patient.gender)}` : 'Adult'}</span>
            ${patient?.bloodGroup ? `<div style="font-size: 10px; color: #475569;">Blood: ${escapeHtml(patient.bloodGroup)}</div>` : ''}
          </div>
          <div>
            <span style="color: #64748b; font-size: 10px; display: block; font-weight: 600;">CONTACT NUMBER</span>
            <span style="color: #0f172a; font-family: monospace; font-weight: 600;">+91 ${escapeHtml(patient?.mobile || 'N/A')}</span>
            <div style="font-size: 10px; color: #64748b;">${escapeHtml(patient?.city || 'Mumbai')}</div>
          </div>
        </div>
      </div>

      <!-- Specimen & Container Specifications -->
      <div style="border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px 18px; margin-bottom: 20px; background: #ffffff;">
        <div style="font-size: 11px; font-weight: 800; color: #0369a1; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 10px; border-bottom: 1px solid #f1f5f9; padding-bottom: 6px;">
          Specimen Specifications & Phlebotomy Details
        </div>
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; font-size: 11px;">
          <div>
            <span style="color: #64748b; font-size: 10px; display: block; font-weight: 600;">SPECIMEN TYPE</span>
            <strong style="color: #0f172a;">${escapeHtml(sample.sampleType)}</strong>
          </div>
          <div>
            <span style="color: #64748b; font-size: 10px; display: block; font-weight: 600;">VACUTAINER CONTAINER</span>
            <strong style="color: #0284c7; font-family: monospace;">${escapeHtml(sample.containerType)}</strong>
          </div>
          <div>
            <span style="color: #64748b; font-size: 10px; display: block; font-weight: 600;">PHLEBOTOMY LOCATION</span>
            <span style="color: #0f172a; font-weight: 600;">${escapeHtml(sample.location)}</span>
          </div>
          <div>
            <span style="color: #64748b; font-size: 10px; display: block; font-weight: 600;">COLLECTED BY</span>
            <span style="color: #0f172a; font-weight: 600;">${escapeHtml(sample.collectedBy || 'Staff Phlebotomist')}</span>
          </div>
        </div>
      </div>

      <!-- Diagnostic Tests Ordered List -->
      <div style="border: 1px solid #e2e8f0; border-radius: 10px; overflow: hidden; margin-bottom: 24px;">
        <div style="background: #f1f5f9; padding: 10px 16px; font-size: 11px; font-weight: 800; color: #334155; text-transform: uppercase; letter-spacing: 0.5px;">
          Prescribed Diagnostic Investigations (${sample.testNames.length} Tests)
        </div>
        <table style="width: 100%; border-collapse: collapse; font-size: 11px; text-align: left;">
          <thead>
            <tr style="background: #f8fafc; border-bottom: 1px solid #e2e8f0; color: #475569; font-size: 10px; text-transform: uppercase;">
              <th style="padding: 8px 16px; width: 40px;">#</th>
              <th style="padding: 8px 16px;">Test / Investigation Name</th>
              <th style="padding: 8px 16px;">Container Requirement</th>
              <th style="padding: 8px 16px; text-align: right;">Accession Status</th>
            </tr>
          </thead>
          <tbody>
            ${sample.testNames.map((testName: string, idx: number) => `
              <tr style="border-bottom: 1px solid #f1f5f9;">
                <td style="padding: 8px 16px; color: #64748b; font-weight: bold;">${idx + 1}</td>
                <td style="padding: 8px 16px; font-weight: 700; color: #0f172a;">${escapeHtml(testName)}</td>
                <td style="padding: 8px 16px; color: #0369a1; font-family: monospace; font-size: 10px;">${escapeHtml(sample.containerType)}</td>
                <td style="padding: 8px 16px; text-align: right;">
                  <span style="background: #ecfdf5; color: #047857; padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: 700; border: 1px solid #a7f3d0;">
                    ${escapeHtml(sample.status)}
                  </span>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>

      <!-- Quality Checklist -->
      <div style="border: 1px dashed #cbd5e1; border-radius: 8px; padding: 10px 14px; margin-bottom: 24px; background: #fafafa; font-size: 10px; color: #475569;">
        <strong style="color: #1e293b;">Pre-Analytical Inspection:</strong>
        [ ✓ ] Adequate Volume (&gt; 1.5 mL) &nbsp;&nbsp;
        [ ✓ ] Visual Hemolysis Check Passed &nbsp;&nbsp;
        [ ✓ ] Anticoagulant Tube Inverted 8-10 Times &nbsp;&nbsp;
        [ ✓ ] Double Patient Identifier Verified
      </div>

      <!-- Signatures & Authority Section -->
      <div style="display: flex; justify-content: space-between; align-items: flex-end; padding-top: 18px; border-top: 1px solid #e2e8f0; font-size: 11px;">
        <div style="text-align: center;">
          <div style="font-weight: 700; color: #0f172a;">${escapeHtml(sample.collectedBy || 'Sunita Verma')}</div>
          <div style="font-size: 10px; color: #64748b;">Phlebotomist / Specimen Collector</div>
        </div>
        <div style="text-align: center;">
          <div style="font-weight: 700; color: #0f172a;">Ramesh Patel, DMLT</div>
          <div style="font-size: 10px; color: #64748b;">Accessioning Technician</div>
        </div>
        <div style="text-align: center;">
          <div style="font-weight: 700; color: #0f172a;">Dr. Rajesh Sharma, MD</div>
          <div style="font-size: 10px; color: #64748b;">Consultant Pathologist</div>
        </div>
      </div>

      <!-- Colored Footer Banner -->
      <div style="margin-top: 24px; padding: 12px 18px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; text-align: center; font-size: 9px; color: #64748b;">
        This accession slip verifies biological specimen receipt in compliance with NABL ISO 15189 pre-analytical quality guidelines.<br />
        <strong>${escapeHtml(settings.labName)}</strong> • ${escapeHtml(settings.website)} • Emergency Lab Helpdesk: ${escapeHtml(settings.phone)}
      </div>

    </div>
  `;
}
