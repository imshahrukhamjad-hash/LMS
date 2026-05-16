import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
    AlertCircle, User, BookOpen, Send, Clock, 
    CheckCircle2, Bug, UserX, FileWarning, RefreshCcw, Search
} from 'lucide-react';

const Report = ({ user }) => {
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        type: 'technical',
        priority: 'medium',
        reporteeEmail: '',
        courseId: '',
        subject: '',
        description: '',
        evidence: null
    });

    useEffect(() => {
        fetchReports();
    }, []);

    const fetchReports = async () => {
        try {
            setLoading(true);
            const res = await axios.get('/report/me');
            setReports(res.data);
        } catch (err) {
            console.error('Error fetching reports:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setSubmitting(true);
            const data = new FormData();
            data.append('type', formData.type);
            data.append('priority', formData.priority);
            data.append('subject', formData.subject);
            data.append('description', formData.description);
            if (formData.reporteeEmail) data.append('reporteeEmail', formData.reporteeEmail);
            if (formData.courseId) data.append('courseId', formData.courseId);
            if (formData.evidence) data.append('evidence', formData.evidence);

            await axios.post('/report', data, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            
            setFormData({
                type: 'technical',
                priority: 'medium',
                reporteeEmail: '',
                courseId: '',
                subject: '',
                description: '',
                evidence: null
            });
            fetchReports();
            alert('Your report has been submitted successfully.');
        } catch (err) {
            alert(err.response?.data?.message || 'Error submitting report');
        } finally {
            setSubmitting(false);
        }
    };

    const handleResolveReport = async (id) => {
        if (!window.confirm("Are you sure you want to remove/resolve this report? This action cannot be undone.")) return;
        try {
            await axios.patch(`/report/${id}/resolve-by-student`);
            alert('Report resolved successfully.');
            fetchReports();
        } catch (err) {
            alert(err.response?.data?.message || 'Error resolving report');
        }
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleFileChange = (e) => {
        setFormData({ ...formData, evidence: e.target.files[0] });
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 max-w-7xl mx-auto pb-20 px-4">
            {/* Header section matches dashboard style */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-gray-100 pb-8">
                <div>
                    <h2 className="text-4xl font-black italic uppercase tracking-tighter text-gray-900 leading-none">Security Reports</h2>
                    <p className="text-gray-500 text-sm mt-3 font-bold uppercase tracking-widest flex items-center gap-2 px-1">
                        <span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></span>
                        Technical & Misconduct Reporting
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                
                {/* --- Submission Form --- */}
                <div className="lg:col-span-4 bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                    <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                        <AlertCircle className="text-purple-600" size={20} />
                        Submit New Report
                    </h3>

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {/* Report Type */}
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2 ml-1">Issue Category</label>
                            <select
                                name="type"
                                value={formData.type}
                                onChange={handleChange}
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500 transition-all font-bold text-gray-800 outline-none"
                            >
                                <option value="technical">Technical Bug / Issue</option>
                                <option value="user">User Misconduct / Reporting</option>
                                <option value="course">Course Content Issue</option>
                            </select>
                        </div>

                        {/* Involved User Email (Conditional) */}
                        {formData.type === 'user' && (
                            <div className="animate-in slide-in-from-top-2 duration-300">
                                <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2 ml-1">Involved User Email</label>
                                <input
                                    required
                                    name="reporteeEmail"
                                    value={formData.reporteeEmail}
                                    onChange={handleChange}
                                    placeholder="user@example.com"
                                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500 transition-all font-bold text-gray-800 outline-none"
                                />
                            </div>
                        )}

                        {/* Subject Heading */}
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2 ml-1">Incident Subject</label>
                            <input
                                required
                                name="subject"
                                value={formData.subject}
                                onChange={handleChange}
                                placeholder="Short summary of issue"
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500 transition-all font-bold text-gray-800 outline-none"
                            />
                        </div>

                        {/* Description */}
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2 ml-1">Full Description</label>
                            <textarea
                                required
                                rows={5}
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="Explain the incident in detail..."
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500 transition-all font-bold text-gray-800 outline-none resize-none"
                            />
                        </div>

                        {/* Priority Selection */}
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2 ml-1">Severity / Priority</label>
                            <select
                                name="priority"
                                value={formData.priority}
                                onChange={handleChange}
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500 transition-all font-bold text-gray-800 outline-none"
                            >
                                <option value="low">Low - Minor Issue</option>
                                <option value="medium">Medium - Normal Issue</option>
                                <option value="high">High - Urgent Issue</option>
                                <option value="critical">Critical - Immediate Action Required</option>
                            </select>
                        </div>

                        {/* Evidence Upload */}
                        <div>
                            <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2 ml-1">Attach Evidence (Optional)</label>
                            <div className="relative">
                                <input
                                    type="file"
                                    accept="image/*, .pdf"
                                    onChange={handleFileChange}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                                />
                                <div className={`w-full px-4 py-3 border-2 border-dashed rounded-xl flex items-center justify-center transition-all ${formData.evidence ? 'bg-purple-50 border-purple-200 text-purple-700' : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'}`}>
                                    <span className="text-xs font-bold truncate">
                                        {formData.evidence ? formData.evidence.name : 'Upload Screenshot / File'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        <button
                            disabled={submitting}
                            type="submit"
                            className="w-full bg-purple-600 hover:bg-purple-700 text-white font-black uppercase tracking-widest py-4 rounded-xl shadow-lg shadow-purple-900/10 transition-all flex items-center justify-center gap-2"
                        >
                            {submitting ? 'Submitting...' : <><Send size={18} /> Send Report</>}
                        </button>
                    </form>
                </div>

                {/* --- History List --- */}
                <div className="lg:col-span-8 space-y-4">
                    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                        <div className="p-6 border-b border-gray-50 flex items-center justify-between">
                            <h3 className="text-lg font-bold text-gray-900">Reports History</h3>
                            <button onClick={fetchReports} className="text-purple-600 hover:bg-purple-50 p-2 rounded-lg transition-all">
                                <RefreshCcw size={18} />
                            </button>
                        </div>

                        <div className="min-h-[400px]">
                            {loading ? (
                                <div className="flex flex-col items-center justify-center p-20 gap-4 text-gray-300">
                                    <Clock className="animate-spin" size={30} />
                                    <p className="text-xs font-bold uppercase tracking-widest">Loading history...</p>
                                </div>
                            ) : reports.length === 0 ? (
                                <div className="flex flex-col items-center justify-center p-20 text-center opacity-40">
                                    <AlertCircle size={48} className="mb-4 text-gray-400" />
                                    <p className="font-bold text-gray-500 italic">No reports found in your records.</p>
                                </div>
                            ) : (
                                <div className="divide-y divide-gray-50">
                                    {reports.map((report) => (
                                        <div key={report._id} className="p-6 hover:bg-gray-50/50 transition-all">
                                            <div className="flex flex-col md:flex-row justify-between gap-4">
                                                <div className="space-y-3">
                                                    <div className="flex items-center gap-3">
                                                        <span className={`px-3 py-1 rounded text-[10px] font-black uppercase tracking-widest ${
                                                            report.status === 'pending' ? 'bg-yellow-100 text-yellow-600' : 'bg-green-100 text-green-600'
                                                        }`}>
                                                            {report.status}
                                                        </span>
                                                        <span className="text-gray-300 font-bold text-[10px] uppercase">#{report._id.slice(-6)}</span>
                                                        <span className="text-gray-400 text-xs font-medium">{new Date(report.createdAt).toLocaleDateString()}</span>
                                                    </div>

                                                    <h4 className="text-lg font-bold text-gray-900 uppercase italic tracking-tight">{report.subject}</h4>
                                                    <p className="text-sm text-gray-600 leading-relaxed max-w-2xl">{report.description}</p>
                                                    
                                                    <div className="flex flex-wrap items-center gap-2 pt-2">
                                                        <div className="bg-gray-100 text-gray-600 text-[10px] font-bold uppercase px-3 py-1 rounded-full flex items-center gap-2">
                                                            {report.type === 'technical' ? <Bug size={12}/> : report.type === 'user' ? <User size={12}/> : <BookOpen size={12}/>}
                                                            {report.type}
                                                        </div>
                                                        <div className={`text-[10px] font-bold uppercase px-3 py-1 rounded-full border ${
                                                            report.priority === 'critical' ? 'bg-red-50 text-red-700 border-red-200' :
                                                            report.priority === 'high' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                                                            report.priority === 'medium' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                                                            'bg-gray-50 text-gray-600 border-gray-200'
                                                        }`}>
                                                            {report.priority} Priority
                                                        </div>
                                                        
                                                        {report.evidence && (
                                                            <a href={`http://localhost:5000/uploads/${report.evidence}`} target="_blank" rel="noopener noreferrer" className="bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition-colors text-[10px] font-bold px-3 py-1 rounded-full border border-indigo-100 flex items-center gap-1">
                                                                <FileWarning size={12} /> View Attachment
                                                            </a>
                                                        )}
                                                        {report.reportee && (
                                                            <div className="bg-red-50 text-red-600 text-[10px] font-bold px-3 py-1 rounded-full border border-red-100">
                                                                Reported: {report.reportee.name}
                                                            </div>
                                                        )}
                                                        {report.course && (
                                                            <div className="bg-blue-50 text-blue-600 text-[10px] font-bold px-3 py-1 rounded-full border border-blue-100">
                                                                Course: {report.course.title}
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Admin Response Section */}
                                                    {report.adminNotes && (
                                                        <div className="mt-4 p-4 bg-purple-50/50 border border-purple-100 rounded-xl relative">
                                                            <div className="absolute top-0 left-4 -translate-y-1/2 bg-white px-2">
                                                                <span className="text-[9px] font-black tracking-widest uppercase text-purple-600">Admin Response</span>
                                                            </div>
                                                            <p className="text-sm font-medium text-gray-800 mt-1">{report.adminNotes}</p>
                                                        </div>
                                                    )}
                                                </div>

                                                {(report.type === 'user' || report.type === 'course') && (report.status === 'pending' || report.status === 'in-progress') && (
                                                    <div className="shrink-0 flex items-start mt-2 md:mt-0">
                                                        <button 
                                                            onClick={() => handleResolveReport(report._id)}
                                                            className="flex items-center gap-2 bg-green-50 text-green-700 hover:bg-green-600 hover:text-white px-4 py-2 rounded-xl transition-all shadow-sm font-black text-[10px] uppercase tracking-widest border border-green-200"
                                                        >
                                                            <CheckCircle2 size={16} />
                                                            Resolve / Remove
                                                        </button>
                                                    </div>
                                                )}

                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Report;
