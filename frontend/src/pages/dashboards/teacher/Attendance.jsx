import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Users, CheckCircle, XCircle, Award, MapPin, ExternalLink, ChevronDown } from 'lucide-react';
import { useSocket } from '../../../context/SocketContext';

const Attendance = ({ user, activeCategory }) => {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [students, setStudents] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState({}); // { studentId: isPresent }
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const { socket } = useSocket();

  useEffect(() => {
    if (!socket) return;
    
    socket.on('attendance_update', () => {
      console.log('Real-time: Attendance update received, refreshing data...');
      fetchClassData();
    });

    return () => {
      socket.off('attendance_update');
    };
  }, [socket, selectedCourse, date]);

  useEffect(() => {
    fetchCourses();
  }, [activeCategory]);

  const fetchCourses = async () => {
    try {
      const res = await axios.get('/course/my-courses');
      const normalize = (str) => (str || '').toString().toUpperCase().replace(/[-\s]/g, '').trim();
      
      const filtered = activeCategory 
        ? res.data.filter(c => {
            const courseCat = normalize(c.category);
            const activeCat = normalize(activeCategory);
            return courseCat === activeCat;
          })
        : res.data;
        
      setCourses(filtered);
      if (filtered.length > 0) {
        setSelectedCourse(filtered[0]._id);
      } else {
        setSelectedCourse('');
        setStudents([]);
      }
    } catch (err) {
      console.error('Error fetching courses:', err);
    }
  };

  useEffect(() => {
    if (selectedCourse && date) {
      fetchClassData();
    }
  }, [selectedCourse, date]);

  const fetchClassData = async () => {
    try {
      setLoading(true);
      const enrollRes = await axios.get(`/enrollment/course/${selectedCourse}`).catch(() => ({ data: [] }));
      const enrolledStudents = enrollRes.data;
      console.log('ENROLLED STUDENTS DATA:', enrolledStudents);
      setStudents(enrolledStudents);

      const attRes = await axios.get(`/attendance/course/${selectedCourse}/${date}`);
      const records = {};
      attRes.data.forEach(record => {
        const studentId = record.student?._id || record.student;
        if (studentId) {
          records[studentId] = { 
            isPresent: record.isPresent, 
            status: record.status,
            _id: record._id
          };
        }
      });
      setAttendanceRecords(records);
    } catch (err) {
      console.error('Error fetching attendance data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAttendance = async (studentId, isPresent) => {
    try {
      setSaving(true);
      await axios.post('/attendance', {
        courseId: selectedCourse,
        date: date,
        studentId: studentId,
        isPresent: isPresent
      });
      // After manual mark, update local state
      setAttendanceRecords(prev => ({ 
        ...prev, 
        [studentId]: { isPresent, status: 'APPROVED' } 
      }));
    } catch (err) {
      alert('Error saving attendance: ' + (err.response?.data?.message || err.message));
    } finally {
      setSaving(false);
    }
  };

  const handleStatusUpdate = async (attendanceId, studentId, status) => {
    try {
      setSaving(true);
      await axios.put(`/attendance/status/${attendanceId}`, { status });
      // Update local state
      setAttendanceRecords(prev => ({ 
        ...prev, 
        [studentId]: { 
          isPresent: status === 'APPROVED', 
          status: status 
        } 
      }));
    } catch (err) {
      alert('Error updating status: ' + (err.response?.data?.message || err.message));
    } finally {
      setSaving(false);
    }
  };

  const handleMarkComplete = async (enrollmentId) => {
    if (!window.confirm('Are you sure you want to mark this student as COMPLETED? This will issue a certificate.')) return;
    try {
      setSaving(true);
      await axios.put(`/enrollment/mark-complete/${enrollmentId}`);
      alert('Student marked as completed! Certificate issued.');
      fetchClassData();
    } catch (err) {
      alert('Error marking complete: ' + (err.response?.data?.message || err.message));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex justify-between items-end">
        <div>
          <h2 className="text-4xl font-black italic uppercase tracking-tighter text-gray-900 leading-none">Class Attendance</h2>
          <p className="text-gray-500 text-sm mt-2 font-bold uppercase tracking-widest flex items-center gap-2">
            <span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></span>
            Management Hub • {activeCategory || 'All Categories'}
          </p>
        </div>
        <div className="bg-purple-100 text-purple-700 px-4 py-2 rounded-2xl text-xs font-black uppercase tracking-widest border border-purple-200">
          {students.length} Students Enrolled
        </div>
      </div>



      {/* Controls Container */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 hover:shadow-xl transition-all duration-500 group">
          <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-3 ml-1">Focus Course</label>
          <div className="relative">
             <div className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-500 group-hover:scale-110 transition-transform">
                <Users size={18} />
             </div>
             <select
               value={selectedCourse}
               onChange={(e) => setSelectedCourse(e.target.value)}
               className="w-full pl-12 pr-10 py-3.5 bg-gray-50 border-none rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 font-bold text-gray-800 appearance-none cursor-pointer"
             >
               {courses.length === 0 && <option value="">No courses in this category</option>}
               {courses.map(c => (
                 <option key={c._id} value={c._id}>{c.title}</option>
               ))}
             </select>
             <ChevronDown size={18} className="absolute right-4 top-1/2 -translate-y-1/2 text-purple-500 pointer-events-none group-hover:scale-110 transition-transform" />
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 hover:shadow-xl transition-all duration-500">
          <label className="block text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-3 ml-1">Session Date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-5 py-3.5 bg-gray-50 border-none rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 font-bold text-gray-800"
          />
        </div>
      </div>

      {/* Student List */}
      <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-6 bg-[#1c1d1f] flex justify-between items-center text-white">
          <div>
            <h3 className="text-xl font-black italic uppercase tracking-tight flex items-center gap-3">
              <div className="p-2 bg-purple-600 rounded-xl">
                <Users size={20} />
              </div> 
              Current Register
            </h3>
            <p className="text-gray-400 text-[10px] font-bold uppercase tracking-widest mt-1 ml-11">
              Marking students for {new Date(date).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
          </div>
          {saving && (
            <div className="flex items-center gap-2 text-purple-400 text-xs font-bold animate-pulse">
               <div className="w-2 h-2 bg-purple-400 rounded-full"></div>
               SYNCING...
            </div>
          )}
        </div>

        {loading ? (
          <div className="p-20 text-center">
             <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
             <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">Accessing Student Data...</p>
          </div>
        ) : students.length === 0 ? (
          <div className="p-20 text-center flex flex-col items-center">
            <div className="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center text-gray-200 mb-6 border border-gray-100">
               <Users size={40} />
            </div>
            {courses.length === 0 ? (
              <>
                <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">No Courses in {activeCategory}</p>
                <p className="text-gray-300 text-sm mt-1 max-w-xs mx-auto">Please upload a course in this category or switch your active mode to begin tracking.</p>
              </>
            ) : (
              <>
                <p className="text-gray-400 font-bold uppercase tracking-widest text-xs">No Students Enrolled</p>
                <p className="text-gray-300 text-sm mt-1 max-w-xs mx-auto">Once students purchase this course, their names will appear in this register automatically.</p>
              </>
            )}
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {students.map((student) => {
              const studentObj = student.student || student;
              const studentId = studentObj?._id || studentObj;
              const record = attendanceRecords[studentId];
              const isPresent = record?.isPresent;
              const status = record?.status;

              return (
                <div key={studentObj._id} className="p-6 flex flex-col xl:flex-row justify-between items-center hover:bg-gray-50 transition-all duration-300 group">
                  <div className="flex items-center gap-5 mb-4 xl:mb-0">
                    <div className="relative">
                      <div className="w-14 h-14 bg-gradient-to-br from-purple-500 to-indigo-600 text-white rounded-2xl flex items-center justify-center font-black text-xl shadow-lg shadow-purple-100 group-hover:scale-105 transition-transform">
                        {studentObj.name ? studentObj.name.charAt(0).toUpperCase() : '?'}
                      </div>
                      <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${isPresent === true ? 'bg-green-500' : isPresent === false ? 'bg-red-500' : 'bg-gray-300'}`}></div>
                    </div>
                    <div>
                      <div className="flex items-center gap-3">
                         <p className="font-black text-gray-900 uppercase tracking-tight">{studentObj.name || 'Anonymous'}</p>
                         {status === 'PENDING' && (
                           <span className="flex items-center gap-1.5 text-[9px] font-black text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-100 uppercase tracking-widest animate-pulse">
                             PENDING REQUEST
                           </span>
                         )}
                         {student.completed && (
                           <span className="flex items-center gap-1.5 text-[9px] font-black text-green-600 bg-green-50 px-2.5 py-1 rounded-full border border-green-100 uppercase tracking-widest">
                             <Award size={10} /> GRADUATED
                           </span>
                         )}
                      </div>
                      <p className="text-xs text-gray-500 font-medium lowercase tracking-tight opacity-70">{studentObj.email}</p>
                      {activeCategory?.toUpperCase() === 'HOME TUITION' && studentObj.location?.address && (
                        <div className="flex items-center gap-2 mt-1.5 text-[10px] font-black text-purple-600 bg-purple-50 px-2.5 py-1 rounded-lg border border-purple-100 uppercase tracking-widest">
                          <MapPin size={10} />
                          <span className="truncate max-w-[200px]">{studentObj.location.address}</span>
                          {studentObj.location.coordinates?.lat !== 0 && (
                            <a 
                              href={`https://www.google.com/maps?q=${studentObj.location.coordinates.lat},${studentObj.location.coordinates.lng}`} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="hover:text-purple-800 transition-colors"
                            >
                              <ExternalLink size={10} />
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3">
                    {status === 'PENDING' ? (
                      <div className="flex bg-amber-50 p-1.5 rounded-2xl gap-2 border border-amber-100">
                        <button
                          disabled={saving}
                          onClick={() => handleStatusUpdate(record._id, studentObj._id, 'APPROVED')}
                          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest bg-green-600 text-white shadow-lg shadow-green-100 hover:bg-green-700 transition-all"
                        >
                          Confirm Presence
                        </button>
                        <button
                          disabled={saving}
                          onClick={() => handleStatusUpdate(record._id, studentObj._id, 'REJECTED')}
                          className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest bg-red-500 text-white shadow-lg shadow-red-100 hover:bg-red-600 transition-all"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <div className="flex bg-gray-100 p-1.5 rounded-2xl gap-1.5">
                        <button
                          disabled={saving}
                          onClick={() => handleMarkAttendance(studentObj._id, true)}
                          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${isPresent === true && status === 'APPROVED'
                              ? 'bg-purple-600 text-white shadow-lg shadow-purple-100 scale-105'
                              : 'text-gray-400 hover:text-gray-600'
                            }`}
                        >
                          <CheckCircle size={14} /> {isPresent === true && status === 'APPROVED' ? 'PRESENT' : 'MARK'}
                        </button>

                        <button
                          disabled={saving}
                          onClick={() => handleMarkAttendance(studentObj._id, false)}
                          className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${isPresent === false || status === 'REJECTED'
                              ? 'bg-red-500 text-white shadow-lg shadow-red-100 scale-105'
                              : 'text-gray-400 hover:text-gray-600'
                            }`}
                        >
                          <XCircle size={14} /> {isPresent === false || status === 'REJECTED' ? 'ABSENT' : 'SKIP'}
                        </button>
                      </div>
                    )}

                    <button
                      disabled={saving || student.completed}
                      onClick={() => handleMarkComplete(student._id)}
                      className={`flex items-center gap-2.5 px-6 py-3.5 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all ${student.completed
                        ? 'bg-gray-50 text-gray-400 cursor-not-allowed border border-gray-100'
                        : 'bg-[#1c1d1f] text-white hover:bg-black shadow-lg shadow-gray-200 hover:-translate-y-0.5'
                      }`}
                    >
                      <Award size={14} /> Certificate
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Attendance;
