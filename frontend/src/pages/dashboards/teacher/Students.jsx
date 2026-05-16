import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Mail, Phone, MapPin, BookOpen, Calendar, Clock, User, Search, LayoutGrid, List, Award, CheckCircle2 } from 'lucide-react';

const Students = ({ activeCategory }) => {
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/enrollment/teacher/students');
      setEnrollments(res.data || []);
    } catch (err) {
      console.error('Error fetching students:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAwardCertificate = async (enrollmentId) => {
    try {
      await axios.put(`/enrollment/mark-complete/${enrollmentId}`);
      alert('Certificate awarded successfully!');
      fetchStudents();
    } catch (err) {
      console.error('Error awarding certificate:', err);
      alert('Failed to award certificate.');
    }
  };

  const normalize = (str) => (str || '').toString().toUpperCase().replace(/[-\s]/g, '').trim();

  const filteredEnrollments = enrollments.filter(enr => {
    // Category match
    if (activeCategory) {
      if (normalize(enr.course?.category) !== normalize(activeCategory)) return false;
    }

    const search = searchTerm.toLowerCase();
    const studentName = enr.student?.name?.toLowerCase() || '';
    const studentEmail = enr.student?.email?.toLowerCase() || '';
    const courseTitle = enr.course?.title?.toLowerCase() || '';
    return studentName.includes(search) || studentEmail.includes(search) || courseTitle.includes(search);
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <h2 className="text-4xl font-black italic uppercase tracking-tighter text-gray-900 leading-none">My Students</h2>
          <p className="text-gray-500 text-sm mt-3 font-bold uppercase tracking-widest flex items-center gap-2 px-1">
            <span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></span>
            Enrolled Students Across All Courses
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full md:w-auto">
          {/* View Toggle */}
          <div className="bg-white p-1 rounded-2xl border border-gray-100 shadow-sm flex items-center shrink-0">
            <button 
              onClick={() => setViewMode('grid')}
              className={`p-2.5 rounded-xl transition-all duration-300 ${viewMode === 'grid' ? 'bg-black text-white shadow-lg' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'}`}
              title="Grid View"
            >
              <LayoutGrid size={20} />
            </button>
            <button 
              onClick={() => setViewMode('list')}
              className={`p-2.5 rounded-xl transition-all duration-300 ${viewMode === 'list' ? 'bg-black text-white shadow-lg' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'}`}
              title="List View"
            >
              <List size={20} />
            </button>
          </div>

          <div className="relative w-full md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search by name, email or course..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-3 bg-white border border-gray-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-purple-500 w-full font-bold text-gray-800 shadow-sm"
            />
          </div>
        </div>
      </div>

      {filteredEnrollments.length === 0 ? (
        <div className="bg-white rounded-[2.5rem] p-16 border border-gray-100 shadow-sm text-center flex flex-col items-center">
          <div className="w-20 h-20 bg-gray-50 rounded-[2rem] flex items-center justify-center text-gray-300 mb-6">
            <User size={40} />
          </div>
          <h3 className="text-xl font-black text-gray-800 uppercase tracking-widest">No Students Found</h3>
          <p className="text-gray-400 font-medium mt-2">No enrollments match your current search.</p>
        </div>
      ) : (
        <>
          {viewMode === 'grid' ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {filteredEnrollments.map((enrollment) => {
                const student = enrollment.student;
                const course = enrollment.course;
                if (!student || !course) return null;

                return (
                  <div key={enrollment._id} className="bg-white rounded-[2.5rem] overflow-hidden border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 group relative">


                    <div className="p-8">
                      {/* Header: Student Info */}
                      <div className="flex items-start justify-between mb-6">
                        <div className="flex items-center gap-5">
                          <div className="w-16 h-16 bg-purple-100 rounded-[1.5rem] flex items-center justify-center text-purple-600 font-black text-2xl uppercase shadow-inner">
                            {student.name ? student.name.charAt(0) : 'S'}
                          </div>
                          <div>
                            <h3 className="text-xl font-black italic tracking-tighter text-gray-900 leading-none">
                              {student.name || 'Unknown Student'}
                            </h3>
                            {student.firstName && (
                              <p className="text-xs text-gray-400 font-bold uppercase tracking-widest mt-1">
                                {student.firstName} {student.lastName}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="bg-green-50 text-green-600 px-4 py-1.5 rounded-xl border border-green-100 flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></div>
                          <span className="text-[10px] font-black uppercase tracking-widest">Enrolled</span>
                        </div>
                      </div>

                      {/* Student Contact Info */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8 bg-gray-50 p-5 rounded-2xl">
                        <div className="flex items-center gap-3 text-sm">
                          <div className="p-2 bg-white rounded-xl shadow-sm"><Mail size={16} className="text-gray-400" /></div>
                          <span className="text-gray-600 font-medium truncate" title={student.email}>{student.email}</span>
                        </div>
                        {student.phone && (
                          <div className="flex items-center gap-3 text-sm">
                             <div className="p-2 bg-white rounded-xl shadow-sm"><Phone size={16} className="text-gray-400" /></div>
                             <span className="text-gray-600 font-medium">{student.phone}</span>
                          </div>
                        )}
                        {student.location?.address && (
                          <div className="flex items-center gap-3 text-sm sm:col-span-2">
                             <div className="p-2 bg-white rounded-xl shadow-sm"><MapPin size={16} className="text-gray-400" /></div>
                             <span className="text-gray-600 font-medium truncate" title={student.location.address}>{student.location.address}</span>
                          </div>
                        )}
                      </div>

                      {/* Divider */}
                      <div className="border-t border-dashed border-gray-200 my-6"></div>

                      {/* Course Info */}
                      <div>
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] mb-4">Enrolled Course Details</p>
                        <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
                          <div className="flex items-center gap-4 min-w-0 flex-1">
                            {course.thumbnail ? (
                              <img src={`http://localhost:5000/uploads/${course.thumbnail}`} alt={course.title} className="w-16 h-16 rounded-2xl object-cover shadow-sm shrink-0" />
                            ) : (
                              <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center text-gray-400 shrink-0">
                                <BookOpen size={24} />
                              </div>
                            )}
                            <div className="min-w-0">
                              <h4 className="font-black uppercase tracking-tighter text-gray-800 truncate">{course.title}</h4>
                              <div className="flex flex-wrap items-center gap-2 mt-1.5">
                                <span className="text-[10px] bg-black text-white px-2.5 py-0.5 rounded-lg font-bold uppercase tracking-widest truncate">{course.category}</span>
                                <span className="text-xs text-gray-500 font-bold uppercase tracking-widest flex items-center gap-1 shrink-0">
                                  <Calendar size={12} /> {new Date(enrollment.enrolledAt).toLocaleDateString()}
                                </span>
                              </div>
                            </div>
                          </div>
                          
                          {/* Award Certificate Action */}
                          <div className="shrink-0 pt-2 sm:pt-0 mt-1 sm:mt-0 border-t border-gray-100 sm:border-0">
                            {enrollment.completed ? (
                               <div className="bg-amber-50 text-amber-600 font-black text-[9px] px-3 py-2 rounded-xl border border-amber-200/50 flex items-center justify-center gap-1.5 uppercase tracking-widest shadow-sm">
                                 <CheckCircle2 size={12} className="text-amber-500" />
                                 Certificate Given
                               </div>
                            ) : (
                               <button 
                                  onClick={() => handleAwardCertificate(enrollment._id)}
                                  className="group relative bg-gradient-to-br from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white font-black text-[10px] uppercase tracking-[0.15em] px-4 py-2.5 rounded-xl shadow-[0_4px_15px_rgba(245,158,11,0.3)] hover:shadow-[0_6px_20px_rgba(245,158,11,0.4)] transition-all duration-300 active:scale-95 flex items-center gap-2 overflow-hidden"
                               >
                                  <div className="absolute inset-0 bg-white/20 translate-y-[-100%] group-hover:translate-y-[100%] transition-transform duration-500 ease-in-out"></div>
                                  <Award size={14} className="opacity-90" />
                                  <span className="relative z-10 whitespace-nowrap">Give Certificate</span>
                               </button>
                            )}
                          </div>
                        </div>
                      </div>

                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/50 border-b border-gray-100">
                      <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest text-left">Student</th>
                      <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Status</th>
                      <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest text-left">Contact</th>
                      <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest text-left">Enrolled Course</th>
                      <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest text-left">Date</th>
                      <th className="px-8 py-5 text-[10px] font-black text-gray-400 uppercase tracking-widest text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredEnrollments.map((enrollment) => {
                      const student = enrollment.student;
                      const course = enrollment.course;
                      if (!student || !course) return null;

                      return (
                        <tr key={enrollment._id} className="group hover:bg-gray-50/50 transition-colors">
                          <td className="px-8 py-6">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-purple-100 rounded-2xl flex items-center justify-center text-purple-600 font-black text-lg uppercase shrink-0">
                                {student.name ? student.name.charAt(0) : 'S'}
                              </div>
                              <div>
                                <h4 className="text-sm font-black italic tracking-tighter text-gray-900 leading-none">
                                  {student.name || 'Unknown Student'}
                                </h4>
                                <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">
                                  {student.studentID || 'ID-00' + enrollment._id.slice(-4)}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <div className="flex justify-center">
                              <div className="bg-green-50 text-green-600 px-3 py-1 rounded-lg border border-green-100 flex items-center gap-1.5 shrink-0">
                                <div className="w-1 h-1 bg-green-500 rounded-full"></div>
                                <span className="text-[9px] font-black uppercase tracking-widest">Enrolled</span>
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <div className="space-y-1.5">
                              <div className="flex items-center gap-2 text-[11px] font-medium text-gray-600">
                                <Mail size={12} className="text-gray-400" />
                                <span>{student.email}</span>
                              </div>
                              {student.phone && (
                                <div className="flex items-center gap-2 text-[11px] font-medium text-gray-600">
                                  <Phone size={12} className="text-gray-400" />
                                  <span>{student.phone}</span>
                                </div>
                              )}
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <div className="flex items-center gap-3">
                              {course.thumbnail ? (
                                <img src={`http://localhost:5000/uploads/${course.thumbnail}`} alt={course.title} className="w-10 h-10 rounded-xl object-cover shadow-sm shrink-0" />
                              ) : (
                                <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center text-gray-400 shrink-0">
                                  <BookOpen size={16} />
                                </div>
                              )}
                              <div>
                                <h5 className="text-xs font-black uppercase tracking-tighter text-gray-800 line-clamp-1">{course.title}</h5>
                                <span className="text-[9px] bg-black text-white px-2 py-0.5 rounded-md font-bold uppercase tracking-widest">{course.category}</span>
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-gray-500 uppercase tracking-widest">
                              <Calendar size={12} />
                              {new Date(enrollment.enrolledAt).toLocaleDateString()}
                            </div>
                          </td>
                          <td className="px-8 py-6 text-center">
                            {enrollment.completed ? (
                              <div className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200/50 text-amber-600 py-1.5 px-3 rounded-lg shadow-sm">
                                <CheckCircle2 size={10} className="text-amber-500" />
                                <span className="text-[9px] font-black uppercase tracking-widest whitespace-nowrap">Certificate Given</span>
                              </div>
                            ) : (
                              <button 
                                onClick={() => handleAwardCertificate(enrollment._id)}
                                className="group inline-flex items-center gap-1.5 bg-gradient-to-br from-amber-400 to-orange-500 hover:from-amber-500 hover:to-orange-600 text-white py-1.5 px-3 rounded-lg shadow-[0_3px_10px_rgba(245,158,11,0.2)] hover:shadow-[0_5px_15px_rgba(245,158,11,0.3)] transition-all duration-300 active:scale-95 overflow-hidden relative"
                              >
                                <div className="absolute inset-0 bg-white/20 translate-y-[-100%] group-hover:translate-y-[100%] transition-transform duration-500 ease-in-out"></div>
                                <Award size={12} className="opacity-90 relative z-10" />
                                <span className="text-[9px] font-black uppercase tracking-widest whitespace-nowrap relative z-10">Give Certificate</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default Students;


