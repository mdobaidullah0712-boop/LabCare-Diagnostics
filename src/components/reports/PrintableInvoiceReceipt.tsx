import React from 'react';
import { TestBooking, LabSettings, DiagnosticTest, TestPackage, Patient } from '../../types';
import { BarcodeGenerator } from '../common/BarcodeGenerator';
import { Printer, X, Receipt, CheckCircle } from 'lucide-react';
import { printIsolatedContent } from '../../utils/printUtils';
import { generateInvoiceA4Html, generateInvoiceThermal88mmHtml } from '../../utils/printTemplates';

interface Props {
  booking: TestBooking;
  settings: LabSettings;
  tests: DiagnosticTest[];
  packages: TestPackage[];
  onClose?: () => void;
}

export const PrintableInvoiceReceipt: React.FC<Props> = ({
  booking,
  settings,
  tests,
  packages,
  onClose
}) => {
  const [printFormat, setPrintFormat] = React.useState<'A4' | 'Thermal'>('A4');
  const invoiceContentRef = React.useRef<HTMLDivElement>(null);

  const fallbackPatient: Patient = {
    id: booking.patientId,
    refNumber: booking.patientRef,
    name: booking.patientName,
    dob: '1980-01-01',
    age: booking.patientAge,
    gender: booking.patientGender,
    mobile: booking.mobile,
    registrationDate: booking.bookingDate,
    address: 'Diagnostic Patient',
    city: 'Mumbai',
    district: 'Mumbai',
    state: 'Maharashtra',
    pincode: '400001',
    outstandingBalance: booking.dueAmount
  };

  const handlePrint = () => {
    if (invoiceContentRef.current) {
      printIsolatedContent(invoiceContentRef.current.outerHTML, {
        isThermal: printFormat === 'Thermal',
        title: `${booking.invoiceNumber} - ${printFormat === 'Thermal' ? 'Thermal Receipt' : 'Tax Invoice'}`
      });
    } else {
      if (printFormat === 'Thermal') {
        const html = generateInvoiceThermal88mmHtml(booking, fallbackPatient, settings, tests);
        printIsolatedContent(html, { isThermal: true, title: `${booking.invoiceNumber} - Thermal Receipt` });
      } else {
        const html = generateInvoiceA4Html(booking, fallbackPatient, settings, tests);
        printIsolatedContent(html, { isThermal: false, title: `${booking.invoiceNumber} - Tax Invoice` });
      }
    }
  };

  // Get itemized details
  const items = React.useMemo(() => {
    const list: { name: string; type: string; price: number }[] = [];
    booking.testIds.forEach(id => {
      const t = tests.find(item => item.id === id);
      if (t) list.push({ name: t.name, type: 'Investigation', price: t.price });
    });
    booking.packageIds.forEach(id => {
      const p = packages.find(item => item.id === id);
      if (p) list.push({ name: p.name, type: 'Health Package', price: p.packagePrice });
    });
    return list;
  }, [booking, tests, packages]);

  return (
    <div className="bg-slate-900/60 fixed inset-0 z-50 overflow-y-auto flex justify-center p-2 sm:p-4 print:p-0 print:static print:bg-white print:z-0">
      <div className={`relative bg-white rounded-xl shadow-2xl overflow-hidden my-auto print:shadow-none print:rounded-none print:m-0 border border-slate-200 transition-all ${
        printFormat === 'A4' ? 'w-full max-w-3xl' : 'w-full max-w-md'
      }`}>
        
        {/* Top Control Bar */}
        <div className="no-print bg-slate-900 text-white px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-teal-400" />
            <span className="text-sm font-semibold">
              Tax Invoice & Receipt — {booking.invoiceNumber}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center bg-slate-800 rounded p-0.5 text-xs">
              <button
                onClick={() => setPrintFormat('A4')}
                className={`px-2.5 py-1 rounded ${printFormat === 'A4' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                A4 Invoice
              </button>
              <button
                onClick={() => setPrintFormat('Thermal')}
                className={`px-2.5 py-1 rounded ${printFormat === 'Thermal' ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                Thermal Slip (80mm)
              </button>
            </div>

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded shadow transition"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>

            {onClose && (
              <button
                onClick={onClose}
                className="p-1.5 hover:bg-slate-800 rounded text-slate-300 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Printable Content */}
        <div ref={invoiceContentRef} className={`p-6 sm:p-8 text-slate-800 bg-white font-sans ${printFormat === 'Thermal' ? 'text-[11px] leading-tight max-w-[340px] mx-auto p-4' : 'text-xs'}`}>
          
          {/* Header */}
          <div className="text-center border-b border-slate-200 pb-3 mb-3">
            <h2 className="text-base font-bold text-slate-900">{settings.labName}</h2>
            <p className="text-[10px] text-slate-500">{settings.address}, {settings.cityState}</p>
            <p className="text-[10px] text-slate-500">Ph: {settings.phone} | GSTIN: {settings.gstin}</p>
            <div className="mt-1 font-mono font-bold text-xs uppercase tracking-wider text-blue-800">
              Tax Invoice / Cash Receipt
            </div>
          </div>

          {/* Patient Demographics & Invoice metadata */}
          <div className="border border-slate-200 rounded p-2.5 mb-3 bg-slate-50/50">
            <div className="grid grid-cols-2 gap-y-1.5 gap-x-2">
              <div>
                <span className="text-slate-500 text-[10px]">Invoice No:</span>{' '}
                <strong className="font-mono text-slate-900">{booking.invoiceNumber}</strong>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">Date:</span>{' '}
                <span className="text-slate-900">{new Date(booking.bookingDate).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}</span>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">Patient:</span>{' '}
                <strong className="text-slate-900">{booking.patientName}</strong>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">Age/Sex:</span>{' '}
                <span>{booking.patientAge}Y / {booking.patientGender}</span>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">Ref No:</span>{' '}
                <span className="font-mono font-bold text-blue-700">{booking.patientRef}</span>
              </div>
              <div>
                <span className="text-slate-500 text-[10px]">Mobile:</span>{' '}
                <span className="font-mono">{booking.mobile}</span>
              </div>
              <div className="col-span-2">
                <span className="text-slate-500 text-[10px]">Doctor:</span>{' '}
                <span>{booking.referringDoctorName || 'Self / General OPD'}</span>
              </div>
            </div>
          </div>

          {/* Itemized Tests Table */}
          <table className="w-full text-left border-collapse mb-3">
            <thead>
              <tr className="border-b border-slate-300 text-slate-600 font-semibold text-[10px] uppercase">
                <th className="py-1">Description</th>
                <th className="py-1 text-right">Amount (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item, idx) => (
                <tr key={idx}>
                  <td className="py-1">
                    <span className="font-medium text-slate-800">{item.name}</span>
                    <span className="block text-[9px] text-slate-400">{item.type}</span>
                  </td>
                  <td className="py-1 text-right font-mono font-medium text-slate-800">
                    ₹{item.price.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Financial Totals */}
          <div className="border-t-2 border-slate-300 pt-2 mb-3 space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-600">Subtotal:</span>
              <span className="font-mono font-medium">₹{booking.totalAmount.toFixed(2)}</span>
            </div>
            {booking.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount ({booking.discountPercent}%):</span>
                <span className="font-mono">- ₹{booking.discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-slate-900 border-t border-slate-200 pt-1 text-sm">
              <span>Net Payable:</span>
              <span className="font-mono">₹{booking.netPayable.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-700">
              <span>Paid Amount ({booking.paymentMethod}):</span>
              <span className="font-mono font-semibold text-emerald-700">₹{booking.paidAmount.toFixed(2)}</span>
            </div>
            {booking.dueAmount > 0 ? (
              <div className="flex justify-between text-red-600 font-bold">
                <span>Balance Due:</span>
                <span className="font-mono">₹{booking.dueAmount.toFixed(2)}</span>
              </div>
            ) : (
              <div className="flex items-center justify-end gap-1 text-[10px] text-emerald-700 font-semibold">
                <CheckCircle className="w-3 h-3" /> Fully Paid
              </div>
            )}
          </div>

          {/* Barcode & Notice */}
          <div className="text-center pt-2 border-t border-slate-200">
            <BarcodeGenerator value={booking.invoiceNumber} width={130} height={30} />
            <p className="text-[9px] text-slate-500 mt-2">
              Patients can view & download their diagnostic reports online using Reference No: <strong>{booking.patientRef}</strong>
            </p>
            <p className="text-[9px] text-slate-400 mt-1">Thank you for trusting {settings.labName}</p>
          </div>

        </div>
      </div>
    </div>
  );
};
