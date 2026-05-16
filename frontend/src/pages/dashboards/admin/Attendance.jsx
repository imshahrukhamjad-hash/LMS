import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ClipboardCheck, Search, Filter, Calendar, User, BookOpen, AlertCircle, CheckCircle2, XCircle, Clock, ChevronDown } from 'lucide-react';
import { useSocket } from '../../../context/SocketContext';
import { motion, AnimatePresence } from 'framer-motion';

const Attendance = () => {
    const [attendanceData, setAttendanceData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');
    const { socket } = useSocket();

    useEffect(() => {
        fetchAttendance();
    }, []);

    useEffect(() => {
        if (!socket) return;

        socket.on('attendance_update', () => {
            console.log('Real-time: Attendance update received, refreshing records...');
            fetchAttendance();
        });

        return () => {
            socket.off('attendance_update');
        };
    }, [socket]);

    const fetchAttendance = async () => {
        try {
            setLoading(true);
            const res = await axios.get('/attendance/all');
            setAttendanceData(res.data);
        } catch (err) {
            console.error('Error fetching attendance records:', err);
        } finally {
            setLoading(false);
        }
    };

    const filteredRecords = attendanceData.filter(record => {
        const matchesSearch = 
            record.student?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            record.course?.title?.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesStatus = statusFilter === 'ALL' || 
            (statusFilter === 'PRESENT' && record.isPresent) ||
            (statusFilter === 'ABSENT' && !record.isPresent);

        return matchesSearch && matchesStatus;
    });

    const stats = {
        total: attendanceData.length,
        present: attendanceData.filter(r => r.isPresent).length,
        absent: attendanceData.filter(r => !r.isPresent).length
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Header Area */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div>
                    <h2 className="text-4xl font-black italic uppercase tracking-tighter text-gray-900 leading-none">Attendance Matrix</h2>
                    <p className="text-gray-500 text-sm mt-3 font-bold uppercase tracking-widest flex items-center gap-2 px-1">
                        <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                        Real-time Fleet Surveillance
                    </p>
                </div>

                <div className="flex items-center gap-4">
                    <div className="bg-white p-2 rounded-2xl shadow-sm border border-gray-100 flex items-center gap-1">
                        {[
                            { label: 'Total', value: stats.total, color: 'text-gray-900', bg: 'bg-gray-50' },
                            { label: 'Present', value: stats.present, color: 'text-green-600', bg: 'bg-green-50' },
                            { label: 'Absent', value: stats.absent, color: 'text-red-600', bg: 'bg-red-50' }
                        ].map(stat => (
                            <div key={stat.label} className={`${stat.bg} px-4 py-2 rounded-xl text-center min-w-[80px]`}>
                                <p className={`text-lg font-black ${stat.color}`}>{stat.value}</p>
                                <p className="text-[9px] font-black uppercase text-gray-400 tracking-widest">{stat.label}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Controls */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2 relative group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-hover:text-green-500 transition-colors" size={18} />
                    <input
                        type="search"
                        placeholder="Search student or course..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full pl-12 pr-6 py-4 bg-white border border-gray-100 rounded-2xl focus:ring-2 focus:ring-green-500 font-bold text-gray-800 shadow-sm outline-none transition-all"
                    />
                </div>
                <div className="relative">
                    <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="w-full pl-12 pr-10 py-4 bg-white border border-gray-100 rounded-2xl focus:ring-2 focus:ring-green-500 font-bold text-gray-800 shadow-sm outline-none appearance-none cursor-pointer"
                    >
                        <option value="ALL">All Status</option>
                        <option value="PRESENT">Present Only</option>
                        <option value="ABSENT">Absent Only</option>
                    </select>
                    <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                </div>
            </div>

            {/* Records Table */}
            <div className="bg-white rounded-[2.5rem] shadow-sm border border-gray-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left">
                        <thead>
                            <tr className="bg-gray-50/50 border-b border-gray-100">
                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-gray-400">Identity</th>
                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-gray-400">Course / Module</th>
                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-gray-400">Timestamp</th>
                                <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-gray-400">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading && attendanceData.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="px-8 py-20 text-center">
                                        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-green-600 mx-auto mb-4"></div>
                                        <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Synchronizing records...</p>
                                    </td>
                                </tr>
                            ) : filteredRecords.length === 0 ? (
                                <tr>
                                    <td colSpan="4" className="px-8 py-20 text-center">
                                        <div className="p-4 bg-gray-50 rounded-2xl w-fit mx-auto mb-4">
                                            <AlertCircle className="text-gray-300" size={32} />
                                        </div>
                                        <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">No matching records found</p>
                                    </td>
                                </tr>
                            ) : (
                                <AnimatePresence mode='popLayout'>
                                    {filteredRecords.map((record) => (
                                        <motion.tr
                                            layout
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            key={record._id}
                                            className="hover:bg-gray-50/80 transition-all group"
                                        >
                                            <td className="px-8 py-6">
                                                <div className="flex items-center gap-4">
                                                    <div className="w-10 h-10 bg-green-50 rounded-xl flex items-center justify-center text-green-600 border border-green-100">
                                                        <User size={18} />
                                                    </div>
                                                    <div>
                                                        <p className="font-black text-gray-900 italic uppercase tracking-tighter">{record.student?.name || 'Unknown Student'}</p>
                                                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-0.5">{record.student?.email}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6">
                                                <div className="flex items-center gap-2">
                                                    <BookOpen size={14} className="text-green-500" />
                                                    <p className="font-bold text-gray-700">{record.course?.title || 'Standalone Module'}</p>
                                                </div>
                                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1 ml-6">{record.course?.category}</p>
                                            </td>
                                            <td className="px-8 py-6">
                                                <div className="space-y-1">
                                                    <p className="text-sm font-bold text-gray-700 flex items-center gap-2">
                                                        <Calendar size={14} className="text-gray-400" />
                                                        {new Date(record.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                                                    </p>
                                                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                                                        <Clock size={12} className="text-green-500" />
                                                        {new Date(record.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </p>
                                                </div>
                                            </td>
                                            <td className="px-8 py-6">
                                                <div className={`px-4 py-2 rounded-xl w-fit flex items-center gap-2 border ${
                                                    record.isPresent 
                                                        ? 'bg-green-50 text-green-700 border-green-100' 
                                                        : 'bg-red-50 text-red-700 border-red-100'
                                                }`}>
                                                    {record.isPresent ? <CheckCircle2 size={14} strokeWidth={3} /> : <XCircle size={14} strokeWidth={3} />}
                                                    <span className="text-[10px] font-black uppercase tracking-[0.2em]">
                                                        {record.isPresent ? 'Present' : 'Absent'}
                                                    </span>
                                                </div>
                                            </td>
                                        </motion.tr>
                                    ))}
                                </AnimatePresence>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
};

export default Attendance;