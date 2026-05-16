import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { 
  Award, Search, Filter, CheckCircle, Clock, Download, 
  PlusCircle, Trash2, User, BookOpen, UserCheck, 
  ExternalLink, FileText, RefreshCw, X, ShieldCheck, Mail, Eye
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import CertificateTemplate from '../../../components/CertificateTemplate';

// ---------- Confirmation Modal ----------
const IssueModal = ({ enrollment, onConfirm, onCancel, loading }) => (
  <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
    <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onCancel} />
    <div className="relative bg-white rounded-[2.5rem] shadow-2xl border border-gray-100 w-full max-w-sm p-8 animate-in fade-in zoom-in-95 duration-200">
      <div className="w-16 h-16 mx-auto bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600 mb-6 border border-emerald-100">
        <Award size={32} />
      </div>
      <div className="text-center mb-8">
        <h3 className="text-xl font-black uppercase italic tracking-tighter text-gray-900 leading-none mb-3">Issue Certificate?</h3>
        <p className="text-sm text-gray-400 font-medium leading-relaxed">
          You are about to finalize graduation for <span className="text-gray-900 font-black">{enrollment.student?.name}</span> in course <span className="text-gray-900 font-black italic">"{enrollment.course?.title}"</span>.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button onClick={onCancel} disabled={loading} className="py-4 rounded-2xl border border-gray-100 text-gray-500 font-black text-[10px] uppercase tracking-widest hover:bg-gray-50 transition-all">Cancel</button>
        <button 
          onClick={onConfirm} 
          disabled={loading}
          className="py-4 rounded-2xl bg-emerald-600 text-white font-black text-[10px] uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 flex items-center justify-center gap-2"
        >
          {loading ? <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin" /> : 'Confirm'}
        </button>
      </div>
    </div>
  </div>
);

const PreviewModal = ({ enrollment, onClose }) => {
  const certificateRef = React.useRef(null);
  const captureRef = React.useRef(null);
  const [downloading, setDownloading] = React.useState(false);

  const handleDownload = async () => {
    if (!captureRef.current) return;
    setDownloading(true);
    try {
      // Small delay to ensure hidden ref is updated
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const canvas = await html2canvas(captureRef.current, {
        scale: 4, // Ultra Quality
        useCORS: true,
        backgroundColor: '#ffffff',
        logging: false,
        width: 640,
        height: 880
      });
      const imgData = canvas.toDataURL('image/png', 1.0);
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: [640, 880]
      });
      pdf.addImage(imgData, 'PNG', 0, 0, 640, 880);
      pdf.save(`Certificate-${enrollment.student?.name?.replace(/\s+/g, '-')}.pdf`);
    } catch (err) {
      console.error('PDF Generation Error:', err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={onClose} />
      
      {/* HIDDEN CAPTURE CONTAINER (Stay 640px for PDF) */}
      <div style={{ position: 'fixed', left: '-10000px', top: -10000, width: '640px', background: 'white', zIndex: -100 }}>
         <div ref={captureRef} style={{ width: '640px', height: '880px', background: 'white' }}>
            <CertificateTemplate 
              studentName={enrollment.student?.name}
              courseName={enrollment.course?.title}
              teacherName={enrollment.course?.teacher?.name || 'Expert Instructor'}
              certId={enrollment.certificateUrl}
              completedAt={new Date(enrollment.completedAt || Date.now()).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            />
         </div>
      </div>

      <div className="relative w-full max-w-5xl max-h-[95vh] overflow-y-auto no-scrollbar flex flex-col items-center gap-6 animate-in fade-in zoom-in-95 duration-300 py-6 sm:py-10">
        <div className="sticky top-0 w-full flex justify-end px-4 z-50">
          <button 
            onClick={onClose}
            className="p-3 bg-white/20 hover:bg-white/30 text-white rounded-full backdrop-blur-3xl border border-white/20 shadow-xl transition-all"
          >
            <X size={24} />
          </button>
        </div>
        
        {/* RESPONSIVE VISUAL PREVIEW WRAPPER */}
        <div className="w-full flex flex-col items-center justify-start overflow-hidden px-2">
            <div className="certificate-visual-wrapper relative flex justify-center bg-white p-2 rounded-xl shadow-2xl overflow-hidden"
                 style={{ 
                   width: 'min(640px, 92vw)', 
                   height: 'calc(min(640px, 92vw) * 1.375)',
                   aspectRatio: '640 / 880'
                 }}>
               <div style={{ 
                 position: 'absolute',
                 top: 0,
                 left: '50%',
                 transform: 'translateX(-50%)' + (window.innerWidth < 680 ? ` scale(${Math.min(1, (window.innerWidth * 0.92) / 640)})` : ' scale(1)'),
                 transformOrigin: 'top center',
                 width: '640px'
               }}>
                  <CertificateTemplate 
                    studentName={enrollment.student?.name}
                    courseName={enrollment.course?.title}
                    teacherName={enrollment.course?.teacher?.name || 'Expert Instructor'}
                    certId={enrollment.certificateUrl}
                    completedAt={new Date(enrollment.completedAt || Date.now()).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                  />
               </div>
            </div>
        </div>

        <div className="flex gap-4 px-4 w-full justify-center">
           <button 
             onClick={handleDownload}
             disabled={downloading}
             className="w-full sm:w-auto px-10 py-5 bg-purple-600 text-white rounded-[2rem] font-black uppercase text-[11px] tracking-[4px] shadow-2xl flex items-center justify-center gap-4 active:scale-95 transition-all disabled:opacity-50"
           >
             {downloading ? (
               <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
             ) : (
               <Download size={20} />
             )}
             {downloading ? 'Processing...' : 'Download High-Res PDF'}
           </button>
        </div>
      </div>
    </div>
  );
};

const Certificates = () => {
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('issued'); // 'issued' | 'pending'
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [selectedPreview, setSelectedPreview] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/enrollment/all');
      setEnrollments(res.data);
    } catch (err) {
      showToast('Synchronization failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const handleIssue = async () => {
    if (!selectedIssue) return;
    setActionLoading(true);
    try {
      await axios.post(`/enrollment/issue-certificate/${selectedIssue._id}`);
      showToast('Graduation Finalized!');
      setSelectedIssue(null);
      fetchData();
    } catch (err) {
      showToast('Issuance failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const filtered = useMemo(() => {
    const completions = enrollments.filter(e => e.completed);
    const data = activeTab === 'issued' 
      ? completions.filter(e => e.certificateUrl)
      : completions.filter(e => !e.certificateUrl);

    return data.filter(e => 
      e.student?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.course?.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.course?.teacher?.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [enrollments, activeTab, searchTerm]);

  const stats = {
    issued: enrollments.filter(e => e.completed && e.certificateUrl).length,
    pending: enrollments.filter(e => e.completed && !e.certificateUrl).length,
    inProgress: enrollments.filter(e => !e.completed).length
  };

  if (loading && enrollments.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-14 h-14 border-4 border-gray-100 border-t-purple-600 rounded-full animate-spin" />
        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Loading Fleet Credentials...</p>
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
          <CheckCircle size={20} /> {toast.message}
        </div>
      )}

      {/* Modal */}
      {selectedIssue && (
        <IssueModal 
          enrollment={selectedIssue}
          onConfirm={handleIssue}
          onCancel={() => setSelectedIssue(null)}
          loading={actionLoading}
        />
      )}

      {selectedPreview && (
        <PreviewModal 
          enrollment={selectedPreview}
          onClose={() => setSelectedPreview(null)}
        />
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div>
          <h2 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter text-gray-900 leading-none">
            Certificate Hub
          </h2>
          <p className="text-gray-400 text-xs font-black uppercase tracking-widest mt-4">Platform Graduation Management Tier</p>
        </div>
        <button
          onClick={fetchData}
          className="flex items-center gap-2 bg-white border border-gray-100 px-6 py-4 rounded-[1.5rem] text-[10px] font-black uppercase tracking-widest text-gray-500 hover:bg-gray-50 transition-all shadow-sm active:scale-95"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Sync
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          { label: 'Issued Fleet', value: stats.issued, icon: <Award size={22} />, color: 'text-emerald-600', bg: 'bg-emerald-50' },
          { label: 'Ready for Deployment', value: stats.pending, icon: <ShieldCheck size={22} />, color: 'text-blue-600', bg: 'bg-blue-50' },
          { label: 'Live Training', value: stats.inProgress, icon: <Clock size={22} />, color: 'text-orange-600', bg: 'bg-orange-50' },
        ].map((s, i) => (
          <div key={i} className="bg-white p-6 rounded-[2.5rem] border border-gray-100 shadow-sm flex items-center gap-5 hover:shadow-md transition-all group">
            <div className={`w-14 h-14 rounded-2xl ${s.bg} ${s.color} flex items-center justify-center shrink-0`}>
              {s.icon}
            </div>
            <div>
              <p className="text-3xl font-black italic tracking-tighter text-gray-900 leading-none">{s.value}</p>
              <p className="text-[9px] font-black uppercase tracking-widest text-gray-400 mt-2">{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Search & Tabs */}
      <div className="space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
           <div className="flex bg-white p-1.5 rounded-2xl border border-gray-100 shadow-sm">
              <button 
                onClick={() => setActiveTab('issued')}
                className={`flex-1 md:flex-initial px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'issued' ? 'bg-purple-600 text-white shadow-lg' : 'text-gray-400 hover:text-gray-900'}`}
              >
                Issued
              </button>
              <button 
                onClick={() => setActiveTab('pending')}
                className={`flex-1 md:flex-initial px-8 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${activeTab === 'pending' ? 'bg-blue-600 text-white shadow-lg' : 'text-gray-400 hover:text-gray-900'}`}
              >
                Pending {stats.pending > 0 && <span className="ml-2 bg-white/20 px-1.5 py-0.5 rounded-md">{stats.pending}</span>}
              </button>
           </div>
           <div className="relative group flex-1 max-w-md">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-purple-600 transition-colors" size={18} />
              <input 
                type="text" 
                placeholder="Lookup student, course, or instructor..." 
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full pl-14 pr-6 py-4 bg-white border border-gray-100 rounded-[1.5rem] text-sm focus:outline-none focus:ring-8 focus:ring-purple-500/5 focus:border-purple-300 transition-all shadow-sm font-medium"
              />
           </div>
        </div>

        {/* Responsive Container */}
        <div className="bg-white rounded-[2rem] md:rounded-[3rem] border border-gray-100 shadow-sm overflow-hidden min-h-[400px]">
           {/* Desktop Table View */}
           <div className="hidden lg:block overflow-x-auto">
             <table className="w-full border-collapse">
                <thead className="bg-[#1c1d1f] text-white">
                   <tr>
                      <th className="px-8 py-7 text-left text-[10px] font-black uppercase tracking-widest opacity-80">Graduate Profile</th>
                      <th className="px-8 py-7 text-left text-[10px] font-black uppercase tracking-widest opacity-80">Academy Record</th>
                      <th className="px-8 py-7 text-left text-[10px] font-black uppercase tracking-widest opacity-80">Subject Category</th>
                      <th className="px-8 py-7 text-left text-[10px] font-black uppercase tracking-widest opacity-80">Expert Instructor</th>
                      <th className="px-8 py-7 text-center text-[10px] font-black uppercase tracking-widest opacity-80">Status</th>
                      <th className="px-8 py-7 text-center text-[10px] font-black uppercase tracking-widest opacity-80">Deployment</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                   {filtered.length === 0 ? (
                     <tr>
                       <td colSpan={6} className="py-32 text-center">
                          <Award size={48} className="mx-auto text-gray-100 mb-4" />
                          <p className="text-gray-300 font-black uppercase tracking-widest text-xs italic">No Records Identified</p>
                       </td>
                     </tr>
                   ) : (
                     filtered.map(item => (
                       <tr key={item._id} className="group hover:bg-gray-50/50 transition-colors">
                          <td className="px-8 py-6">
                             <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 font-black">
                                   {item.student?.name?.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                   <p className="font-black text-gray-900 text-sm truncate uppercase tracking-tight">{item.student?.name}</p>
                                   <p className="text-gray-400 text-[10px] font-medium truncate italic mt-0.5">{item.student?.email}</p>
                                </div>
                             </div>
                          </td>
                          <td className="px-8 py-6">
                              <p className="font-black text-gray-800 text-xs uppercase italic tracking-tight">{item.course?.title}</p>
                              <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mt-1">Tier: Academy Core</p>
                          </td>
                          <td className="px-8 py-6">
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-gray-50 text-gray-600 rounded-full text-[9px] font-black uppercase tracking-tighter border border-gray-100 italic">
                                 {item.course?.category || 'General'}
                              </span>
                          </td>
                          <td className="px-8 py-6">
                              <div className="flex items-center gap-2">
                                 <User size={12} className="text-gray-300" />
                                 <span className="text-[10px] font-black text-gray-500 uppercase italic">{item.course?.teacher?.name || 'Platform Admin'}</span>
                              </div>
                          </td>
                          <td className="px-8 py-6 text-center">
                             <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                               item.certificateUrl ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-blue-50 border-blue-100 text-blue-600'
                             }`}>
                                <CheckCircle size={10} />
                                {item.certificateUrl ? 'Issued' : 'Ready'}
                             </span>
                          </td>
                          <td className="px-8 py-6 text-center">
                             {item.certificateUrl ? (
                               <div className="flex items-center justify-center gap-2">
                                <button 
                                  onClick={() => setSelectedPreview(item)}
                                  className="p-3 bg-white border border-gray-100 text-purple-600 hover:bg-purple-600 hover:text-white rounded-xl transition-all shadow-sm"
                                  title="View Certificate"
                                >
                                   <Eye size={16} />
                                </button>
                                <button 
                                  onClick={() => showToast('Credential Purged (Mock)')}
                                  className="p-3 bg-rose-50 border border-rose-100 text-rose-400 hover:bg-rose-600 hover:text-white rounded-xl transition-all shadow-sm"
                                  title="Revoke"
                                >
                                   <Trash2 size={16} />
                                </button>
                             </div>
                             ) : (
                               <button 
                                 onClick={() => setSelectedIssue(item)}
                                 className="px-6 py-2.5 bg-blue-600 text-white font-black text-[9px] uppercase tracking-[0.2em] rounded-xl hover:bg-blue-700 shadow-lg shadow-blue-100 active:scale-95 transition-all"
                               >
                                 Finalize Issuance
                               </button>
                             )}
                          </td>
                       </tr>
                     ))
                   )}
                </tbody>
             </table>
           </div>

           {/* Mobile Card View */}
           <div className="lg:hidden divide-y divide-gray-50">
             {filtered.length === 0 ? (
               <div className="py-20 text-center px-6">
                 <Award size={48} className="mx-auto text-gray-100 mb-4" />
                 <p className="text-gray-300 font-black uppercase tracking-widest text-xs italic">No Records Identified</p>
               </div>
             ) : (
               filtered.map(item => (
                 <div key={item._id} className="p-6 space-y-5 group animate-in slide-in-from-bottom-2 duration-300">
                    <div className="flex items-start justify-between gap-4">
                       <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-purple-600 font-black shrink-0">
                             {item.student?.name?.charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="font-black text-gray-900 text-xs truncate uppercase tracking-tight">{item.student?.name}</p>
                            <p className="text-gray-400 text-[9px] font-medium truncate italic">{item.student?.email}</p>
                          </div>
                       </div>
                       <span className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border ${
                         item.certificateUrl ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-blue-50 border-blue-100 text-blue-600'
                       }`}>
                          {item.certificateUrl ? 'Issued' : 'Ready'}
                       </span>
                    </div>

                    <div className="bg-gray-50/50 rounded-2xl p-4 space-y-3">
                       <div>
                          <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest mb-1">Academy Record</p>
                          <p className="font-black text-gray-800 text-xs uppercase italic tracking-tight leading-tight">{item.course?.title}</p>
                       </div>
                       <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                          <span className="text-[9px] font-black text-gray-600 uppercase italic tracking-tighter">
                             {item.course?.category || 'General'}
                          </span>
                          <div className="flex items-center gap-2">
                             <User size={10} className="text-gray-300" />
                             <span className="text-[9px] font-black text-gray-400 uppercase italic">{item.course?.teacher?.name || 'Admin'}</span>
                          </div>
                       </div>
                    </div>

                    <div className="flex gap-3">
                       {item.certificateUrl ? (
                          <>
                             <button 
                                onClick={() => setSelectedPreview(item)}
                                className="flex-1 flex items-center justify-center gap-2 py-3 bg-white border border-gray-100 text-purple-600 rounded-xl text-[9px] font-black uppercase tracking-widest shadow-sm"
                             >
                                <Eye size={14} /> View
                             </button>
                             <button 
                                onClick={() => showToast('Credential Purged (Mock)')}
                                className="px-4 py-3 bg-rose-50 border border-rose-100 text-rose-400 rounded-xl"
                             >
                                <Trash2 size={14} />
                             </button>
                          </>
                       ) : (
                          <button 
                             onClick={() => setSelectedIssue(item)}
                             className="w-full py-4 bg-blue-600 text-white font-black text-[10px] uppercase tracking-[0.2em] rounded-xl shadow-lg shadow-blue-100 flex items-center justify-center gap-2"
                          >
                             Finalize & Issue <Award size={14} />
                          </button>
                       )}
                    </div>
                 </div>
               ))
             )}
           </div>
        </div>
      </div>
    </div>
  );
};

export default Certificates;