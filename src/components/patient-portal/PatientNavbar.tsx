import React from 'react';
import { FileText, Calendar } from 'lucide-react';
import { LabSettings } from '../../types';
import labcareEmblem from '../../assets/labcare-emblem.png';

interface Props {
  settings: LabSettings;
  activeSection: string;
  setActiveSection: (sec: string) => void;
  onOpenHomeCollection: () => void;
  onGoToAdmin?: () => void;
}

export const PatientNavbar: React.FC<Props> = ({
  settings,
  activeSection,
  setActiveSection,
  onOpenHomeCollection,
  onGoToAdmin
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-18 py-3">
          
          {/* Logo & Brand */}
          <div 
            onClick={() => setActiveSection('home')} 
            className="flex items-center gap-3 cursor-pointer group"
          >
            <img
              src={labcareEmblem}
              alt={settings.labName}
              className="h-12 w-auto object-contain shrink-0 group-hover:scale-105 transition-transform"
            />
            <div>
              <span className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
                {settings.labName}
                <span className="text-[10px] font-semibold text-teal-700 bg-teal-50 border border-teal-200 px-1.5 py-0.5 rounded">
                  PATIENT PORTAL
                </span>
              </span>
              <p className="text-xs text-slate-500 hidden sm:block">
                Online Diagnostic & Pathology Report Access
              </p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="hidden md:flex items-center gap-1">
            <button
              onClick={() => setActiveSection('home')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                activeSection === 'home' ? 'text-blue-600 bg-blue-50 font-semibold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Home
            </button>
            <button
              onClick={() => setActiveSection('download')}
              className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center gap-1.5 transition ${
                activeSection === 'download' ? 'text-blue-600 bg-blue-50 font-semibold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <FileText className="w-4 h-4 text-blue-600" />
              <span>Download Reports</span>
              {settings.enableDownloadReports === false && (
                <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-1.5 py-0.5 rounded border border-amber-300">
                  Soon Live
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveSection('tests')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                activeSection === 'tests' ? 'text-blue-600 bg-blue-50 font-semibold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Tests & Packages
            </button>
            <button
              onClick={() => setActiveSection('contact')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                activeSection === 'contact' ? 'text-blue-600 bg-blue-50 font-semibold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              Contact & Help
            </button>
          </nav>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              onClick={onOpenHomeCollection}
              className={`flex items-center gap-1.5 text-xs font-semibold px-3.5 py-2 rounded-lg transition ${
                settings.enableBookSampleCollection === false
                  ? 'text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300'
                  : 'text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200'
              }`}
            >
              <Calendar className={`w-3.5 h-3.5 ${settings.enableBookSampleCollection === false ? 'text-amber-600' : 'text-teal-600'}`} />
              <span>Book Home Collection</span>
              {settings.enableBookSampleCollection === false && (
                <span className="text-[9px] bg-amber-200 text-amber-950 font-bold px-1.5 py-0.5 rounded uppercase">
                  Soon Live
                </span>
              )}
            </button>
          </div>

        </div>
      </div>
    </header>
  );
};
