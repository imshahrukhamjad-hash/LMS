import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { 
  Users, UserCheck, UserX, UserPlus, Search, Trash2, 
  ShieldAlert, ShieldCheck, Mail, Calendar, BookOpen, 
  Filter, X, RefreshCw, CheckCircle, AlertCircle,
  FileCheck, FileX, ExternalLink, Shield, Award,
  Clock, Check, MoreVertical
} from 'lucide-react';

// ---------- Confirmation Modal ----------
const ConfirmActionModal = ({ teacher, action, onConfirm, onCancel, loading }) => (
  <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} />
    <div className="relative bg-white rounded-[2.5rem] shadow-2xl border border-gray-100 w-full max-w-sm p-8 animate-in fade-in zoom-in-95 duration-200 text-center">
      <div className={`w-20 h-20 mx-auto rounded-3xl mb-6 flex items-center justify-center border-2 ${
        action === 'delete' ? 'bg-red-50 border-red-100 text-red-500' : 
        action === 'approve' ? 'bg-emerald-50 border-emerald-100 text-emerald-500' :
        'bg-orange-50 border-orange-100 text-orange-500'
      }`}>
        {action === 'delete' ? <Trash2 size={36} /> : action === 'approve' ? <FileCheck size={36} /> : <ShieldAlert size={36} />}
      </div>
      <h3 className="text-xl font-black uppercase italic tracking-tighter text-gray-900 mb-2">
        {action === 'delete' ? 'Delete Instructor?' : 
         action === 'approve' ? 'Verify Instructor?' : 
         teacher.isBlocked ? 'Unlock Instructor?' : 'Lock Instructor?'}
      </h3>
      <p className="text-sm text-gray-400 font-medium leading-relaxed mb-8">
        Are you sure you want to {action === 'delete' ? 'permanently remove' : action === 'approve' ? 'verify the credentials of' : teacher.isBlocked ? 'restore access for' : 'suspend'}{' '}
        <span className="font-black text-gray-800">{teacher?.name}</span>?
      </p>
      <div className="grid grid-cols-2 gap-3">
        <button onClick={onCancel} disabled={loading} className="py-4 rounded-2xl border border-gray-100 text-gray-500 font-black text-[10px] uppercase tracking-widest hover:bg-gray-50 transition-all">
          Cancel
        </button>
        <button
          onClick={onConfirm}
          disabled={loading}
          className={`py-4 rounded-2xl text-white font-black text-[10px] uppercase tracking-widest transition-all shadow-lg flex items-center justify-center gap-2 ${
            action === 'delete' ? 'bg-red-600 hover:bg-red-700 shadow-red-100' : 
            action === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-100' :
            'bg-orange-600 hover:bg-orange-700 shadow-orange-100'
          }`}
        >
          {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : 'Confirm'}
        </button>
      </div>
    </div>
  </div>
);

const TeachersManagement = () => {
  const [teachers, setTeachers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [toConfirm, setToConfirm] = useState(null); // {teacher, action}
  const [selectedAppeal, setSelectedAppeal] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    fetchTeachers();
  }, []);

  const fetchTeachers = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/user/teachers');
      const data = res.data;
      if (data && Array.isArray(data)) setTeachers(data);
      else if (data && data.teachers && Array.isArray(data.teachers)) setTeachers(data.teachers);
      else setTeachers([]);
    } catch (err) {
      showToast('Connection failed', 'error');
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
    const { teacher, action } = toConfirm;
    setActionLoading(true);
    try {
      if (action === 'delete') {
        await axios.delete(`/user/${teacher._id}`);
        setTeachers(prev => prev.filter(t => t._id !== teacher._id));
        showToast('Instructor purged');
      } else if (action === 'approve') {
        await axios.put(`/user/approve-teacher/${teacher._id}`);
        setTeachers(prev => prev.map(t => t._id === teacher._id ? { ...t, isApproved: true } : t));
        showToast('Instructor verified');
      } else {
        const res = await axios.put(`/user/toggle-block/${teacher._id}`);
        setTeachers(prev => prev.map(t => t._id === teacher._id ? { ...t, isBlocked: !t.isBlocked } : t));
        showToast(res.data.message);
      }
    } catch (err) {
      showToast('Action failed', 'error');
    } finally {
      setActionLoading(false);
      setToConfirm(null);
    }
  };

  const handleAppealDecision = async (teacherId, decision) => {
    setActionLoading(true);
    try {
       await axios.put(`/user/handle-unblock/${teacherId}`, { action: decision });
       showToast(`Appeal ${decision === 'approved' ? 'Approved' : 'Rejected'}`);
       setSelectedAppeal(null);
       fetchTeachers();
    } catch (err) {
       showToast('Appeal process failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const filtered = useMemo(() => {
    return teachers.filter(t => 
      t.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.email?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [teachers, searchTerm]);

  const stats = {
    total: teachers.length,
    verified: teachers.filter(t => t.isApproved).length,
    pending: teachers.filter(t => !t.isApproved).length,
    appeals: teachers.filter(t => t.unblockAppealStatus === 'pending').length
  };

  if (loading && teachers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-14 h-14 border-4 border-gray-100 border-t-blue-600 rounded-full animate-spin" />
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Synchronizing registry...</p>
      </div>
    );
  }

  return (
    <div className="space-y-10 animate-in fade-in duration-500">
      
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-[99999] flex items-center gap-4 px-6 py-5 rounded-[2rem] shadow-2xl border font-black text-xs uppercase tracking-widest animate-in slide-in-from-right-10 duration-300 ${
          toast.type === 'success' ? 'bg-emerald-50 border-emerald-100 text-emerald-800' : 'bg-rose-50 border-rose-100 text-rose-800'
        }`}>
          {toast.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
          {toast.message}
        </div>
      )}

      {/* Confirmation Modal */}
      {toConfirm && (
        <ConfirmActionModal
          teacher={toConfirm.teacher}
          action={toConfirm.action}
          onConfirm={handleAction}
          onCancel={() => setToConfirm(null)}
          loading={actionLoading}
        />
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div>
          <h2 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter text-gray-900 leading-none">
            Instructors Hub
          </h2>
          <div className="flex items-center gap-3 mt-4">
             <span className="flex items-center gap-2 bg-blue-50 text-blue-600 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border border-blue-100">
               <Shield size={10} />
               Security Tier: High
             </span>
             <p className="text-gray-400 text-xs font-medium italic">V2 Moderation Engine</p>
          </div>
        </div>
        <button
          onClick={fetchTeachers}
          className="flex items-center gap-2 bg-white border border-gray-100 px-6 py-4 rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest text-gray-500 hover:bg-gray-50 transition-all shadow-sm active:scale-95"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Sync
        </button>
      </div>

      {/* Stats Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        {[
          { label: 'Total Experts', value: stats.total, icon: <Users size={20} />, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Verified', value: stats.verified, icon: <Award size={20} />, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Pending', value: stats.pending, icon: <Clock size={20} />, color: 'text-orange-600', bg: 'bg-orange-50' },
          { label: 'Open Appeals', value: stats.appeals, icon: <AlertCircle size={20} />, color: 'text-rose-600', bg: 'bg-rose-50' },
        ].map((s, i) => (
          <div key={i} className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm flex flex-col md:flex-row md:items-center gap-4 hover:shadow-md transition-all group">
            <div className={`w-12 h-12 md:w-14 md:h-14 rounded-2xl ${s.bg} ${s.color} flex items-center justify-center shrink-0`}>
              {s.icon}
            </div>
            <div>
              <p className="text-3xl font-black italic tracking-tighter text-gray-900 leading-none">{s.value}</p>
              <p className="text-[9px] font-black uppercase tracking-widest text-gray-400 mt-2">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Search Bar */}
      <div className="relative group">
        <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-blue-500 transition-colors" size={22} />
        <input
          type="text"
          placeholder="Lookup instructor by name or email..."
          value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)}
          className="w-full pl-16 pr-8 py-5 bg-white border border-gray-100 rounded-[2.5rem] text-sm font-medium focus:outline-none focus:ring-8 focus:ring-blue-500/5 focus:border-blue-300 transition-all shadow-sm placeholder:text-gray-300"
        />
      </div>

      {/* Desktop Table View */}
      <div className="hidden lg:block bg-white rounded-[3rem] border border-gray-100 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-[#1c1d1f] text-white">
            <tr>
              <th className="px-8 py-7 text-left text-[10px] font-black uppercase tracking-[0.2em] opacity-80">Expert Meta</th>
              <th className="px-8 py-7 text-center text-[10px] font-black uppercase tracking-[0.2em] opacity-80">Catalog</th>
              <th className="px-8 py-7 text-left text-[10px] font-black uppercase tracking-[0.2em] opacity-80">Verification</th>
              <th className="px-8 py-7 text-left text-[10px] font-black uppercase tracking-[0.2em] opacity-80">Moderation</th>
              <th className="px-8 py-7 text-center text-[10px] font-black uppercase tracking-[0.2em] opacity-80">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {filtered.length === 0 ? (
              <tr><td colSpan={5} className="py-24 text-center text-gray-300 font-black uppercase tracking-widest text-xs italic">No Registry Found</td></tr>
            ) : (
              filtered.map(teacher => (
                <tr key={teacher._id} className={`group hover:bg-gray-50/50 transition-colors ${teacher.dashboardBlocked ? 'bg-rose-50/20' : ''}`}>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 font-black text-xl shadow-sm">
                        {teacher.name?.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-black text-gray-900 text-sm truncate uppercase tracking-tight flex items-center gap-2">
                          {teacher.name}
                          {teacher.dashboardBlocked && <div className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />}
                        </p>
                        <p className="text-gray-400 text-[11px] font-medium mt-1 truncate">{teacher.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-center">
                    <p className="text-xl font-black italic text-gray-900 leading-none">{teacher.courseCount || 0}</p>
                    <p className="text-[8px] font-black uppercase tracking-[0.2em] text-gray-400 mt-2">Modules</p>
                  </td>
                  <td className="px-8 py-6">
                    <span className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border shadow-sm ${
                      teacher.isApproved ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-orange-50 border-orange-100 text-orange-600'
                    }`}>
                      <div className={`w-1.5 h-1.5 rounded-full ${teacher.isApproved ? 'bg-emerald-600' : 'bg-orange-600 animate-pulse'}`} />
                      {teacher.isApproved ? 'Verified' : 'Pending'}
                    </span>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex flex-col gap-2">
                      {teacher.unblockAppealStatus === 'pending' ? (
                        <button onClick={() => setSelectedAppeal(teacher)} className="bg-blue-600 text-white font-black px-4 py-2 rounded-xl hover:bg-blue-700 transition-all text-[9px] uppercase tracking-widest shadow-lg shadow-blue-100">Review Appeal</button>
                      ) : teacher.dashboardBlocked ? (
                        <div className="flex items-center gap-2 px-4 py-1.5 bg-rose-600 text-white rounded-full w-fit shadow-md shadow-rose-100">
                           <ShieldAlert size={12} />
                           <span className="text-[9px] font-black uppercase tracking-widest">Locked ({teacher.violationsCount || 0})</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-emerald-600 px-4 py-1.5 bg-emerald-50 rounded-full w-fit border border-emerald-100">
                           <ShieldCheck size={12} />
                           <span className="text-[9px] font-black uppercase tracking-widest">Compliant</span>
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-8 py-6 text-center">
                    <div className="flex items-center justify-center gap-2">
                       {!teacher.isApproved && (
                         <button 
                           onClick={() => setToConfirm({teacher, action: 'approve'})} 
                           className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-600 hover:bg-emerald-600 hover:text-white rounded-2xl transition-all shadow-sm hover:shadow-emerald-100 active:scale-95" 
                           title="Verify Expert"
                         >
                           <UserCheck size={18} />
                         </button>
                       )}
                       
                       <button 
                         onClick={() => setToConfirm({teacher, action: 'block'})} 
                         className={`px-4 py-2.5 rounded-2xl border transition-all flex items-center gap-2 font-black text-[10px] uppercase tracking-widest active:scale-95 shadow-sm ${
                           teacher.isBlocked 
                             ? 'bg-emerald-600 border-emerald-500 text-white hover:bg-emerald-700 shadow-emerald-100' 
                             : 'bg-rose-50 border-rose-100 text-rose-600 hover:bg-rose-600 hover:text-white shadow-rose-50'
                         }`}
                         title={teacher.isBlocked ? 'Restore Access' : 'Restrict Access'}
                       >
                         {teacher.isBlocked ? (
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
                         onClick={() => setToConfirm({teacher, action: 'delete'})} 
                         className="p-3 bg-gray-50 border border-gray-100 text-gray-400 hover:bg-rose-600 hover:text-white hover:border-rose-600 rounded-2xl transition-all shadow-sm active:scale-95" 
                         title="Erase Record"
                       >
                         <Trash2 size={18} />
                       </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Layout */}
      <div className="lg:hidden flex flex-col gap-6">
        {filtered.map(teacher => (
          <div key={teacher._id} className="bg-white rounded-[2.5rem] border border-gray-100 p-8 shadow-sm">
            <div className="flex items-start justify-between mb-8">
              <div className="flex items-center gap-5">
                <div className="w-16 h-16 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 font-black text-2xl shadow-sm">{teacher.name?.charAt(0).toUpperCase()}</div>
                <div><h4 className="font-black text-gray-900 uppercase italic text-lg leading-tight">{teacher.name}</h4><p className="text-xs text-gray-400 truncate max-w-[140px]">{teacher.email}</p></div>
              </div>
              <span className={`px-4 py-1.5 rounded-full text-[8px] font-black uppercase tracking-widest border ${teacher.isApproved ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-orange-50 border-orange-100 text-orange-600'}`}>{teacher.isApproved ? 'Verified' : 'Pending'}</span>
            </div>
            <div className="grid grid-cols-2 gap-4 mb-8">
              <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100/50 text-center"><p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Modules</p><p className="text-xl font-black text-gray-900 italic">{teacher.courseCount || 0}</p></div>
              <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100/50 text-center"><p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Status</p><p className={`text-[10px] font-black italic uppercase mt-1 ${teacher.dashboardBlocked ? 'text-rose-500' : 'text-emerald-500'}`}>{teacher.dashboardBlocked ? 'Restricted' : 'Compliant'}</p></div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              {teacher.unblockAppealStatus === 'pending' && (
                <button 
                  onClick={() => setSelectedAppeal(teacher)} 
                  className="flex-1 bg-blue-600 text-white font-black py-4 rounded-3xl flex items-center justify-center gap-2 text-[10px] uppercase tracking-widest shadow-lg shadow-blue-100 active:scale-95 transition-all"
                >
                  <FileCheck size={16} /> Review Pending Appeal
                </button>
              )}
              <div className="flex gap-3 flex-1">
                <button 
                  onClick={() => setToConfirm({teacher, action: 'block'})} 
                  className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-3xl font-black text-[10px] uppercase tracking-widest transition-all active:scale-95 shadow-md ${
                    teacher.isBlocked 
                      ? 'bg-emerald-600 text-white shadow-emerald-100 hover:bg-emerald-700' 
                      : 'bg-rose-50 border border-rose-100 text-rose-600 hover:bg-rose-600 hover:text-white shadow-rose-50'
                  }`}
                >
                  {teacher.isBlocked ? (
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
                  onClick={() => setToConfirm({teacher, action: 'delete'})} 
                  className="w-16 flex items-center justify-center py-4 bg-gray-50 text-gray-400 border border-gray-100 rounded-3xl active:bg-rose-600 active:text-white active:border-rose-600 transition-all shadow-sm"
                >
                  <Trash2 size={20} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Appeal Review Modal */}
      {selectedAppeal && (
         <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={() => setSelectedAppeal(null)} />
            <div className="relative bg-white rounded-[3rem] shadow-2xl max-w-xl w-full overflow-hidden border border-white/20">
               <div className="p-10 border-b border-gray-50 flex justify-between items-center bg-gray-50/30">
                  <div><h3 className="text-3xl font-black italic uppercase tracking-tighter text-gray-900 leading-none">Examine Appeal</h3><p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mt-3">Instructor: <span className="text-gray-700 italic">{selectedAppeal.name}</span></p></div>
                  <button onClick={() => setSelectedAppeal(null)} className="p-3 bg-white text-gray-300 hover:text-gray-900 rounded-2xl shadow-sm border border-gray-100 transition-all hover:rotate-90"><X size={24} /></button>
               </div>
               <div className="p-10">
                  <div className="mb-10">
                     <div className="flex items-center gap-2 mb-4 ml-1"><BookOpen size={14} className="text-blue-500" /><label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Case Statement</label></div>
                     <div className="bg-gray-50 p-8 rounded-[2rem] border border-gray-100 min-h-[180px] text-gray-700 whitespace-pre-wrap text-[15px] leading-relaxed shadow-inner italic font-medium">"{selectedAppeal.unblockAppealText}"</div>
                  </div>
                  <div className="bg-blue-600 p-8 rounded-[2rem] border border-blue-500 mb-10 shadow-2xl shadow-blue-100 text-white flex gap-5 items-start">
                     <div className="p-2 bg-blue-500 rounded-xl mt-0.5 shadow-lg"><AlertCircle size={20} /></div>
                     <p className="text-xs font-medium leading-relaxed opacity-95">Approval grants a 30-day monitoring window. Total resolution is required from relevant students during this period.</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                     <button onClick={() => handleAppealDecision(selectedAppeal._id, 'rejected')} disabled={actionLoading} className="flex items-center justify-center gap-2 py-5 rounded-2xl text-rose-600 font-black uppercase tracking-widest text-[11px] bg-rose-50 hover:bg-rose-600 hover:text-white transition-all shadow-md active:scale-95 disabled:opacity-50">{actionLoading ? <RefreshCw size={16} className="animate-spin" /> : <FileX size={16} />}Dismiss Appeal</button>
                     <button onClick={() => handleAppealDecision(selectedAppeal._id, 'approved')} disabled={actionLoading} className="flex items-center justify-center gap-2 py-5 rounded-2xl text-white font-black uppercase tracking-widest text-[11px] bg-blue-600 hover:bg-blue-700 shadow-2xl active:scale-95 disabled:opacity-50">{actionLoading ? <RefreshCw size={16} className="animate-spin" /> : <ShieldCheck size={16} />}Approve Access</button>
                  </div>
               </div>
            </div>
         </div>
      )}
    </div>
  );
};

export default TeachersManagement;
