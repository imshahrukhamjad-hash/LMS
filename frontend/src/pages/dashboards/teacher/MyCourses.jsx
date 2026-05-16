import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { BookOpen, Users, Star, Settings, Video, Plus, Search, LayoutGrid, List } from 'lucide-react';

const MyCourses = ({ activeCategory, onManageLectures, onManageVideos, onEditCourse, onUploadClick }) => {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('grid');

  useEffect(() => {
    fetchMyCourses();
  }, []);



  const fetchMyCourses = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/course/my-courses');
      setCourses(res.data || []);
    } catch (err) {
      console.error('Error fetching my courses:', err);
    } finally {
      setLoading(false);
    }
  };

  const normalize = (str) => (str || '').toString().toUpperCase().replace(/[-\s]/g, '').trim();

  const filteredCourses = courses.filter(course => {
    // Category match
    if (activeCategory) {
      if (normalize(course.category) !== normalize(activeCategory)) return false;
    }
    return course.title.toLowerCase().includes(searchTerm.toLowerCase());
  });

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
          <h2 className="text-3xl font-black italic uppercase tracking-tight text-gray-900 leading-none">My Courses</h2>
          <p className="text-gray-500 text-sm mt-2 font-medium">Manage your published content and curriculum</p>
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
              placeholder="Search your courses..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 w-full md:w-64 transition-all"
            />
          </div>
        </div>
      </div>

      {filteredCourses.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 border border-dashed border-gray-300 text-center">
          <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-gray-300">
            <BookOpen size={32} />
          </div>
          <h3 className="text-lg font-bold text-gray-800 italic uppercase">No courses found</h3>
          <p className="text-gray-500 text-sm mt-1 font-medium">Start by uploading your first course!</p>
          <button 
            onClick={onUploadClick}
            className="mt-8 bg-purple-600 hover:bg-purple-700 text-white px-10 py-3.5 rounded-2xl font-black italic uppercase tracking-widest text-[10px] transition-all hover:scale-105 active:scale-95 shadow-lg shadow-purple-100 flex items-center gap-3 mx-auto"
          >
            <Plus size={16} /> Create Your First Course
          </button>
        </div>
      ) : (
        <div className={viewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 gap-6" : "space-y-4"}>
          {filteredCourses.map((course) => (
            viewMode === 'grid' ? (
              <div key={course._id} className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 group">
                <div className="relative h-48 bg-gray-200">
                  {course.thumbnail ? (
                    <img src={`http://localhost:5000/uploads/${course.thumbnail}`} className="w-full h-full object-cover" alt={course.title} />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-4xl font-black">{course.title.charAt(0)}</div>
                  )}
                  <div className="absolute top-4 right-4 capitalize bg-black/60 backdrop-blur-md text-white text-[10px] font-bold px-3 py-1 rounded-full border border-white/10 uppercase tracking-widest">
                    {course.category}
                  </div>
                </div>
                
                <div className="p-6">
                  <h3 className="text-xl font-black italic uppercase tracking-tighter text-gray-900 group-hover:text-purple-600 transition-colors line-clamp-1">{course.title}</h3>
                  
                  <div className="flex items-center gap-4 mt-4 text-gray-500">
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-tight">
                      <Users size={14} className="text-purple-500" /> {course.totalStudents || 0} Students
                    </div>
                    <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-tight">
                      <Star size={14} className="text-yellow-500" /> {course.rating || 0} Rating
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-6">
                    {course.category === 'OFFLINE' && (
                      <>
                        <button 
                          onClick={() => onManageLectures(course)}
                          className="flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 text-white py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all hover:scale-105 active:scale-95 shadow-sm"
                        >
                          <Video size={14} /> Lectures
                        </button>
                        <button 
                          onClick={() => onManageVideos(course)}
                          className="flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all hover:scale-105 active:scale-95 shadow-sm"
                        >
                          <Plus size={14} /> Videos
                        </button>
                      </>
                    )}
                    <button 
                      onClick={() => onEditCourse(course)}
                      className="col-span-2 flex items-center justify-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
                    >
                      <Settings size={14} /> Edit Course
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div key={course._id} className="bg-white rounded-2xl border border-gray-100 p-4 flex items-center gap-6 hover:shadow-lg transition-all group">
                <div className="w-24 h-24 rounded-xl overflow-hidden bg-gray-100 shrink-0">
                  {course.thumbnail ? (
                    <img src={`http://localhost:5000/uploads/${course.thumbnail}`} className="w-full h-full object-cover" alt={course.title} />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-gray-400 text-2xl font-black">{course.title.charAt(0)}</div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                       <h3 className="text-lg font-black italic uppercase tracking-tighter text-gray-900 group-hover:text-purple-600 transition-colors truncate">{course.title}</h3>
                       <div className="flex items-center gap-3 mt-1 underline-offset-4 decoration-purple-500">
                          <span className="text-[10px] font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full uppercase tracking-widest">{course.category}</span>
                       </div>
                    </div>
                    <div className="flex items-center gap-4 text-gray-400 shrink-0 border-l border-gray-100 pl-4">
                       <div className="text-center">
                          <p className="text-[9px] font-black uppercase tracking-tight text-gray-400">Students</p>
                          <p className="font-black text-gray-900 italic tracking-tighter">{course.totalStudents || 0}</p>
                       </div>
                       <div className="text-center">
                          <p className="text-[9px] font-black uppercase tracking-tight text-gray-400">Rating</p>
                          <p className="font-black text-gray-900 italic tracking-tighter">{course.rating || 0}</p>
                       </div>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {course.category === 'OFFLINE' && (
                    <>
                      <button 
                        onClick={() => onManageLectures(course)}
                        className="p-3 bg-purple-50 text-purple-600 rounded-xl hover:bg-purple-600 hover:text-white transition-all shadow-sm"
                        title="Manage Lectures"
                      >
                        <Video size={18} />
                      </button>
                      <button 
                        onClick={() => onManageVideos(course)}
                        className="p-3 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                        title="Video Library"
                      >
                        <Plus size={18} />
                      </button>
                    </>
                  )}
                  <button 
                    onClick={() => onEditCourse(course)}
                    className="p-3 bg-gray-50 text-gray-600 rounded-xl hover:bg-gray-200 transition-all shadow-sm"
                    title="Edit Settings"
                  >
                    <Settings size={18} />
                  </button>
                </div>
              </div>
            )
          ))}
        </div>
      )}
    </div>
  );
};

export default MyCourses;
