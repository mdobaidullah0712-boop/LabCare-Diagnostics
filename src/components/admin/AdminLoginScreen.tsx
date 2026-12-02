import React, { useState } from 'react';
import { useLab } from '../../context/LabContext';
import { 
  Lock, 
  User, 
  Key, 
  Eye, 
  EyeOff, 
  AlertCircle, 
  ShieldCheck, 
  Activity, 
  CheckCircle2, 
  X,
  Mail,
  ArrowRight,
  Clock,
  AlertTriangle
} from 'lucide-react';

interface Props {
  onSwitchToPatientPortal: () => void;
}

export const AdminLoginScreen: React.FC<Props> = ({ onSwitchToPatientPortal }) => {
  const { loginStaffUser, settings } = useLab();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  // Inactivity auto-logout notification state
  const [inactivityNotice, setInactivityNotice] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const isTimeout = sessionStorage.getItem('ldms_inactivity_logout') === 'true';
      if (isTimeout) {
        sessionStorage.removeItem('ldms_inactivity_logout');
        return true;
      }
    }
    return false;
  });
  const [inactivityMins] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const mins = sessionStorage.getItem('ldms_inactivity_timeout_mins');
      sessionStorage.removeItem('ldms_inactivity_timeout_mins');
      return mins || '30';
    }
    return '30';
  });

  // Security Policy help modal (strict security mode disables unverified password resets)
  const [showForgotModal, setShowForgotModal] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!identifier.trim() || !password.trim()) {
      setError('Please enter both your registered Email/Mobile and Password.');
      return;
    }

    const res = loginStaffUser(identifier, password);
    if (!res.success) {
      setError(res.error || 'Authentication failed. Please verify your credentials.');
    } else {
      setPassword('');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 text-slate-100 flex flex-col justify-between p-4 sm:p-6 lg:p-8">
      
      {/* Top Bar */}
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between pb-6 border-b border-slate-700/60">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-teal-400 flex items-center justify-center text-white shadow-lg shadow-blue-500/25">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-extrabold text-base sm:text-lg text-white leading-tight">
              {settings.labName}
            </h1>
            <p className="text-[11px] text-teal-400 font-medium">
              Laboratory Information Management System (LIMS)
            </p>
          </div>
        </div>

        <button
          onClick={onSwitchToPatientPortal}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
        >
          <span>Patient Report Portal</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Main Central Card */}
      <div className="max-w-md w-full mx-auto my-8">
        <div className="bg-white text-slate-900 rounded-3xl shadow-2xl p-6 sm:p-8 border border-slate-100">
          
          <div className="text-center mb-6">
            <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-xs border border-blue-100">
              <Lock className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">
              Staff & Admin Authentication
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Authorized clinical personnel, pathologists, and administrators only.
            </p>
          </div>

          {inactivityNotice && (
            <div className="mb-5 p-3.5 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-900 flex items-start gap-2.5 shadow-xs">
              <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="font-bold text-amber-950 block">Session Expired (Auto-Logout)</span>
                <span className="text-[11px] text-amber-800 leading-relaxed">
                  You have been automatically logged out due to {inactivityMins} minutes of inactivity in the portal. Please enter your credentials to sign in again.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setInactivityNotice(false)}
                className="text-amber-500 hover:text-amber-800 p-0.5 rounded transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {error && (
            <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Login Email or Mobile *
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter Your Login Credential"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none transition"
                  required
                />
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-slate-700">
                  Account Password *
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(true)}
                  className="text-[11px] text-blue-600 hover:underline font-semibold cursor-pointer"
                >
                  Need Password Reset?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  placeholder="Enter login password"
                  className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 focus:outline-none font-mono transition"
                  required
                />
                <Key className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              <span>Sign In to System</span>
            </button>

            <div className="pt-2 flex items-center justify-center gap-1.5 text-[11px] text-emerald-700 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Strict Security Mode • Salted SHA-256 &amp; Brute-Force Lockout Active</span>
            </div>
          </form>

        </div>
      </div>

      {/* Footer */}
      <div className="max-w-6xl w-full mx-auto text-center text-xs text-slate-400 pt-6 border-t border-slate-800 flex items-center justify-center">
        <div>
          © {new Date().getFullYear()} {settings.labName} • All System Rights Reserved
        </div>
      </div>

      {/* Strict Security Mode Password Recovery Policy Modal */}
      {showForgotModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-2xl shadow-2xl max-w-md w-full p-6 sm:p-7 relative border border-slate-100">
            <button
              onClick={() => setShowForgotModal(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center mb-5">
              <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-3 border border-blue-200 shadow-xs">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Strict Security Mode: Password Reset Policy
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Unverified public password resets are disabled to prevent unauthorized access to patient medical records.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-700 space-y-2.5 mb-5">
              <div className="flex items-start gap-2">
                <Lock className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-900 block">Locked Out or Forgot Password?</strong>
                  Contact your Laboratory <strong>Super Admin</strong> to reset your credentials securely from <em>Admin &amp; Stuff Management → Reset Password</em>.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Key className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-slate-900 block">Already Signed In?</strong>
                  Open your top-right Profile Menu → <em>Change Account Password</em> and verify your current password.
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowForgotModal(false)}
              className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition cursor-pointer"
            >
              Understood
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
