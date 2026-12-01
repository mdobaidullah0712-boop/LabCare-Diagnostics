import React, { useState } from 'react';
import { useLab } from '../../context/LabContext';
import { StaffMember } from '../../types';
import { BadgePercent, Search, Plus, Phone, Mail, Award, Clock, CheckCircle } from 'lucide-react';

export const StaffManagement: React.FC = () => {
  const { staff } = useLab();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredStaff = staff.filter(s =>
    s.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.designation.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.department.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <span className="text-xs font-semibold text-blue-600 uppercase tracking-wider">
            Human Resources & Clinical Credentials
          </span>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">
            Staff & Employee Directory
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Pathologists, Technologists, Phlebotomists, Front-desk, and Financial staff.
          </p>
        </div>
      </div>

      {/* Staff Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredStaff.map((emp) => (
          <div
            key={emp.id}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs hover:shadow-md transition flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-mono text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                  {emp.employeeId}
                </span>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                  {emp.role.replace('_', ' ')}
                </span>
              </div>

              <h3 className="text-base font-bold text-slate-900">
                {emp.name}
              </h3>
              <p className="text-xs font-semibold text-teal-700 mt-0.5">
                {emp.designation}
              </p>
              <p className="text-[11px] text-slate-500">
                {emp.department} • {emp.qualification}
              </p>

              <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                <div className="flex items-center gap-2 font-mono">
                  <Phone className="w-3.5 h-3.5 text-slate-400" />
                  <span>+91 {emp.mobile}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-slate-500">{emp.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span className="text-slate-600 font-medium">{emp.dutySchedule}</span>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-400 text-[10px]">Joined: {emp.joiningDate}</span>
              <span className="flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                <CheckCircle className="w-3.5 h-3.5" /> Active Staff
              </span>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
};
