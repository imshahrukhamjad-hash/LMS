import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { 
  Users, UserPlus, UserX, UserCheck, Search, Trash2, 
  ShieldAlert, ShieldCheck, Mail, Calendar, BookOpen, 
  Filter, X, RefreshCw, CheckCircle, AlertCircle
} from 'lucide-react';

// ---------- Confirmation Modal ----------
const ConfirmActionModal = ({ student, action, onConfirm, onCancel, loading }) => (
  <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} />
    <div className="relative bg-white rounded-3xl shadow-2xl border border-gray-100 w-full max-w-md p-8 animate-in fade-in zoom-in-95 duration-200">
      <div className="flex flex-col items-center text-center gap-4">
        <div className={`w-16 h-16 ${action === 'delete' ? 'bg-red-50 text-red-500' : 'bg-orange-50 text-orange-500'} rounded-2xl flex items-center justify-center border border-current opacity-20`}>
          {action === 'delete' ? <Trash2 size={32} /> : <ShieldAlert size={32} />}
        </div>
        <div>
          <h3 className="text-xl font-black uppercase italic tracking-tighter text-gray-900">
            {action === 'delete' ? 'Delete Student?' : student.isBlocked ? 'Unblock Student?' : 'Block Student?'}
          </h3>
          <p className="text-sm text-gray-500 mt-2 font-medium">
            Are you sure you want to {action === 'delete' ? 'permanently delete' : student.isBlocked ? 'unblock' : 'block'}{' '}
            <span className="font-black text-gray-800">{student?.name}</span>?
          </p>
        </div>
        <div className="flex gap-3 w-full mt-2">
          <button onClick={onCancel} disabled={loading} className="flex-1 py-3 rounded-2xl border border-gray-200 text-gray-700 font-black text-xs uppercase tracking-widest hover:bg-gray-50 transition-all">
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={loading}
            className={`flex-1 py-3 rounded-2xl text-white font-black text-xs uppercase tracking-widest transition-all shadow-lg flex items-center justify-center gap-2 ${
              action === 'delete' ? 'bg-red-600 hover:bg-red-700 shadow-red-100' : 'bg-orange-600 hover:bg-orange-700 shadow-orange-100'
            }`}
          >
            {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : action === 'delete' ? 'Delete' : student.isBlocked ? 'Unblock' : 'Block'}
          </button>
        </div>
      </div>
    </div>
  </div>
);

const StudentsManagement = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [toConfirm, setToConfirm] = useState(null); // {student, action: 'block'|'delete'}
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/user/students');
      setStudents(res.data);
    } catch (err) {
      showToast('Failed to load students', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleAction = async () => {
    if (!toConfirm) return;
    const { student, action } = toConfirm;
    setActionLoading(true);
    try {
      if (action === 'delete') {
        await axios.delete(`/user/${student._id}`);
        setStudents(prev => prev.filter(s => s._id !== student._id));
        showToast('Student deleted successfully');
      } else {
        const res = await axios.put(`/user/toggle-block/${student._id}`);
        setStudents(prev => prev.map(s => s._id === student._id ? { ...s, isBlocked: !s.isBlocked } : s));
        showToast(res.data.message);
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Action failed', 'error');
    } finally {
      setActionLoading(false);
      setToConfirm(null);
    }
  };

  const filtered = useMemo(() => {
    return students.filter(s => 
      s.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [students, searchTerm]);

  const stats = {
    total: students.length,
    active: students.filter(s => !s.isBlocked).length,
    blocked: students.filter(s => s.isBlocked).length
  };

  if (loading && students.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <div className="w-12 h-12 border-4 border-purple-100 border-t-purple-600 rounded-full animate-spin" />
        <p className="text-xs font-black uppercase tracking-widest text-gray-400">Synchronizing Students Database...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-[99999] flex items-center gap-3 px-6 py-4 rounded-2xl shadow-2xl border font-bold text-sm animate-in slide-in-from-right-10 duration-300 ${
          toast.type === 'success' ? 'bg-green-50 border-green-200 text-green-800' : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          {toast.type === 'success' ? <CheckCircle size={18} /> : <AlertCircle size={18} />}
          {toast.message}
        </div>
      )}

      {/* Confirmation Modal */}
      {toConfirm && (
        <ConfirmActionModal
          student={toConfirm.student}
          action={toConfirm.action}
          onConfirm={handleAction}
          onCancel={() => setToConfirm(null)}
          loading={actionLoading}
        />
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-4xl font-black italic uppercase tracking-tighter text-gray-900 leading-none">
            Students Management
          </h2>
          <p className="text-gray-500 text-sm mt-3 font-medium flex items-center gap-2">
            <Users size={16} className="text-purple-500" />
            Oversee learner accounts, access privileges, and enrollment activity
          </p>
        </div>
        <button
          onClick={fetchStudents}
          className="flex items-center gap-2 bg-white border border-gray-200 px-5 py-3 rounded-2xl text-xs font-black uppercase tracking-widest text-gray-600 hover:bg-gray-50 transition-all shadow-sm active:scale-95"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Sync Data
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {[
          { label: 'Total Learners', value: stats.total, icon: <Users size={24} />, color: 'text-purple-600', bg: 'bg-purple-50' },
          { label: 'Active Access', value: stats.active, icon: <UserCheck size={24} />, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Blocked Accounts', value: stats.blocked, icon: <UserX size={24} />, color: 'text-rose-600', bg: 'bg-rose-50' },
        ].map((s, i) => (
          <div key={i} className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm flex items-center gap-5 hover:shadow-md transition-all group">
            <div className={`w-14 h-14 rounded-2xl ${s.bg} ${s.color} flex items-center justify-center group-hover:scale-110 transition-transform`}>
              {s.icon}
            </div>
            <div>
              <p className="text-3xl font-black italic tracking-tighter text-gray-900 leading-none">{s.value}</p>
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mt-2">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Search Bar */}
      <div className="relative group">
        <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-purple-500 transition-colors" size={20} />
        <input
          type="text"
          placeholder="Search by student name or email address..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full pl-14 pr-6 py-4 bg-white border border-gray-100 rounded-[2rem] text-sm font-medium focus:outline-none focus:ring-4 focus:ring-purple-500/5 focus:border-purple-300 transition-all shadow-sm placeholder:text-gray-300"
        />
        {searchTerm && (
          <button onClick={() => setSearchTerm('')} className="absolute right-5 top-1/2 -translate-y-1/2 text-gray-300 hover:text-gray-500">
            <X size={18} />
          </button>
        )}
      </div>

      {/* Main Content Area */}
      <div className="bg-white md:rounded-[3rem] md:border md:border-gray-100 md:shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-20 flex flex-col items-center text-center px-6">
            <div className="w-20 h-20 bg-gray-50 rounded-[2rem] flex items-center justify-center mb-6 border border-gray-100">
              <Search size={32} className="text-gray-200" />
            </div>
            <h3 className="text-xl font-black uppercase italic tracking-tighter text-gray-400">Learner Not Found</h3>
            <p className="text-sm text-gray-300 font-medium max-w-xs mt-2">No students match your current search criteria. Try a different query.</p>
          </div>
        ) : (
          <>
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full">
                <thead className="bg-[#1c1d1f] text-white">
                  <tr>
                    <th className="px-8 py-6 text-left text-[10px] font-black uppercase tracking-widest">Student Details</th>
                    <th className="px-8 py-6 text-left text-[10px] font-black uppercase tracking-widest">Enrolled In</th>
                    <th className="px-8 py-6 text-left text-[10px] font-black uppercase tracking-widest">Join Date</th>
                    <th className="px-8 py-6 text-left text-[10px] font-black uppercase tracking-widest">Account Status</th>
                    <th className="px-8 py-6 text-center text-[10px] font-black uppercase tracking-widest">Quick Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map(student => (
                    <tr key={student._id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-2xl bg-purple-100 border border-purple-200 flex items-center justify-center text-purple-700 font-black text-lg">
                            {student.name?.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-black text-gray-900 text-sm truncate uppercase tracking-tight">{student.name}</p>
                            <div className="flex items-center gap-1.5 text-gray-400 text-[11px] font-medium mt-0.5">
                              <Mail size={10} />
                              <span className="truncate">{student.email}</span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-2 bg-gray-50 w-fit px-3 py-1.5 rounded-xl border border-gray-100">
                          <BookOpen size={12} className="text-gray-400" />
                          <span className="text-xs font-black text-gray-700 uppercase tracking-tighter">
                            {student.enrollmentCount || 0} Courses
                          </span>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-2 text-gray-500">
                          <Calendar size={14} className="opacity-40" />
                          <span className="text-xs font-bold leading-none">
                            {new Date(student.createdAt).toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className={`px-4 py-1.5 rounded-full w-fit text-[9px] font-black uppercase tracking-widest border flex items-center gap-2 ${
                          student.isBlocked 
                            ? 'bg-rose-50 border-rose-100 text-rose-600' 
                            : 'bg-emerald-50 border-emerald-100 text-emerald-600'
                        }`}>
                          <div className={`w-1.5 h-1.5 rounded-full ${student.isBlocked ? 'bg-rose-500' : 'bg-emerald-500 animate-pulse'}`} />
                          {student.isBlocked ? 'Access Restricted' : 'Active Member'}
                        </div>
                      </td>
                      <td className="px-8 py-5 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button
                            onClick={() => setToConfirm({student, action: 'block'})}
                            className={`px-4 py-2.5 rounded-2xl border transition-all flex items-center gap-2 font-black text-[10px] uppercase tracking-widest active:scale-95 shadow-sm ${
                              student.isBlocked 
                                ? 'bg-emerald-600 border-emerald-500 text-white hover:bg-emerald-700 shadow-emerald-100' 
                                : 'bg-rose-50 border-rose-100 text-rose-600 hover:bg-rose-600 hover:text-white shadow-rose-50'
                            }`}
                            title={student.isBlocked ? 'Restore Access' : 'Suspend Access'}
                          >
                            {student.isBlocked ? (
                              <>
                                <ShieldCheck size={16} />
                                <span>Unlock</span>
                              </>
                            ) : (
                              <>
                                <ShieldAlert size={16} />
                                <span>Lock</span>
                              </>
                            )}
                          </button>
                          
                          <button
                            onClick={() => setToConfirm({student, action: 'delete'})}
                            className="p-3 bg-gray-50 border border-gray-100 text-gray-400 hover:bg-rose-600 hover:text-white hover:border-rose-600 rounded-2xl transition-all shadow-sm active:scale-95"
                            title="Purge Account"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card Layout */}
            <div className="md:hidden flex flex-col gap-4 p-4">
              {filtered.map(student => (
                <div key={student._id} className={`bg-white rounded-[2.5rem] border p-6 shadow-sm relative overflow-hidden transition-all ${
                  student.isBlocked ? 'border-rose-100' : 'border-gray-100'
                }`}>
                  {student.isBlocked && <div className="absolute top-0 right-0 w-2 h-full bg-rose-500/20" />}
                  
                  <div className="flex items-start justify-between mb-6">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 font-black text-2xl shadow-sm">
                        {student.name?.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-black text-gray-900 uppercase italic leading-tight">{student.name}</h4>
                        <p className="text-xs text-gray-400 font-medium truncate max-w-[150px]">{student.email}</p>
                      </div>
                    </div>
                    <div className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border ${
                      student.isBlocked ? 'bg-rose-50 border-rose-100 text-rose-600' : 'bg-emerald-50 border-emerald-100 text-emerald-600'
                    }`}>
                      {student.isBlocked ? 'Blocked' : 'Active'}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mb-6">
                    <div className="bg-gray-50 rounded-2xl p-3 border border-gray-100/50">
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Courses</p>
                      <p className="text-sm font-black text-gray-700 italic">{student.enrollmentCount || 0} Modules</p>
                    </div>
                    <div className="bg-gray-50 rounded-2xl p-3 border border-gray-100/50">
                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Joined</p>
                      <p className="text-sm font-black text-gray-700 italic">{new Date(student.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</p>
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <button
                      onClick={() => setToConfirm({student, action: 'block'})}
                      className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-3xl font-black text-[10px] uppercase tracking-widest transition-all active:scale-95 shadow-md ${
                        student.isBlocked 
                          ? 'bg-emerald-600 text-white shadow-emerald-100 hover:bg-emerald-700' 
                          : 'bg-rose-50 border border-rose-100 text-rose-600 hover:bg-rose-600 hover:text-white shadow-rose-50'
                      }`}
                    >
                      {student.isBlocked ? (
                        <>
                          <ShieldCheck size={16} />
                          <span>Restore Access</span>
                        </>
                      ) : (
                        <>
                          <ShieldAlert size={16} />
                          <span>Suspend Access</span>
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => setToConfirm({student, action: 'delete'})}
                      className="w-16 flex items-center justify-center py-4 bg-gray-50 text-gray-400 border border-gray-100 rounded-3xl active:bg-rose-600 active:text-white active:border-rose-600 transition-all shadow-sm"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default StudentsManagement;
