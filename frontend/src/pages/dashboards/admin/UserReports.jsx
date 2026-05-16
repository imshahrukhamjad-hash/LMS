import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
    AlertCircle, User, BookOpen, Clock, 
    CheckCircle2, Bug, FileWarning, RefreshCcw, Save
} from 'lucide-react';

const UserReports = () => {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        fetchReports();
    }, []);

    const fetchReports = async () => {
        try {
            setLoading(true);
            const res = await axios.get('/report/admin/all');
            setReports(res.data);
        } catch (err) {
            console.error('Error fetching admin reports:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleStatusUpdate = async (id, status, adminNotes) => {
        try {
            await axios.patch(`/report/${id}/status`, { status, adminNotes });
            alert(`Report marked as ${status}`);
            fetchReports();
        } catch (err) {
            alert(err.response?.data?.message || 'Error updating report status');
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 max-w-7xl mx-auto pb-20 px-4">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-gray-100 pb-8">
                <div>
                    <h2 className="text-4xl font-black italic uppercase tracking-tighter text-gray-900 leading-none">User Reports Admin</h2>
                    <p className="text-gray-500 text-sm mt-3 font-bold uppercase tracking-widest flex items-center gap-2 px-1">
                        <span className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
                        Manage Platform Security & Misconduct Reports
                    </p>
                </div>
                <button onClick={fetchReports} className="flex items-center gap-2 bg-white text-gray-600 border border-gray-200 hover:bg-gray-50 px-4 py-2 rounded-xl transition-all font-bold text-xs uppercase tracking-widest shadow-sm hover:shadow">
                    <RefreshCcw size={16} /> Refresh
                </button>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden min-h-[400px]">
                {loading ? (
                    <div className="flex flex-col items-center justify-center p-20 gap-4 text-gray-300">
                        <Clock className="animate-spin" size={30} />
                        <p className="text-xs font-bold uppercase tracking-widest">Loading reports...</p>
                    </div>
                ) : reports.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-20 text-center opacity-40">
                        <AlertCircle size={48} className="mb-4 text-gray-400" />
                        <p className="font-bold text-gray-500 italic">No user reports found.</p>
                    </div>
                ) : (
                    <div className="divide-y divide-gray-50">
                        {reports.map((report) => (
                            <ReportItem 
                                key={report._id} 
                                report={report} 
                                onUpdateStatus={handleStatusUpdate} 
                            />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

const ReportItem = ({ report, onUpdateStatus }) => {
    const [status, setStatus] = useState(report.status);
    const [notes, setNotes] = useState(report.adminNotes || '');

    const handleSave = () => {
        onUpdateStatus(report._id, status, notes);
    };

    return (
        <div className="p-6 hover:bg-gray-50/50 transition-all flex flex-col xl:flex-row justify-between gap-6">
            <div className="space-y-3 flex-1">
                <div className="flex items-center gap-3 flex-wrap">
                    <span className={`px-3 py-1 rounded text-[10px] font-black uppercase tracking-widest ${
                        report.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 
                        report.status === 'in-progress' ? 'bg-blue-100 text-blue-800' :
                        report.status === 'dismissed' ? 'bg-gray-200 text-gray-800' :
                        'bg-green-100 text-green-800'
                    }`}>
                        {report.status}
                    </span>
                    <span className="text-gray-300 font-bold text-[10px] uppercase">#{report._id.slice(-6)}</span>
                    <span className="text-gray-400 text-xs font-medium">{new Date(report.createdAt).toLocaleDateString()}</span>
                    
                    <div className="bg-gray-100 text-gray-600 text-[10px] font-bold uppercase px-3 py-1 rounded-full flex items-center gap-2 border border-gray-200">
                        {report.type === 'technical' ? <Bug size={12}/> : report.type === 'user' ? <User size={12}/> : <BookOpen size={12}/>}
                        {report.type}
                    </div>
                    <div className={`text-[10px] font-bold uppercase px-3 py-1 rounded-full border ${
                        report.priority === 'critical' ? 'bg-red-50 text-red-700 border-red-200' :
                        report.priority === 'high' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                        report.priority === 'medium' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                        'bg-gray-50 text-gray-600 border-gray-200'
                    }`}>
                        {report.priority}
                    </div>
                </div>

                <h4 className="text-lg font-bold text-gray-900 uppercase italic tracking-tight">{report.subject}</h4>
                <p className="text-sm text-gray-600 leading-relaxed max-w-3xl whitespace-pre-wrap">{report.description}</p>
                
                <div className="flex flex-wrap items-center gap-2 pt-2">
                    <div className="text-[11px] font-semibold text-gray-500 bg-white px-2 py-1 rounded border border-gray-100 shadow-sm">
                        Reported By: {report.reporter?.name || 'Unknown'} ({report.reporter?.email || 'N/A'})
                    </div>
                    {report.reportee && (
                        <div className="text-[11px] font-semibold text-red-600 bg-red-50 px-2 py-1 rounded border border-red-100 shadow-sm">
                            Target User: {report.reportee.name} ({report.reportee.email})
                        </div>
                    )}
                    {report.evidence && (
                        <a href={`http://localhost:5000/uploads/${report.evidence}`} target="_blank" rel="noopener noreferrer" className="bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-colors text-[10px] font-bold px-3 py-1 rounded-full border border-indigo-100 flex items-center gap-1">
                            <FileWarning size={12} /> View Evidence
                        </a>
                    )}
                </div>
            </div>

            {/* Admin Controls */}
            <div className="shrink-0 w-full xl:w-80 bg-gray-50 p-4 rounded-xl border border-gray-200 flex flex-col space-y-3">
               <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-1 block">Update Status</label>
                  <select 
                     value={status} 
                     onChange={(e) => setStatus(e.target.value)}
                     className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm font-semibold outline-none focus:ring-2 focus:ring-blue-500"
                  >
                     <option value="pending">Pending</option>
                     <option value="in-progress">In-Progress</option>
                     <option value="resolved">Resolved</option>
                     <option value="dismissed">Dismissed</option>
                  </select>
               </div>
               <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-gray-500 mb-1 block">Admin Notes (visible to user)</label>
                  <textarea 
                     rows={2}
                     value={notes} 
                     onChange={(e) => setNotes(e.target.value)}
                     className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-sm outline-none resize-none focus:ring-2 focus:ring-blue-500"
                     placeholder="Enter notes..."
                  ></textarea>
               </div>
               <button 
                  onClick={handleSave}
                  disabled={status === report.status && notes === (report.adminNotes || '')}
                  className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold uppercase tracking-widest py-2 rounded-lg flex justify-center items-center gap-2 transition-all shadow-sm"
               >
                  <Save size={14} /> Update Report
               </button>
            </div>
        </div>
    );
};

export default UserReports;
