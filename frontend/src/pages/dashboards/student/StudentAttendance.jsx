import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  ClipboardCheck, CheckCircle, XCircle, Calendar, 
  BookOpen, Clock, ChevronDown, CheckSquare, AlertCircle
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useSocket } from '../../../context/SocketContext';

const StudentAttendance = ({ user }) => {
  const [enrollments, setEnrollments] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(false);
  const { socket } = useSocket();

  useEffect(() => {
    if (!socket) return;
    
    socket.on('attendance_update', () => {
      console.log('Real-time: Student attendance update received, refreshing...');
      if (selectedCourseId) fetchAttendance();
    });

    return () => {
      socket.off('attendance_update');
    };
  }, [socket, selectedCourseId]);

  const selectedEnrollment = enrollments.find(e => e.course?._id === selectedCourseId);

  useEffect(() => {
    fetchEnrollments();
  }, []);

  const fetchEnrollments = async () => {
    try {
      const res = await axios.get('/enrollment/my');
      const validEnrollments = res.data.filter(enr => enr.course);
      setEnrollments(validEnrollments);
      if (validEnrollments.length > 0) {
        setSelectedCourseId(validEnrollments[0].course._id);
      }
    } catch (err) {
      console.error('Error fetching enrollments:', err);
    }
  };

  useEffect(() => {
    if (selectedCourseId) {
      fetchAttendance();
    }
  }, [selectedCourseId]);

  const fetchAttendance = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`/attendance/my/${selectedCourseId}`).catch(() => ({ data: [] }));
      setAttendance(res.data.sort((a, b) => new Date(b.date) - new Date(a.date)));
    } catch (err) {
      console.error('Error fetching attendance:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRequestAttendance = async () => {
    const today = new Date().toISOString().split('T')[0];
    const alreadyDone = attendance.find(a => a.date === today);
    if (alreadyDone) {
      alert('Attendance for today is already recorded or under review.');
      return;
    }

    try {
      setLoading(true);
      await axios.post('/attendance/request', {
        courseId: selectedCourseId,
        date: today
      });
      alert('Attendance request submitted securely. Awaiting instructor verification.');
      fetchAttendance();
    } catch (err) {
      alert(err.response?.data?.message || 'Error submitting request');
    } finally {
      setLoading(false);
    }
  };

  const presentCount = attendance.filter(a => a.status === 'APPROVED').length;
  const totalCount = attendance.length;
  const percentage = totalCount > 0 ? Math.round((presentCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700 font-sans">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 bg-white p-8 rounded-3xl border border-gray-100 shadow-sm relative overflow-hidden">
        {/* Subtle Background Accent */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-purple-50 rounded-full blur-3xl opacity-50 -translate-y-1/2 translate-x-1/2 pointer-events-none" />

        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-600 mb-4 border border-blue-100">
             <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-pulse" />
             <span className="text-[10px] font-black uppercase tracking-widest leading-none mt-0.5">Session Metrics</span>
          </div>
          <h2 className="text-4xl font-black text-gray-900 tracking-tight mb-2">My Attendance.</h2>
          <p className="text-gray-500 font-medium text-sm">Track your classroom presence and maintain your academic standing.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-4 relative z-10 w-full xl:w-auto">
          {enrollments.length > 0 && (
            <div className="w-full sm:w-72 bg-gray-50 p-2 rounded-2xl border border-gray-200 focus-within:ring-2 focus-within:ring-purple-500/20 focus-within:border-purple-300 transition-all">
              <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1 ml-2 mt-1">Select Course</label>
              <div className="relative">
                <select
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="w-full pl-3 pr-10 py-1.5 bg-transparent border-none focus:ring-0 font-bold text-gray-800 text-sm appearance-none cursor-pointer outline-none"
                >
                  {enrollments.map(enr => (
                    <option key={enr._id} value={enr.course._id}>
                       {enr.course.title} ({enr.course.category}) - By {enr.course.teacher?.name || 'Instructor'}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
              </div>
            </div>
          )}

          <button
            onClick={fetchAttendance}
            disabled={loading || !selectedCourseId}
            className="flex items-center justify-center w-14 h-14 bg-gray-50 border border-gray-200 text-gray-600 rounded-2xl hover:text-blue-600 hover:bg-blue-50 hover:border-blue-100 transition-all disabled:opacity-50"
            title="Refresh Ledger"
          >
             <Clock size={20} className={loading ? 'animate-spin' : ''} />
          </button>

          <button
            onClick={handleRequestAttendance}
            disabled={loading || !selectedCourseId}
            className="flex-1 sm:flex-none flex items-center justify-center gap-3 bg-[#0a0a0a] hover:bg-black text-white px-8 h-14 rounded-2xl font-bold transition-all shadow-lg hover:shadow-xl active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed border border-gray-800"
          >
             <CheckSquare size={18} /> Mark Present
          </button>
        </div>
      </div>

      {/* STATS ROW */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard 
          title="Total Sessions" 
          value={totalCount} 
          icon={<Calendar size={24} />} 
          trend="Scheduled classes"
          colorTheme="blue" 
        />
        <StatCard 
          title="Verified Present" 
          value={presentCount} 
          icon={<CheckCircle size={24} />} 
          trend="Approved by instructor"
          colorTheme="green" 
        />
        <StatCard 
          title="Attendance Rate" 
          value={`${percentage}%`} 
          icon={<ClipboardCheck size={24} />} 
          trend={percentage >= 75 ? 'Good standing' : 'Needs improvement'}
          colorTheme={percentage >= 75 ? 'purple' : 'red'} 
        />
      </div>

      {/* LEDGER TABLE */}
      <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-8 py-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
           <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white border border-gray-200 shadow-sm flex items-center justify-center text-gray-600">
                 <ClipboardCheck size={18} />
              </div>
              <div>
                 <h3 className="text-lg font-bold text-gray-900 tracking-tight">Attendance Ledger</h3>
                 <p className="text-gray-500 text-xs font-medium">Official session records</p>
              </div>
           </div>
           {loading && (
             <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-widest">
               <div className="animate-spin w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full" /> Syncing
             </div>
           )}
        </div>

        {loading && attendance.length === 0 ? (
          <div className="p-24 flex justify-center">
             <div className="flex flex-col items-center gap-4">
               <div className="animate-spin w-8 h-8 border-4 border-gray-100 border-t-blue-600 rounded-full" />
               <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">Loading Records</p>
             </div>
          </div>
        ) : attendance.length === 0 ? (
          <div className="py-32 flex flex-col items-center text-center px-4">
            <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center text-gray-300 mb-6 border border-gray-100 shadow-inner">
               <AlertCircle size={32} />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">No Records Found</h3>
            <p className="text-gray-500 text-sm max-w-sm">There are currently no attendance logs for this course. Ensure you mark your presence during active sessions.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white border-b border-gray-100 text-[10px] font-black uppercase text-gray-400 tracking-widest">
                  <th className="px-8 py-5">Date</th>
                  <th className="px-8 py-5">Status</th>
                  <th className="px-8 py-5 text-right">Verification</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-sm font-medium">
                {attendance.map((record, idx) => (
                  <motion.tr 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    key={record._id} 
                    className="hover:bg-gray-50/50 transition-colors group"
                  >
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-4">
                        <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-gray-500 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                           <Calendar size={16} />
                        </div>
                        <div>
                          <p className="text-gray-900 font-bold">{new Date(record.date).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{new Date(record.date).toLocaleDateString('en-US', { weekday: 'long' })}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      {record.status === 'APPROVED' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-100 text-xs font-bold">
                           <CheckCircle size={14} /> Present
                        </span>
                      ) : record.status === 'PENDING' ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-50 text-orange-700 border border-orange-100 text-xs font-bold">
                           <Clock size={14} /> Pending
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-50 text-red-700 border border-red-100 text-xs font-bold">
                           <XCircle size={14} /> Absent
                        </span>
                      )}
                    </td>
                    <td className="px-8 py-5 text-right">
                       <span className="text-xs font-bold text-gray-400">
                          {record.status === 'APPROVED' ? 'System Verified' : 'Awaiting Faculty Approval'}
                       </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

const StatCard = ({ title, value, icon, trend, colorTheme }) => {
  const themes = {
    blue: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-100', iconBg: 'bg-blue-100/50' },
    green: { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-100', iconBg: 'bg-emerald-100/50' },
    purple: { bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-100', iconBg: 'bg-purple-100/50' },
    red: { bg: 'bg-red-50', text: 'text-red-600', border: 'border-red-100', iconBg: 'bg-red-100/50' }
  };
  const theme = themes[colorTheme] || themes.blue;

  return (
    <div className={`bg-white rounded-3xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden`}>
      <div className="flex justify-between items-start mb-6 relative z-10">
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${theme.bg} ${theme.text} border ${theme.border}`}>
          {icon}
        </div>
        <span className="px-2.5 py-1 bg-gray-50 border border-gray-100 rounded-lg text-[10px] font-black uppercase text-gray-500 tracking-wider">
          {title}
        </span>
      </div>
      
      <div className="relative z-10">
        <h4 className="text-4xl font-black text-gray-900 tracking-tight mb-2">{value}</h4>
        <p className="text-xs font-semibold text-gray-500">{trend}</p>
      </div>
      
      {/* Decorative large icon faded in background */}
      <div className={`absolute -right-6 -bottom-6 opacity-[0.03] text-gray-900 transform rotate-12 pointer-events-none`}>
        {React.cloneElement(icon, { size: 140 })}
      </div>
    </div>
  );
};

export default StudentAttendance;
