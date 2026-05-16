import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Video, Plus, Trash2, ExternalLink, ChevronDown, Calendar, Clock, BookOpen, Users, BarChart3, X, CheckCircle2, AlertCircle } from 'lucide-react';

const LiveClasses = ({ user, activeCategory }) => {
    const [liveClasses, setLiveClasses] = useState([]);
    const [courses, setCourses] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [formData, setFormData] = useState({
        courseId: '',
        title: '',
        description: '',
        scheduledAt: '',
        duration: 60,
        joinUrl: ''
    });
    const [loading, setLoading] = useState(false);
    const [fetching, setFetching] = useState(true);

    useEffect(() => {
        fetchLiveClasses();
        fetchCourses();
    }, [activeCategory]);

    const fetchLiveClasses = async () => {
        try {
            setFetching(true);
            const res = await axios.get('/live-class/teacher');
            setLiveClasses(res.data);
        } catch (err) {
            console.error('Error fetching live classes:', err);
        } finally {
            setFetching(false);
        }
    };

    const fetchCourses = async () => {
        try {
            const res = await axios.get('/course/my-courses');
            const normalize = (str) => (str || '').toString().toUpperCase().replace(/[-\s]/g, '').trim();
            const filtered = activeCategory 
              ? res.data.filter(c => normalize(c.category) === normalize(activeCategory))
              : res.data;
            setCourses(filtered);
        } catch (err) {
            console.error('Error fetching courses:', err);
        }
    };


    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setLoading(true);
            const res = await axios.post('/live-class', formData);
            alert('Live class created!');
            setFormData({ courseId: '', title: '', description: '', scheduledAt: '', duration: 60, joinUrl: '' });
            setShowForm(false);
            fetchLiveClasses();
        } catch (err) {
            alert(err.response?.data?.message || 'Error creating live class');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (classId) => {
        if (!window.confirm('Delete this live class?')) return;
        try {
            await axios.delete(`/live-class/${classId}`);
            setLiveClasses(prev => prev.filter(c => c._id !== classId));
        } catch (err) {
            alert('Error deleting live class');
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h2 className="text-4xl font-black italic uppercase tracking-tighter text-gray-900 leading-none">Live Classes</h2>
                    <p className="text-gray-500 text-sm mt-3 font-bold uppercase tracking-widest flex items-center gap-2 px-1">
                        <span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></span>
                        Add your Zoom Link & Notify Students
                    </p>
                </div>
                <button
                    onClick={() => setShowForm(!showForm)}
                    className="flex items-center gap-3 bg-purple-600 hover:bg-purple-700 text-white font-black uppercase tracking-widest text-xs px-6 py-3.5 rounded-xl shadow-lg shadow-purple-900/20 transition-all hover:-translate-y-0.5"
                >
                    <Plus size={18} strokeWidth={3} />
                    {showForm ? 'Cancel' : 'Schedule Live Class'}
                </button>
            </div>


            {/* Create Form */}
            {showForm && (
                <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 animate-in slide-in-from-top-4 duration-300">
                    <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center gap-2">
                        <Video className="text-purple-600" size={20} />
                        New Live Class — Paste your Meeting Link
                    </h3>
                    <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 ml-1">Course</label>
                            <div className="relative">
                                <select
                                    name="courseId"
                                    value={formData.courseId}
                                    onChange={handleChange}
                                    required
                                    className="w-full px-4 pr-10 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500 font-bold text-gray-800 appearance-none outline-none"
                                >
                                    <option value="">Select course...</option>
                                    {courses.map(c => (
                                        <option key={c._id} value={c._id}>{c.title}</option>
                                    ))}
                                </select>
                                <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 ml-1">Class Title</label>
                            <input
                                type="text"
                                name="title"
                                value={formData.title}
                                onChange={handleChange}
                                required
                                placeholder="e.g. Week 3 — Data Structures"
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500 font-bold text-gray-800 outline-none"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 ml-1">Description (Optional)</label>
                            <input
                                type="text"
                                name="description"
                                value={formData.description}
                                onChange={handleChange}
                                placeholder="Brief agenda for this class..."
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500 font-bold text-gray-800 outline-none"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 ml-1">Scheduled Date & Time</label>
                            <input
                                type="datetime-local"
                                name="scheduledAt"
                                value={formData.scheduledAt}
                                onChange={handleChange}
                                required
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500 font-bold text-gray-800 outline-none"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 ml-1">Duration (minutes)</label>
                            <input
                                type="number"
                                name="duration"
                                value={formData.duration}
                                onChange={handleChange}
                                required
                                min="15"
                                max="480"
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500 font-bold text-gray-800 outline-none"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 ml-1">Zoom Meeting Link</label>
                            <input
                                type="url"
                                name="joinUrl"
                                value={formData.joinUrl}
                                onChange={handleChange}
                                required
                                placeholder="https://zoom.us/j/..."
                                className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-2 focus:ring-purple-500 font-bold text-gray-800 outline-none"
                            />
                        </div>

                        <div className="md:col-span-2">
                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full bg-purple-600 hover:bg-purple-700 text-white font-black uppercase tracking-widest py-4 rounded-xl shadow-lg shadow-purple-900/10 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                            >
                                {loading ? 'Creating Live Class & Notifying Students...' : <><Video size={18} /> Create Live Class</>}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-6 border-b border-gray-50 flex items-center gap-3">
                    <Video className="text-purple-600" size={20} />
                    <h3 className="text-lg font-bold text-gray-900">Scheduled Classes</h3>
                    <span className="ml-auto text-xs font-black text-purple-600 bg-purple-50 px-3 py-1 rounded-full">
                        {liveClasses.filter(cls => {
                            if (!activeCategory) return true;
                            const normalize = (str) => (str || '').toString().toUpperCase().replace(/[-\s]/g, '').trim();
                            return normalize(cls.course?.category) === normalize(activeCategory);
                        }).length} total
                    </span>
                </div>

                {fetching ? (
                    <div className="p-12 text-center text-gray-400 text-sm font-bold uppercase tracking-widest">Loading classes...</div>
                ) : liveClasses.filter(cls => {
                    if (!activeCategory) return true;
                    const normalize = (str) => (str || '').toString().toUpperCase().replace(/[-\s]/g, '').trim();
                    return normalize(cls.course?.category) === normalize(activeCategory);
                }).length === 0 ? (
                    <div className="p-20 flex flex-col items-center gap-4 opacity-40">
                        <Video size={48} strokeWidth={1} />
                        <p className="font-bold text-gray-500 italic">No live classes scheduled yet.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-gray-50">
                                <tr className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                                    <th className="px-6 py-4 text-left">Title / Course</th>
                                    <th className="px-6 py-4 text-left">Scheduled</th>
                                    <th className="px-6 py-4 text-left">Duration</th>
                                    <th className="px-6 py-4 text-left">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {liveClasses.filter(cls => {
                                    if (!activeCategory) return true;
                                    const normalize = (str) => (str || '').toString().toUpperCase().replace(/[-\s]/g, '').trim();
                                    return normalize(cls.course?.category) === normalize(activeCategory);
                                }).map(cls => {
                                    const isPast = new Date(cls.scheduledAt) < new Date();
                                    return (
                                        <tr key={cls._id} className="hover:bg-gray-50/50 transition-all">
                                            <td className="px-6 py-5">
                                                <p className="font-bold text-gray-900 uppercase italic">{cls.title}</p>
                                                <p className="text-xs text-gray-400 font-bold mt-0.5 flex items-center gap-1"><BookOpen size={11} />{cls.course?.title}</p>
                                            </td>
                                            <td className="px-6 py-5">
                                                <p className="text-sm font-bold text-gray-700 flex items-center gap-2"><Calendar size={14} className="text-purple-500" />{new Date(cls.scheduledAt).toLocaleDateString()}</p>
                                                <p className="text-xs text-gray-400 font-bold flex items-center gap-2 mt-1"><Clock size={11} />{new Date(cls.scheduledAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                            </td>
                                            <td className="px-6 py-5">
                                                <span className="text-sm font-bold text-gray-700">{cls.duration} min</span>
                                            </td>
                                            <td className="px-6 py-5">
                                                <div className="flex items-center gap-2">
                                                    {isPast ? (
                                                        <span className="text-[10px] text-gray-400 font-bold bg-gray-50 px-3 py-1.5 rounded-lg border border-gray-100 uppercase tracking-widest">Completed</span>
                                                    ) : (
                                                        cls.startUrl ? (
                                                            <a href={cls.startUrl} target="_blank" rel="noopener noreferrer"
                                                                className="flex items-center gap-1.5 bg-purple-600 text-white text-[10px] font-black uppercase px-4 py-2 rounded-lg hover:bg-purple-700 transition-all">
                                                                <ExternalLink size={14} /> Start
                                                            </a>
                                                        ) : (
                                                            <span className="text-[10px] text-gray-400 font-black uppercase">No Link</span>
                                                        )
                                                    )}
                                                    <button
                                                        onClick={() => handleDelete(cls._id)}
                                                        className="text-red-400 hover:text-red-600 p-2 rounded-lg hover:bg-red-50 transition-all"
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default LiveClasses;
