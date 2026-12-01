import React, { useState, useMemo } from 'react';
import { useLab } from '../../context/LabContext';
import { NotificationItem, DispatchedSms } from '../../types';
import { 
  Bell, 
  AlertTriangle, 
  FileText, 
  CheckCircle, 
  CreditCard, 
  Info, 
  Check, 
  Trash2, 
  Smartphone, 
  MessageSquare, 
  Send, 
  Clock, 
  Zap, 
  Key,
  ShieldCheck,
  Search,
  RotateCw,
  Calendar,
  X,
  Filter
} from 'lucide-react';

// Helpers for calendar date formatting and day-by-day basis grouping
const getDayKey = (timestampStr: string): string => {
  try {
    const d = new Date(timestampStr);
    if (isNaN(d.getTime())) return 'UNKNOWN';
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  } catch {
    return 'UNKNOWN';
  }
};

const getTodayDateKey = (): string => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getYesterdayDateKey = (): string => {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatDayHeader = (dateStr: string): string => {
  if (dateStr === 'UNKNOWN') return 'Earlier / Unscheduled Alerts';
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    const todayStr = getTodayDateKey();
    const yesterdayStr = getYesterdayDateKey();

    const formatted = date.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });

    if (dateStr === todayStr) {
      return `Today — ${formatted}`;
    }
    if (dateStr === yesterdayStr) {
      return `Yesterday — ${formatted}`;
    }
    return formatted;
  } catch {
    return dateStr;
  }
};

export const NotificationCenter: React.FC<{ onNavigate: (tab: string) => void }> = ({ onNavigate }) => {
  const { 
    notifications, 
    markNotificationRead, 
    clearAllNotifications,
    deleteNotification,
    deleteNotifications,
    deleteAllNotifications,
    deleteReadNotifications,
    dispatchedSms,
    clearSmsLogs,
    sendManualSms,
    smsGatewaySettings,
    refreshData
  } = useLab();

  const [activeMode, setActiveMode] = useState<'NOTIFICATIONS' | 'SMS_DISPATCH_LOG'>('NOTIFICATIONS');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Real-Time Calendar Date Filter & Search for Notifications (User Request)
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [notifSearch, setNotifSearch] = useState<string>('');

  // Calendar Date Filter & Search for SMS Dispatch Ledger
  const [smsSearch, setSmsSearch] = useState('');
  const [smsSelectedDate, setSmsSelectedDate] = useState('');

  // Manual SMS Send Modal
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualMobile, setManualMobile] = useState('');
  const [manualMsg, setManualMsg] = useState('');
  const [manualSending, setManualSending] = useState(false);
  const [manualResult, setManualResult] = useState<string | null>(null);

  // Filter notifications by type, selected calendar date, and search text
  const filteredNotifs = useMemo(() => {
    return notifications.filter(n => {
      // 1. Notification Type Filter
      if (filterType !== 'ALL' && n.type !== filterType) return false;

      // 2. Calendar / Day Filter
      if (selectedDate) {
        const notifDateKey = getDayKey(n.timestamp);
        if (notifDateKey !== selectedDate) return false;
      }

      // 3. Search query filter
      if (notifSearch.trim()) {
        const q = notifSearch.toLowerCase().trim();
        const matchesTitle = n.title?.toLowerCase().includes(q);
        const matchesMsg = n.message?.toLowerCase().includes(q);
        return matchesTitle || matchesMsg;
      }

      return true;
    });
  }, [notifications, filterType, selectedDate, notifSearch]);

  // Group filtered notifications on an everyday basis (newest date first)
  const groupedNotifsByDay = useMemo(() => {
    const groups: Record<string, NotificationItem[]> = {};

    filteredNotifs.forEach(n => {
      const dayKey = getDayKey(n.timestamp);
      if (!groups[dayKey]) {
        groups[dayKey] = [];
      }
      groups[dayKey].push(n);
    });

    // Sort days descending (most recent day on top)
    const sortedDays = Object.keys(groups).sort((a, b) => b.localeCompare(a));
    return sortedDays.map(dayKey => ({
      dayKey,
      formattedHeader: formatDayHeader(dayKey),
      items: groups[dayKey]
    }));
  }, [filteredNotifs]);

  // Filter SMS by search and calendar date
  const filteredSms = useMemo(() => {
    return dispatchedSms.filter(s => {
      if (smsSelectedDate) {
        const smsDateKey = getDayKey(s.sentAt);
        if (smsDateKey !== smsSelectedDate) return false;
      }

      if (smsSearch.trim()) {
        const q = smsSearch.toLowerCase().trim();
        const matchMobile = s.recipientMobile.includes(q);
        const matchName = s.patientName?.toLowerCase().includes(q);
        const matchRef = s.patientRef?.toLowerCase().includes(q);
        const matchOtp = s.otpCode?.includes(q);
        const matchBody = s.messageBody?.toLowerCase().includes(q);
        return matchMobile || matchName || matchRef || matchOtp || matchBody;
      }

      return true;
    });
  }, [dispatchedSms, smsSelectedDate, smsSearch]);

  const getIcon = (type: NotificationItem['type']) => {
    switch (type) {
      case 'CRITICAL':
        return <AlertTriangle className="w-5 h-5 text-red-600" />;
      case 'REPORT':
        return <FileText className="w-5 h-5 text-emerald-600" />;
      case 'SAMPLE':
        return <CheckCircle className="w-5 h-5 text-purple-600" />;
      case 'PAYMENT':
        return <CreditCard className="w-5 h-5 text-blue-600" />;
      default:
        return <Info className="w-5 h-5 text-slate-500" />;
    }
  };

  const handleSendManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualMobile || !manualMsg) return;
    setManualSending(true);
    const res = await sendManualSms(manualMobile, manualMsg);
    setManualSending(false);
    setManualResult(res.message);
    setManualMobile('');
    setManualMsg('');
    setTimeout(() => {
      setManualResult(null);
      setManualModalOpen(false);
    }, 2000);
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
            Clinical Alerts &amp; Mobile Broadcast Center
          </span>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Notifications &amp; Real Mobile SMS Dispatch Ledger
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setIsRefreshing(true);
              refreshData();
              setTimeout(() => setIsRefreshing(false), 600);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold border border-slate-200 transition"
            title="Refresh Notifications & Alerts"
          >
            <RotateCw className={`w-3.5 h-3.5 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
            <span>Refresh</span>
          </button>

          {activeMode === 'NOTIFICATIONS' ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={clearAllNotifications}
                className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold transition cursor-pointer"
                title="Mark all notifications as read"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Mark All as Read</span>
              </button>

              {notifications.some(n => n.read) && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Delete all ${notifications.filter(n => n.read).length} read notifications?`)) {
                      deleteReadNotifications();
                    }
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 border border-slate-300 hover:bg-amber-50 text-amber-700 rounded-xl text-xs font-semibold transition cursor-pointer"
                  title="Delete all notifications marked as read"
                >
                  <Trash2 className="w-3.5 h-3.5 text-amber-600" />
                  <span>Delete Read ({notifications.filter(n => n.read).length})</span>
                </button>
              )}

              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(`Are you sure you want to delete ALL ${notifications.length} notifications? This cannot be undone.`)) {
                      deleteAllNotifications();
                    }
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 border border-red-200 bg-red-50 hover:bg-red-100 text-red-600 rounded-xl text-xs font-semibold transition cursor-pointer shadow-2xs"
                  title="Delete all notifications"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete All</span>
                </button>
              )}
            </div>
          ) : (
            <>
              <button
                onClick={() => setManualModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-semibold transition shadow-xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send Direct SMS</span>
              </button>

              <button
                onClick={clearSmsLogs}
                className="flex items-center gap-1.5 px-3 py-2 border border-slate-300 hover:bg-red-50 text-red-600 rounded-xl text-xs font-semibold transition"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear SMS Logs</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Main Mode Toggle: Clinical Notifications vs Mobile SMS Dispatch */}
      <div className="flex items-center gap-2 bg-slate-200/60 p-1 rounded-2xl w-fit">
        <button
          onClick={() => setActiveMode('NOTIFICATIONS')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeMode === 'NOTIFICATIONS' 
              ? 'bg-white text-blue-700 shadow-sm' 
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Bell className="w-4 h-4" />
          <span>System Alerts ({notifications.filter(n => !n.read).length} unread)</span>
        </button>

        <button
          onClick={() => setActiveMode('SMS_DISPATCH_LOG')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeMode === 'SMS_DISPATCH_LOG' 
              ? 'bg-purple-600 text-white shadow-sm' 
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Smartphone className="w-4 h-4" />
          <span>Mobile SMS &amp; OTP Forwarding Ledger ({dispatchedSms.length})</span>
        </button>
      </div>

      {/* MODE 1: CLINICAL NOTIFICATIONS */}
      {activeMode === 'NOTIFICATIONS' && (
        <div className="space-y-4">
          
          {/* Top Control Bar: Category Filters & Calendar Date Picker */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
            {/* Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-semibold">
              {[
                { key: 'ALL', label: 'All Alerts', count: notifications.length },
                { key: 'CRITICAL', label: 'Critical', count: notifications.filter(n => n.type === 'CRITICAL').length },
                { key: 'REPORT', label: 'Reports', count: notifications.filter(n => n.type === 'REPORT').length },
                { key: 'SAMPLE', label: 'Samples', count: notifications.filter(n => n.type === 'SAMPLE').length },
                { key: 'PAYMENT', label: 'Payments', count: notifications.filter(n => n.type === 'PAYMENT').length },
                { key: 'INFO', label: 'Info', count: notifications.filter(n => n.type === 'INFO').length }
              ].map((t) => (
                <button
                  key={t.key}
                  onClick={() => setFilterType(t.key)}
                  className={`px-3 py-1.5 rounded-xl whitespace-nowrap transition cursor-pointer flex items-center gap-1.5 ${
                    filterType === t.key 
                      ? 'bg-blue-600 text-white shadow-xs font-bold' 
                      : 'bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <span>{t.label}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                    filterType === t.key ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {t.count}
                  </span>
                </button>
              ))}
            </div>

            {/* Quick Summary Badge */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-500 text-[11px]">
                Showing: <strong className="text-slate-800">{filteredNotifs.length}</strong> Alerts
                {selectedDate && (
                  <span className="text-blue-700 font-bold ml-1">
                    ({formatDayHeader(selectedDate)})
                  </span>
                )}
              </span>
            </div>
          </div>

          {/* Calendar Date Picker & Search Filter Bar (User Request: Notification view every day basis, add calendar) */}
          <div className="p-3 bg-white border border-slate-200 rounded-2xl shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-xs">
            
            {/* Search Box with Red Cross (✕) Clear Button */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={notifSearch}
                onChange={(e) => setNotifSearch(e.target.value)}
                placeholder="Search alerts by title, patient reference, message text..."
                className="w-full pl-9 pr-9 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs outline-none focus:bg-white focus:border-blue-600 transition"
              />
              {notifSearch && (
                <button
                  type="button"
                  onClick={() => setNotifSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-red-100 hover:bg-red-200 text-red-600 flex items-center justify-center transition cursor-pointer"
                  title="Clear Search"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
            </div>

            {/* Calendar Date Selectors & Presets */}
            <div className="flex flex-wrap items-center gap-2">
              
              {/* Quick Presets: All Dates, Today, Yesterday */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setSelectedDate('')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    !selectedDate ? 'bg-white text-blue-700 shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="Show notifications from all days"
                >
                  All Days
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedDate(getTodayDateKey())}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    selectedDate === getTodayDateKey() ? 'bg-blue-600 text-white shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="Filter notifications for Today"
                >
                  Today
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedDate(getYesterdayDateKey())}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    selectedDate === getYesterdayDateKey() ? 'bg-blue-600 text-white shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900'
                  }`}
                  title="Filter notifications for Yesterday"
                >
                  Yesterday
                </button>
              </div>

              {/* Dedicated Calendar Input with Clear Button */}
              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl focus-within:bg-white focus-within:border-blue-600 transition">
                <Calendar className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="text-[11px] font-semibold text-slate-500 hidden sm:inline">Calendar:</span>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="bg-transparent text-xs text-slate-800 outline-none font-medium cursor-pointer"
                  title="Select specific date from calendar"
                />
                {selectedDate && (
                  <button
                    type="button"
                    onClick={() => setSelectedDate('')}
                    className="w-4 h-4 rounded-full bg-red-100 hover:bg-red-200 text-red-600 flex items-center justify-center transition cursor-pointer ml-1"
                    title="Clear Date Filter (Show All Days)"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>

            </div>

          </div>

          {/* EVERY DAY BASIS NOTIFICATION LIST */}
          {groupedNotifsByDay.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 text-xs shadow-2xs">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <Calendar className="w-6 h-6" />
              </div>
              <p className="font-bold text-slate-700 text-sm">No notifications found</p>
              <p className="text-slate-500 mt-1 max-w-md mx-auto">
                {selectedDate 
                  ? `No clinical alerts recorded for ${formatDayHeader(selectedDate)}. Please choose another day from the calendar or click below to view all days.`
                  : 'No clinical alerts match your current filter criteria.'
                }
              </p>
              {(selectedDate || notifSearch || filterType !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDate('');
                    setNotifSearch('');
                    setFilterType('ALL');
                  }}
                  className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition shadow-xs cursor-pointer"
                >
                  Reset All Filters (View All Days)
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {groupedNotifsByDay.map((group) => (
                <div key={group.dayKey} className="space-y-2">
                  
                  {/* Daily Basis Sticky Header Banner */}
                  <div className="sticky top-0 z-10 bg-slate-100/95 backdrop-blur-xs px-4 py-2.5 rounded-xl border border-slate-200 flex items-center justify-between shadow-2xs">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold shadow-2xs">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 text-xs sm:text-sm">
                          {group.formattedHeader}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 text-[11px]">
                      <span className="font-semibold text-slate-600 bg-white border border-slate-200 px-2.5 py-0.5 rounded-full shadow-2xs">
                        {group.items.length} {group.items.length === 1 ? 'Alert' : 'Alerts'}
                      </span>
                      {group.items.filter(i => !i.read).length > 0 && (
                        <span className="font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded-full">
                          {group.items.filter(i => !i.read).length} Unread
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (window.confirm(`Delete all ${group.items.length} alerts for ${group.formattedHeader}?`)) {
                            deleteNotifications(group.items.map(i => i.id));
                          }
                        }}
                        className="flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition border border-slate-200 hover:border-red-200 bg-white shadow-2xs cursor-pointer ml-1"
                        title={`Delete all alerts for ${group.formattedHeader}`}
                      >
                        <Trash2 className="w-3 h-3 text-red-500" />
                        <span className="hidden sm:inline">Delete Day</span>
                      </button>
                    </div>
                  </div>

                  {/* List of Notifications for this Day */}
                  <div className="bg-white rounded-2xl border border-slate-200 shadow-xs divide-y divide-slate-100 overflow-hidden">
                    {group.items.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => {
                          markNotificationRead(n.id);
                          if (n.linkTab) onNavigate(n.linkTab);
                        }}
                        className={`p-4 sm:p-5 flex items-start justify-between gap-4 cursor-pointer hover:bg-slate-50/80 transition ${
                          !n.read ? 'bg-blue-50/30' : ''
                        }`}
                      >
                        <div className="flex items-start gap-3.5">
                          <div className={`p-2 rounded-xl flex items-center justify-center shrink-0 ${
                            n.type === 'CRITICAL' ? 'bg-red-100 text-red-600' :
                            n.type === 'REPORT' ? 'bg-emerald-100 text-emerald-600' :
                            n.type === 'SAMPLE' ? 'bg-purple-100 text-purple-600' :
                            n.type === 'PAYMENT' ? 'bg-blue-100 text-blue-600' : 'bg-slate-100 text-slate-600'
                          }`}>
                            {getIcon(n.type)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-bold text-slate-900 text-xs sm:text-sm">{n.title}</h4>
                              {!n.read && (
                                <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                              )}
                              <span className={`text-[10px] font-bold px-2 py-0.2 rounded-full ${
                                n.type === 'CRITICAL' ? 'bg-red-50 text-red-700 border border-red-200' :
                                n.type === 'REPORT' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                                n.type === 'SAMPLE' ? 'bg-purple-50 text-purple-700 border border-purple-200' :
                                n.type === 'PAYMENT' ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-slate-100 text-slate-600'
                              }`}>
                                {n.type}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">{n.message}</p>
                            <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono mt-1.5">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>{new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
                              <span>•</span>
                              <span>{new Date(n.timestamp).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {n.linkTab && (
                            <button 
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                markNotificationRead(n.id);
                                onNavigate(n.linkTab!);
                              }}
                              className="px-3 py-1.5 bg-slate-100 hover:bg-blue-50 text-blue-700 font-semibold rounded-lg text-xs whitespace-nowrap transition cursor-pointer"
                            >
                              Open
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteNotification(n.id);
                            }}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer border border-transparent hover:border-red-200"
                            title="Delete this alert"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                </div>
              ))}
            </div>
          )}

        </div>
      )}

      {/* MODE 2: MOBILE SMS & REAL OTP DISPATCH LEDGER */}
      {activeMode === 'SMS_DISPATCH_LOG' && (
        <div className="space-y-4">
          
          {/* Active Gateway Status Info Bar */}
          <div className="bg-gradient-to-r from-purple-900 via-slate-900 to-slate-900 text-white p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-300">
                <Smartphone className="w-4 h-4" />
              </div>
              <div>
                <span className="font-bold text-white block">
                  Gateway Provider: {smsGatewaySettings.provider} ({smsGatewaySettings.enabled ? 'Live Forwarding Active' : 'Disabled'})
                </span>
                <span className="text-[11px] text-slate-300">
                  DLT Header: {smsGatewaySettings.senderId} • Template: {smsGatewaySettings.dltTemplateId}
                </span>
              </div>
            </div>

            <button
              onClick={() => onNavigate('settings')}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-purple-300 rounded-xl text-xs font-semibold border border-purple-500/30 transition"
            >
              Configure Gateway API Keys
            </button>
          </div>

          {/* Search bar & Calendar Date Filter for SMS Dispatch Ledger */}
          <div className="p-3 bg-white border border-slate-200 rounded-2xl shadow-2xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 text-xs">
            
            {/* Search Input with Red Cross Clear Button */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={smsSearch}
                onChange={(e) => setSmsSearch(e.target.value)}
                placeholder="Search by Mobile Number (+91...), Patient Name, Reference Number, or OTP Code..."
                className="w-full pl-10 pr-9 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs outline-none focus:bg-white focus:border-purple-600 transition font-mono"
              />
              {smsSearch && (
                <button
                  type="button"
                  onClick={() => setSmsSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-red-100 hover:bg-red-200 text-red-600 flex items-center justify-center transition cursor-pointer"
                  title="Clear SMS Search"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
            </div>

            {/* Calendar Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setSmsSelectedDate('')}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    !smsSelectedDate ? 'bg-white text-purple-700 shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Days
                </button>
                <button
                  type="button"
                  onClick={() => setSmsSelectedDate(getTodayDateKey())}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    smsSelectedDate === getTodayDateKey() ? 'bg-purple-600 text-white shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setSmsSelectedDate(getYesterdayDateKey())}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    smsSelectedDate === getYesterdayDateKey() ? 'bg-purple-600 text-white shadow-2xs font-bold' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Yesterday
                </button>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-xl focus-within:bg-white focus-within:border-purple-600 transition">
                <Calendar className="w-4 h-4 text-purple-600 shrink-0" />
                <span className="text-[11px] font-semibold text-slate-500 hidden sm:inline">Calendar:</span>
                <input
                  type="date"
                  value={smsSelectedDate}
                  onChange={(e) => setSmsSelectedDate(e.target.value)}
                  className="bg-transparent text-xs text-slate-800 outline-none font-medium cursor-pointer"
                />
                {smsSelectedDate && (
                  <button
                    type="button"
                    onClick={() => setSmsSelectedDate('')}
                    className="w-4 h-4 rounded-full bg-red-100 hover:bg-red-200 text-red-600 flex items-center justify-center transition cursor-pointer ml-1"
                    title="Clear Date Filter"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            </div>

          </div>

          {/* Dispatched Messages Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Message ID</th>
                    <th className="py-3 px-4">Recipient Phone</th>
                    <th className="py-3 px-4">Patient / Ref</th>
                    <th className="py-3 px-4">Generated OTP</th>
                    <th className="py-3 px-4">SMS Body / Text</th>
                    <th className="py-3 px-4">Gateway Status</th>
                    <th className="py-3 px-4">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSms.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-slate-400">
                        No mobile SMS records located. Search patient reports on the patient portal to generate live OTP dispatches.
                      </td>
                    </tr>
                  ) : (
                    filteredSms.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3 px-4 font-mono font-bold text-slate-800">
                          {s.id}
                        </td>
                        <td className="py-3 px-4 font-mono font-semibold text-slate-900">
                          +91 {s.recipientMobile}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-semibold text-slate-900 block">{s.patientName}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{s.patientRef}</span>
                        </td>
                        <td className="py-3 px-4">
                          {s.otpCode ? (
                            <span className="font-mono font-extrabold text-xs px-2 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300">
                              {s.otpCode}
                            </span>
                          ) : (
                            <span className="text-slate-400 font-mono">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 max-w-xs text-slate-600 text-[11px] truncate" title={s.messageBody}>
                          {s.messageBody}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            s.status === 'DELIVERED' ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' :
                            s.status === 'SENT' ? 'bg-blue-100 text-blue-800 border border-blue-200' :
                            s.status === 'SIMULATED' ? 'bg-purple-100 text-purple-800 border border-purple-200' :
                            'bg-red-100 text-red-800 border border-red-200'
                          }`}>
                            <span className="w-1.5 h-1.5 rounded-full bg-current" />
                            {s.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono text-[10px] text-slate-500 whitespace-nowrap">
                          {new Date(s.sentAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}

      {/* Manual SMS Send Modal */}
      {manualModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 border border-slate-200 animate-in fade-in zoom-in duration-150">
            <h3 className="text-base font-bold text-slate-900 mb-1 flex items-center gap-2">
              <Send className="w-4 h-4 text-purple-600" />
              Dispatch Direct Mobile SMS
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Send an instant custom SMS notification via configured gateway to any recipient mobile number.
            </p>

            <form onSubmit={handleSendManual} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Recipient Mobile Number *</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 font-mono font-bold text-slate-400">+91</span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    value={manualMobile}
                    onChange={(e) => setManualMobile(e.target.value.replace(/\D/g, ''))}
                    placeholder="Enter 10-digit number"
                    className="w-full pl-11 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl font-mono text-xs outline-none focus:border-purple-600"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">SMS Message Body *</label>
                <textarea
                  required
                  rows={3}
                  value={manualMsg}
                  onChange={(e) => setManualMsg(e.target.value)}
                  placeholder="e.g. Your test report is ready for collection at LabCare Diagnostics counter."
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs outline-none focus:border-purple-600"
                />
              </div>

              {manualResult && (
                <div className="p-2.5 bg-emerald-100 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-1.5">
                  <Check className="w-4 h-4" />
                  <span>{manualResult}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setManualModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={manualSending || manualMobile.length !== 10}
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 text-white font-bold rounded-xl flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{manualSending ? 'Sending...' : 'Dispatch SMS'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
