import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { LayoutGrid, List, Search, CheckCircle, XCircle, Trash2, Users, DollarSign, User, BookOpen } from 'lucide-react';

const CoursesManagement = () => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('list');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/course');
      setCourses(res.data);
    } catch (err) {
      console.error('Error fetching courses:', err);
    } finally {
      setLoading(false);
    }
  };

  const approveCourse = async (courseId) => {
    try {
      await axios.put(`/course/approve/${courseId}`);
      fetchCourses();

      alert('Course approved successfully!');
    } catch (err) {
      alert('Error approving course');
    }
  };

  const rejectCourse = async (courseId) => {
    try {
      // Would need a reject endpoint
      alert('Course rejected!');
      fetchCourses();
    } catch (err) {
      alert('Error rejecting course');
    }
  };

  const deleteCourse = async (courseId) => {
    if (window.confirm('Are you sure you want to delete this course?')) {
      try {
        await axios.delete(`/course/${courseId}`);
        fetchCourses();

        alert('Course deleted successfully!');
      } catch (err) {
        alert('Error deleting course');
      }
    }
  };

  const filteredCourses = courses.filter(course => 
    course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (course.teacher?.name || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-black italic uppercase tracking-tight text-gray-900 leading-none">Courses Management</h2>
          <p className="text-gray-500 text-sm mt-2 font-medium">Review and manage all platform courses</p>
        </div>
        
        <div className="flex items-center gap-3">
          <div className="flex bg-gray-100 p-1 rounded-xl">
             <button 
               onClick={() => setViewMode('grid')}
               className={`p-2 rounded-lg transition-all ${viewMode === 'grid' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
             >
                <LayoutGrid size={18} />
             </button>
             <button 
               onClick={() => setViewMode('list')}
               className={`p-2 rounded-lg transition-all ${viewMode === 'list' ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
             >
                <List size={18} />
             </button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input 
              type="text" 
              placeholder="Search courses or teachers..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 w-full md:w-64 transition-all"
            />
          </div>
        </div>
      </div>

      {viewMode === 'list' ? (
        <div className="bg-white rounded-[2rem] shadow-sm border border-gray-100 overflow-hidden">
          <table className="w-full">
            <thead className="bg-[#1c1d1f] text-white">
              <tr>
                <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest">Course Info</th>
                <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest">Instructor</th>
                <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest">Earnings</th>
                <th className="px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest">Status</th>
                <th className="px-6 py-4 text-right text-[10px] font-black uppercase tracking-widest">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredCourses.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-gray-400">
                    <BookOpen size={40} className="mx-auto mb-4 opacity-20" />
                    <p className="font-bold">No courses found matching your search</p>
                  </td>
                </tr>
              ) : (
                filteredCourses.map(course => (
                  <tr key={course._id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-6 py-4">
                       <div className="flex items-center gap-4">
                          <div className="w-12 h-10 rounded-lg bg-gray-100 overflow-hidden shrink-0">
                             {course.thumbnail && <img src={`http://localhost:5000/uploads/${course.thumbnail}`} className="w-full h-full object-cover" alt="" />}
                          </div>
                          <div>
                             <p className="font-black text-gray-900 uppercase italic tracking-tighter leading-tight line-clamp-1">{course.title}</p>
                             <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{course.category}</p>
                          </div>
                       </div>
                    </td>
                    <td className="px-6 py-4">
                       <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-purple-100 flex items-center justify-center text-[10px] text-purple-600 font-bold">
                             {course.teacher?.name ? course.teacher.name.charAt(0) : '?'}
                          </div>
                          <span className="text-sm font-bold text-gray-600">{course.teacher?.name || 'Unknown'}</span>
                       </div>
                    </td>
                    <td className="px-6 py-4">
                       <p className="font-black text-gray-900 italic">${course.price || 0}</p>
                       <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{course.totalStudents || 0} Students</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        course.isApproved ? 'bg-green-50 text-green-600' : 'bg-yellow-50 text-yellow-600'
                      }`}>
                        {course.isApproved ? 'Live' : 'Pending'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right space-x-2">
                      {!course.isApproved && (
                        <button
                          onClick={() => approveCourse(course._id)}
                          className="p-2 bg-green-50 text-green-600 rounded-xl hover:bg-green-600 hover:text-white transition-all"
                          title="Approve"
                        >
                          <CheckCircle size={16} />
                        </button>
                      )}
                      <button
                        onClick={() => deleteCourse(course._id)}
                        className="p-2 bg-red-50 text-red-600 rounded-xl hover:bg-red-600 hover:text-white transition-all"
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
           {filteredCourses.map(course => (
             <div key={course._id} className="bg-white rounded-[2rem] border border-gray-100 overflow-hidden shadow-sm hover:shadow-xl transition-all group">
                <div className="relative h-40 bg-gray-100">
                   {course.thumbnail && <img src={`http://localhost:5000/uploads/${course.thumbnail}`} className="w-full h-full object-cover" />}
                   <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md text-white text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest">
                      {course.category}
                   </div>
                   <div className="absolute bottom-4 right-4 bg-white px-3 py-1 rounded-xl shadow-lg border border-gray-100">
                      <p className="text-sm font-black text-purple-600 italic leading-none">${course.price || 0}</p>
                   </div>
                </div>
                <div className="p-6">
                   <h3 className="font-black text-gray-900 uppercase italic tracking-tighter truncate group-hover:text-purple-600 transition-colors leading-tight mb-4">{course.title}</h3>
                   <div className="flex items-center justify-between py-4 border-t border-gray-50 mt-auto">
                      <div className="flex items-center gap-2">
                         <div className="w-8 h-8 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center font-bold text-xs uppercase italic">{course.teacher?.name?.charAt(0) || '?'}</div>
                         <div className="min-w-0">
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none">Instructor</p>
                            <p className="text-xs font-bold text-gray-700 truncate">{course.teacher?.name || 'Unknown'}</p>
                         </div>
                      </div>
                      <div className="text-right">
                         <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest leading-none">Status</p>
                         <p className={`text-xs font-black italic uppercase tracking-tighter ${course.isApproved ? 'text-green-500' : 'text-yellow-500'}`}>
                            {course.isApproved ? 'Approved' : 'Pending'}
                         </p>
                      </div>
                   </div>
                   <div className="flex gap-2">
                      {!course.isApproved && (
                        <button 
                          onClick={() => approveCourse(course._id)}
                          className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-md shadow-green-100"
                        >
                          Approve
                        </button>
                      )}
                      <button 
                         onClick={() => deleteCourse(course._id)}
                         className={`bg-red-50 text-red-600 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border border-red-100 ${!course.isApproved ? 'px-4' : 'flex-1'}`}
                      >
                         Delete
                      </button>
                   </div>
                </div>
             </div>
           ))}
        </div>
      )}
    </div>
  );
};

export default CoursesManagement;
