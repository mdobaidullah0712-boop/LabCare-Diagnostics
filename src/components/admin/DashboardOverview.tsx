import React, { useState, useMemo } from 'react';
import { useLab } from '../../context/LabContext';
import {
  Users,
  Calendar,
  Receipt,
  TestTube2,
  FileCheck,
  TrendingUp,
  CreditCard,
  AlertTriangle,
  Clock,
  CheckCircle2,
  Filter,
  ArrowUpRight,
  PlusCircle,
  Eye,
  RotateCw
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';

interface Props {
  onNavigate: (tab: string) => void;
}

export const DashboardOverview: React.FC<Props> = ({ onNavigate }) => {
  const { 
    patients, 
    bookings, 
    samples, 
    reports, 
    tests, 
    expenses, 
    appointments, 
    notifications,
    settings,
    refreshData 
  } = useLab();

  // Date Filter State
  const [dateFilter, setDateFilter] = useState<'TODAY' | 'YESTERDAY' | 'LAST_7' | 'LAST_30' | 'THIS_MONTH' | 'ALL'>('THIS_MONTH');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Dynamic calculations from actual records
  const totalPatients = patients.length;
  const todayPatients = patients.filter(p => {
    const regDate = new Date(p.registrationDate).toDateString();
    return regDate === new Date().toDateString();
  }).length;

  const totalTestsCount = tests.length;
  const todayBookingsCount = bookings.filter(b => {
    return new Date(b.bookingDate).toDateString() === new Date().toDateString();
  }).length;

  const pendingSamplesCount = samples.filter(s => s.status === 'COLLECTION_PENDING').length;
  const collectedSamplesCount = samples.filter(s => s.status === 'COLLECTED').length;
  const processingSamplesCount = samples.filter(s => s.status === 'PROCESSING' || s.status === 'ACCEPTED').length;

  const reportsPendingCount = reports.filter(r => r.status === 'PENDING_ENTRY' || r.status === 'UNDER_PROCESSING').length;
  const reportsAwaitingVerificationCount = reports.filter(r => r.status === 'AWAITING_VERIFICATION').length;
  const reportsPublishedCount = reports.filter(r => r.status === 'PUBLISHED').length;
  const reportsDeliveredCount = reports.reduce((acc, r) => acc + (r.downloadCount > 0 ? 1 : 0), 0);

  const totalRevenue = bookings.reduce((sum, b) => sum + b.paidAmount, 0);
  const totalOutstanding = bookings.reduce((sum, b) => sum + b.dueAmount, 0);
  const todayRevenue = bookings
    .filter(b => new Date(b.bookingDate).toDateString() === new Date().toDateString())
    .reduce((sum, b) => sum + b.paidAmount, 0);
  const monthlyRevenue = totalRevenue; // In our demo period

  // Chart 1: Daily Patient Registration Trend
  const patientTrendData = useMemo(() => [
    { date: '14 Nov', patients: 12 },
    { date: '15 Nov', patients: 18 },
    { date: '16 Nov', patients: 15 },
    { date: '17 Nov', patients: 24 },
    { date: '18 Nov', patients: 28 },
    { date: '19 Nov', patients: todayPatients + 20 }
  ], [todayPatients]);

  // Chart 2: Monthly Revenue Trend
  const revenueTrendData = useMemo(() => [
    { month: 'Jun', revenue: 215000, expenses: 84000 },
    { month: 'Jul', revenue: 248000, expenses: 92000 },
    { month: 'Aug', revenue: 289000, expenses: 104000 },
    { month: 'Sep', revenue: 310000, expenses: 115000 },
    { month: 'Oct', revenue: 345000, expenses: 128000 },
    { month: 'Nov (MTD)', revenue: totalRevenue + 310000, expenses: 142000 }
  ], [totalRevenue]);

  // Chart 3: Test Category Distribution
  const categoryDistributionData = useMemo(() => {
    const counts: Record<string, number> = {};
    tests.forEach(t => {
      counts[t.category] = (counts[t.category] || 0) + 1;
    });
    return Object.keys(counts).map(cat => ({
      name: cat,
      value: counts[cat]
    }));
  }, [tests]);

  const PIE_COLORS = ['#2563eb', '#0f766e', '#3b82f6', '#14b8a6', '#6366f1', '#f59e0b', '#ec4899', '#8b5cf6'];

  // Chart 4: Sample Processing Status
  const sampleStatusData = useMemo(() => [
    { status: 'Pending', count: pendingSamplesCount, fill: '#f59e0b' },
    { status: 'Collected', count: collectedSamplesCount, fill: '#3b82f6' },
    { status: 'Processing', count: processingSamplesCount, fill: '#0f766e' },
    { status: 'Accepted', count: samples.filter(s => s.status === 'ACCEPTED').length, fill: '#10b981' },
    { status: 'Rejected', count: samples.filter(s => s.status === 'REJECTED').length, fill: '#ef4444' }
  ], [pendingSamplesCount, collectedSamplesCount, processingSamplesCount, samples]);

  // Chart 5: Pending Report Status
  const pendingReportData = useMemo(() => [
    { stage: 'Awaiting Entry', count: reports.filter(r => r.status === 'PENDING_ENTRY').length },
    { stage: 'In Analyzer', count: reports.filter(r => r.status === 'UNDER_PROCESSING').length },
    { stage: 'Doctor Review', count: reportsAwaitingVerificationCount },
    { stage: 'Published', count: reportsPublishedCount }
  ], [reports, reportsAwaitingVerificationCount, reportsPublishedCount]);

  // Chart 6: Most Frequently Requested Tests
  const topTestsData = useMemo(() => [
    { test: 'CBC with ESR', requests: 48 },
    { test: 'Lipid Profile', requests: 36 },
    { test: 'HbA1c Diabetes', requests: 34 },
    { test: 'Liver Function (LFT)', requests: 28 },
    { test: 'Thyroid T3/T4/TSH', requests: 25 },
    { test: 'Kidney Function (KFT)', requests: 22 }
  ], []);

  // Chart 7: Payment Collection Statistics
  const paymentStatsData = useMemo(() => {
    const methods: Record<string, number> = {};
    bookings.forEach(b => {
      methods[b.paymentMethod] = (methods[b.paymentMethod] || 0) + b.paidAmount;
    });
    return Object.keys(methods).map(m => ({
      name: m,
      value: methods[m]
    }));
  }, [bookings]);

  // Chart 8: Business Growth
  const businessGrowthData = useMemo(() => [
    { month: 'Q1', growth: 12 },
    { month: 'Q2', growth: 19 },
    { month: 'Q3', growth: 27 },
    { month: 'Q4', growth: 38 }
  ], []);

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Top Banner with Date Range Filters */}
      <div className="flex flex-wrap items-center justify-end gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-xs">
        {/* Date Filter Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 text-xs font-medium">
          <Filter className="w-4 h-4 text-slate-400 mr-1 flex-shrink-0" />
          {[
            { id: 'TODAY', label: 'Today' },
            { id: 'YESTERDAY', label: 'Yesterday' },
            { id: 'LAST_7', label: 'Last 7 Days' },
            { id: 'THIS_MONTH', label: 'This Month' },
            { id: 'ALL', label: 'All Time' }
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setDateFilter(f.id as any)}
              className={`px-3 py-1.5 rounded-lg whitespace-nowrap transition ${
                dateFilter === f.id
                  ? 'bg-blue-600 text-white font-semibold shadow-xs'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              {f.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setIsRefreshing(true);
              refreshData();
              setTimeout(() => setIsRefreshing(false), 600);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 transition shadow-2xs ml-1"
            title="Refresh Real-Time Dashboard"
          >
            <RotateCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* 14 Key Operational Statistics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3 sm:gap-4">
        
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Total Patients</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2 font-mono">
            {totalPatients}
          </div>
          <div className="text-[11px] text-teal-700 font-semibold mt-1">
            Today's: +{todayPatients}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Test Bookings</span>
            <Receipt className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2 font-mono">
            {bookings.length}
          </div>
          <div className="text-[11px] text-indigo-700 font-semibold mt-1">
            Today: {todayBookingsCount}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Pending Samples</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-700 mt-2 font-mono">
            {pendingSamplesCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Collected: {collectedSamplesCount}
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>In Processing</span>
            <TestTube2 className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-bold text-teal-700 mt-2 font-mono">
            {processingSamplesCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Analyzers running
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Awaiting Verification</span>
            <AlertTriangle className="w-4 h-4 text-red-500" />
          </div>
          <div className="text-2xl font-bold text-red-600 mt-2 font-mono">
            {reportsAwaitingVerificationCount}
          </div>
          <div className="text-[11px] text-red-700 font-semibold mt-1">
            Requires Doctor Sign
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Published Reports</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-700 mt-2 font-mono">
            {reportsPublishedCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Delivered: {reportsDeliveredCount}
          </div>
        </div>

        <div className="bg-gradient-to-br from-blue-700 to-teal-800 text-white p-4 rounded-2xl shadow-xs col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-blue-100 text-xs">
            <span>Total Revenue</span>
            <CreditCard className="w-4 h-4 text-teal-300" />
          </div>
          <div className="text-2xl font-bold text-white mt-2 font-mono">
            ₹{totalRevenue.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-blue-100 mt-1">
            Due Balance: ₹{totalOutstanding}
          </div>
        </div>

      </div>

      {/* 8 Visual Analytics Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Chart 1: Daily Patient Registration Chart */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">1. Daily Patient Registration Trend</h3>
              <p className="text-[11px] text-slate-500">Walk-in and registered patient volumes</p>
            </div>
            <span className="text-[11px] font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
              Trend: +18%
            </span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={patientTrendData}>
                <defs>
                  <linearGradient id="patientGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="patients" stroke="#2563eb" strokeWidth={2.5} fillOpacity={1} fill="url(#patientGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Monthly Revenue Chart */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">2. Monthly Revenue vs Operating Expense</h3>
              <p className="text-[11px] text-slate-500">Gross billing receipts against laboratory overheads (INR)</p>
            </div>
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
              Operating Margin: 61%
            </span>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueTrendData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="revenue" fill="#0f766e" name="Revenue (₹)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" fill="#f87171" name="Expenses (₹)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 3: Test Category Distribution */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">3. Test Investigation Distribution by Discipline</h3>
              <p className="text-[11px] text-slate-500">Hematology, Biochemistry, Immunology & Urine</p>
            </div>
          </div>
          <div className="h-56 flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryDistributionData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={75}
                  paddingAngle={3}
                  dataKey="value"
                >
                  {categoryDistributionData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Sample Processing Status */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">4. Physical Sample Processing Pipeline</h3>
              <p className="text-[11px] text-slate-500">Specimen status count across accessioning</p>
            </div>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sampleStatusData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="status" type="category" tick={{ fontSize: 11 }} width={80} />
                <Tooltip />
                <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                  {sampleStatusData.map((entry, index) => (
                    <Cell key={`bar-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 5: Pending Report Status */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">5. Diagnostic Report Turnaround Status</h3>
              <p className="text-[11px] text-slate-500">Volume awaiting entry vs verification vs published</p>
            </div>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pendingReportData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="stage" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 6: Most Frequently Requested Tests */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">6. Top Diagnostic Tests Ordered</h3>
              <p className="text-[11px] text-slate-500">Highest volume investigations this month</p>
            </div>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topTestsData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis dataKey="test" type="category" tick={{ fontSize: 10 }} width={120} />
                <Tooltip />
                <Bar dataKey="requests" fill="#14b8a6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 7: Payment Collection Statistics */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">7. Payment Tender Breakdown (INR)</h3>
              <p className="text-[11px] text-slate-500">UPI, Cash, Debit Card & Net Banking splits</p>
            </div>
          </div>
          <div className="h-56 flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paymentStatsData}
                  cx="50%"
                  cy="50%"
                  outerRadius={75}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {paymentStatsData.map((entry, index) => (
                    <Cell key={`pie2-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value: number) => `₹${value.toLocaleString('en-IN')}`} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 8: Monthly Business Growth */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">8. Year-over-Year Enterprise Growth (%)</h3>
              <p className="text-[11px] text-slate-500">Quarterly growth trajectory across B2C & doctor referrals</p>
            </div>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={businessGrowthData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val: number) => `${val}%`} />
                <Line type="monotone" dataKey="growth" stroke="#0f766e" strokeWidth={3} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Real-Time Operational Activity Tables & Queues */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Recent Registrations & Bookings */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600" />
              Recent Patient Registrations
            </h3>
            <button
              onClick={() => onNavigate('patients')}
              className="text-xs text-blue-600 font-semibold hover:underline"
            >
              View All ({patients.length})
            </button>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {patients.slice(0, 4).map((p) => (
              <div key={p.id} className="py-2.5 flex items-center justify-between">
                <div>
                  <div className="font-semibold text-slate-900">{p.name}</div>
                  <div className="text-[11px] text-slate-500">
                    Ref: <strong className="font-mono text-blue-700">{p.refNumber}</strong> • {p.age}Y/{p.gender} • +91 {p.mobile}
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('booking')}
                  className="px-2.5 py-1 bg-slate-100 hover:bg-blue-50 hover:text-blue-600 rounded-lg text-[11px] font-semibold transition"
                >
                  Book Test
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Reports Awaiting Verification (Doctor Action Queue) */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Reports Awaiting Pathologist Authorization
            </h3>
            <button
              onClick={() => onNavigate('verification')}
              className="text-xs text-blue-600 font-semibold hover:underline"
            >
              Verify Queue ({reportsAwaitingVerificationCount})
            </button>
          </div>

          <div className="divide-y divide-slate-100 text-xs">
            {reports.filter(r => r.status === 'AWAITING_VERIFICATION').map((r) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between bg-amber-50/40 px-3 rounded-lg my-1">
                <div>
                  <div className="font-bold text-slate-900">{r.patientName} ({r.patientRef})</div>
                  <div className="text-[11px] text-slate-500">
                    {r.reportNumber} • Tech: {r.technicianName}
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('verification')}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold shadow-xs transition"
                >
                  Review & Sign
                </button>
              </div>
            ))}
            {reportsAwaitingVerificationCount === 0 && (
              <div className="py-6 text-center text-slate-400 text-xs">
                All laboratory reports are verified and up to date.
              </div>
            )}
          </div>
        </div>

      </div>

    </div>
  );
};
