import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  PlayCircle, 
  Video as VideoIcon, 
  ChevronLeft, 
  Layout, 
  BookOpen, 
  Clock, 
  Lock, 
  Youtube,
  Menu,
  X,
  Trash2,
  Edit2,
  Check
} from 'lucide-react';

const StudentWatchCourse = ({ courseId, user, onBack }) => {
  const [course, setCourse] = useState(null);
  const [videos, setVideos] = useState([]);
  const [activeVideo, setActiveVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Editing states
  const [editingId, setEditingId] = useState(null);
  const [editFormData, setEditFormData] = useState({ 
    title: '', 
    duration: '',
    videoType: 'file',
    youtubeUrl: '',
    videoFile: null
  });
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newVideoData, setNewVideoData] = useState({ title: '', videoFile: null });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchCourseData();
  }, [courseId]);

  const fetchCourseData = async () => {
    try {
      setLoading(true);
      setError('');
      
      const courseRes = await axios.get(`/course/${courseId}`);
      const courseData = courseRes.data;
      setCourse(courseData);

      fetchVideos(courseData);
      setLoading(false);
    } catch (err) {
      console.error('General error:', err);
      setError('Unexpected error loading classroom');
      setLoading(false);
    }
  };

  const fetchVideos = async (courseData = course) => {
    try {
      const [lecturesRes, videosRes] = await Promise.all([
        axios.get(`/lecture/course/${courseId}`),
        axios.get(`/video/course/${courseId}`).catch(() => ({ data: [] }))
      ]);
      
      const courseDirectLinks = (courseData?.youtubeLinks || []).map((link, idx) => ({
        _id: `course-direct-${idx}`,
        title: `Resource ${idx + 1}`,
        videoUrl: link,
        videoType: 'youtube',
        contentType: 'direct',
        order: -1
      }));

      const allContent = [
        ...courseDirectLinks,
        ...(lecturesRes.data || []).map(l => ({ ...l, contentType: 'lecture' })),
        ...(videosRes.data || []).map(v => ({ ...v, contentType: 'video' }))
      ];

      allContent.sort((a, b) => (a.order || 99) - (b.order || 99));
      setVideos(allContent);
      
      if (allContent.length > 0 && !activeVideo) {
        setActiveVideo(allContent[0]);
      }
    } catch (err) {
      console.error('Error fetching content:', err);
    }
  };

  const isTeacher = user && course && (
    (course.teacher?._id || course.teacher || '').toString().toLowerCase() === (user._id || user.id || '').toString().toLowerCase() ||
    user.role === 'admin'
  );

  const handleDeleteVideo = async (e, vid) => {
    e.stopPropagation();
    if (!window.confirm(`Are you sure you want to remove this ${vid.contentType}?`)) return;
    
    try {
      if (vid.contentType === 'lecture') {
        await axios.delete(`/lecture/${vid._id}`);
      } else {
        await axios.delete(`/teacher/videos/${vid._id}`);
      }
      fetchVideos();
      if (activeVideo?._id === vid._id) setActiveVideo(null);
    } catch (err) {
      alert('Error deleting item');
    }
  };

  const handleEditClick = (e, vid) => {
    e.stopPropagation();
    setEditingId(vid._id);
    setEditFormData({ 
      title: vid.title, 
      duration: vid.duration || '',
      videoType: vid.videoType === 'youtube' ? 'youtube' : 'file',
      youtubeUrl: vid.videoType === 'youtube' ? vid.videoUrl : '',
      videoFile: null
    });
  };

  const handleUpdateVideo = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      const formData = new FormData();
      formData.append('title', editFormData.title);
      formData.append('duration', editFormData.duration);
      formData.append('videoType', editFormData.videoType);
      
      if (editFormData.videoType === 'file' && editFormData.videoFile) {
        // Use 'video' for lectures and 'videoFile' for general videos as expected by their controllers
        const isLecture = videos.find(v => v._id === editingId)?.contentType === 'lecture';
        formData.append(isLecture ? 'video' : 'videoFile', editFormData.videoFile);
      } else if (editFormData.videoType === 'youtube') {
        formData.append('youtubeUrl', editFormData.youtubeUrl);
        formData.append('videoUrl', editFormData.youtubeUrl); // Fallback for lecture controller
      }

      const config = { headers: { 'Content-Type': 'multipart/form-data' } };
      
      if (videos.find(v => v._id === editingId)?.contentType === 'lecture') {
        await axios.put(`/lecture/${editingId}`, formData, config);
      } else {
        await axios.put(`/teacher/videos/${editingId}`, formData, config);
      }
      
      setEditingId(null);
      fetchVideos();
      if (activeVideo?._id === editingId) {
        // After save, we should ideally re-fetch or update local state
        setActiveVideo(null); // Force reload
      }
    } catch (err) {
      alert('Error updating item');
    } finally {
      setSaving(false);
    }
  };

  const handleAddNewVideo = async (e) => {
    e.preventDefault();
    if (!newVideoData.videoFile || !newVideoData.title) return alert('Please provide title and video file');
    
    try {
      setSaving(true);
      const data = new FormData();
      data.append('title', newVideoData.title);
      data.append('description', 'Uploaded via course player');
      data.append('course', courseId);
      data.append('videoType', 'file');
      data.append('videoFile', newVideoData.videoFile);

      await axios.post('/teacher/videos', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      alert('Video added successfully!');
      setIsAddingNew(false);
      setNewVideoData({ title: '', videoFile: null });
      fetchVideos();
    } catch (err) {
      alert('Error uploading video: ' + (err.response?.data?.message || err.message));
    } finally {
      setSaving(false);
    }
  };

  const getNormalizedVideo = (vid) => {
    if (!vid) return null;
    let type = vid.videoType;
    let url = vid.videoUrl;

    if (!type && url) {
      if (url.includes('youtube.com') || url.includes('youtu.be')) {
        type = 'youtube';
        const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
        const match = url.match(regExp);
        if (match && match[2].length === 11) url = match[2];
      } else {
        type = 'file';
      }
    }
    return { ...vid, videoType: type, videoUrl: url };
  };

  if (loading) return (
    <div className="flex flex-col h-screen items-center justify-center bg-[#1c1d1f] text-white">
      <div className="w-10 h-10 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mb-4"></div>
      <p className="text-[10px] font-black uppercase tracking-[0.3em]">Opening Classroom...</p>
    </div>
  );

  if (error) return (
    <div className="flex h-screen items-center justify-center bg-white p-10 text-center">
      <div className="max-w-md">
        <Lock size={48} className="mx-auto text-red-500 mb-6" />
        <h3 className="text-2xl font-black uppercase text-gray-900 mb-2">Access Denied</h3>
        <p className="text-gray-500 mb-8">{error}</p>
        <button onClick={onBack} className="bg-gray-900 text-white px-10 py-4 rounded-xl font-bold uppercase text-xs tracking-widest">Go Back</button>
      </div>
    </div>
  );

  const activeVideoData = getNormalizedVideo(activeVideo);

  return (
    <div className="h-screen bg-white flex flex-col overflow-hidden font-sans">
      
      {/* 1. HEADER (UDEMY BAR) */}
      <header className="h-[56px] bg-[#1c1d1f] flex items-center justify-between px-4 shrink-0 z-[200] border-b border-white/5">
        <div className="flex items-center gap-4 overflow-hidden">
           <button onClick={onBack} className="hover:bg-white/10 p-2 rounded-lg transition-colors text-white">
             <ChevronLeft size={20} />
           </button>
           <div className="w-px h-6 bg-white/10 mx-1 hidden sm:block"></div>
           <h2 className="text-sm font-bold text-white truncate max-w-[400px] hidden sm:block uppercase tracking-tight">
             {course?.title}
           </h2>
        </div>

        <div className="flex items-center gap-4">

           <button 
             onClick={() => setIsSidebarOpen(!isSidebarOpen)}
             className="bg-white/5 hover:bg-white/10 text-white px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all border border-white/5 flex items-center gap-2"
           >
             {isSidebarOpen ? <X size={14} /> : <Menu size={14} />}
             {isSidebarOpen ? 'Hide Content' : 'Course Content'}
           </button>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden relative">
        
        {/* 2. MAIN PLAYER & TABS AREA */}
        <main className="flex-1 flex flex-col min-w-0 bg-[#000] overflow-y-auto custom-scrollbar-udemy">
           
           {/* PLAYER WRAPPER */}
           <section className="bg-black w-full flex items-center justify-center relative py-4 lg:py-0">
              <div className="w-full max-w-[1100px] aspect-video relative group shadow-2xl shadow-black/80">
                {activeVideoData ? (
                  activeVideoData.videoType === 'youtube' ? (
                    <iframe
                      src={`https://www.youtube.com/embed/${activeVideoData.videoUrl}?autoplay=1&modestbranding=1&rel=0`}
                      title={activeVideoData.title}
                      frameBorder="0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full"
                    ></iframe>
                  ) : (
                    <video 
                      src={activeVideoData.videoUrl?.startsWith('http') ? activeVideoData.videoUrl : `http://localhost:5000/uploads/${activeVideoData.videoUrl}`} 
                      controls 
                      className="w-full h-full object-contain"
                      poster={`http://localhost:5000/uploads/${course?.thumbnail}`}
                      autoPlay
                    />
                  )
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center bg-[#1c1d1f]">
                    <div className="text-center">
                       <PlayCircle size={40} className="text-gray-800 mx-auto mb-2 animate-pulse" />
                       <p className="text-gray-600 font-bold uppercase tracking-widest text-[8px]">Select a lecture to preview</p>
                    </div>
                  </div>
                )}
              </div>
           </section>

           {/* DETAILS AREA (WHITE SECTION) */}
           <section className="bg-white flex-1 min-h-[400px]">
              <div className="max-w-[900px] mx-auto p-6 md:p-8">
                 
                 {/* SIMPLIFIED OVERVIEW DETAILS (BELOW PLAYER) */}
                 <div className="animate-in fade-in slide-in-from-bottom-2 duration-500 space-y-8">
                    <div>
                      <h2 className="text-xl font-black italic uppercase tracking-tighter text-gray-900 mb-4 underline decoration-purple-500/30 underline-offset-8">Course Overview</h2>
                      <div className="text-gray-700 leading-relaxed text-[14px] font-medium max-w-2xl">
                        <p>{course?.description}</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-gray-50">
                       <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gray-900 text-white flex items-center justify-center shadow-lg">
                             <Layout size={16} />
                          </div>
                          <div>
                             <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-0.1">Category</p>
                             <span className="text-[13px] font-black italic uppercase italic tracking-tighter text-gray-900">{course?.category}</span>
                          </div>
                       </div>
                       <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gray-100 text-gray-900 flex items-center justify-center">
                             <BookOpen size={16} />
                          </div>
                          <div>
                             <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-0.1">Content</p>
                             <span className="text-[13px] font-black italic uppercase italic tracking-tighter text-gray-900">{videos.length} Lectures</span>
                          </div>
                       </div>
                       <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-gray-100 text-gray-900 flex items-center justify-center">
                             <Clock size={16} />
                          </div>
                          <div>
                             <p className="text-[9px] font-bold text-gray-400 uppercase tracking-widest mb-0.1">Instructor</p>
                             <span className="text-[13px] font-black italic uppercase italic tracking-tighter text-gray-900">{course?.teacher?.name}</span>
                          </div>
                       </div>
                    </div>
                 </div>
              </div>
           </section>
        </main>

        {/* 3. SIDEBAR CURRICULUM (RIGHT) */}
        <aside className={`${isSidebarOpen ? 'w-full lg:w-[350px]' : 'w-0'} transition-all duration-300 ease-in-out border-l border-gray-100 bg-white flex flex-col shrink-0 overflow-hidden absolute inset-y-0 right-0 lg:relative z-[150]`}>
           <div className="p-4 border-b border-gray-100 bg-gray-50 flex items-center justify-between shrink-0">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-gray-900">Course Content</h3>
              <button 
                onClick={() => setIsSidebarOpen(false)}
                className="lg:hidden text-gray-400"
              >
                <X size={16} />
              </button>
           </div>

           <div className="flex-1 overflow-y-auto custom-scrollbar-sidebar bg-white">
              {videos.length === 0 ? (
                <div className="py-20 text-center px-8">
                   <Lock size={18} className="mx-auto text-gray-200 mb-4" />
                   <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">No lectures found</p>
                </div>
              ) : (
                videos.map((vid, i) => (
                  <button
                    key={vid._id}
                    onClick={() => setActiveVideo(vid)}
                    className={`w-full text-left p-4 transition-all flex gap-3 items-start border-l-[4px] group relative ${
                      activeVideo?._id === vid._id 
                        ? 'bg-purple-50 border-purple-600' 
                        : 'bg-white border-transparent hover:bg-gray-50'
                    }`}
                  >
                    <div className={`mt-0.5 shrink-0 w-5 h-5 rounded-md flex items-center justify-center transition-all ${
                       activeVideo?._id === vid._id ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-400 group-hover:bg-gray-200'
                    }`}>
                       {getNormalizedVideo(vid).videoType === 'youtube' ? <Youtube size={10} /> : <PlayCircle size={12} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                         <span className="text-[8px] font-bold text-gray-400 uppercase">Lecture {i + 1}</span>
                      </div>
                      <h4 className={`text-[11px] font-bold leading-tight ${activeVideo?._id === vid._id ? 'text-gray-900' : 'text-gray-600 group-hover:text-gray-900'}`}>
                        {vid.title}
                      </h4>
                    </div>

                    {isTeacher && !vid._id.toString().startsWith('course-direct') && (
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all ml-2">

                        <button 
                          onClick={(e) => handleDeleteVideo(e, vid)}
                          className="p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 rounded-md transition-all"
                          title="Remove"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    )}

                    {activeVideo?._id === vid._id && !isTeacher && (
                       <div className="absolute right-4 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-purple-600 animate-pulse" />
                    )}

                    {/* Simplified Inline Edit Form Overlay: FILE REPLACEMENT ONLY */}
                    {editingId === vid._id && (
                      <div className="absolute inset-0 z-[210] bg-white/95 backdrop-blur-sm border-2 border-purple-500 p-4 flex flex-col items-center justify-center gap-4 shadow-2xl animate-in zoom-in-95 duration-200">
                        <button 
                          onClick={(e) => { e.stopPropagation(); setEditingId(null); }} 
                          className="absolute top-2 right-2 text-gray-400 hover:text-red-500 transition-colors"
                        >
                          <X size={16} />
                        </button>
                        
                        <div className="w-full text-center">
                          <p className="text-[10px] font-black uppercase tracking-[0.2em] text-purple-600 mb-4">Replace Video File</p>
                          
                          <div className="relative group">
                             <input 
                               type="file" 
                               id={`file-upload-${vid._id}`}
                               className="hidden" 
                               accept="video/*"
                               onChange={(e) => setEditFormData({...editFormData, videoFile: e.target.files[0]})}
                               onClick={(e) => e.stopPropagation()}
                             />
                             <label 
                               htmlFor={`file-upload-${vid._id}`}
                               className="w-full flex flex-col items-center justify-center gap-3 py-6 border-2 border-dashed border-purple-100 rounded-[2rem] cursor-pointer hover:border-purple-400 hover:bg-purple-50/50 transition-all group-hover:scale-[1.02] active:scale-95"
                               onClick={(e) => e.stopPropagation()}
                             >
                                <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-600 flex items-center justify-center shadow-lg shadow-purple-200">
                                   <VideoIcon size={20} />
                                </div>
                                <span className="text-[11px] font-black text-gray-600 truncate max-w-[200px] px-4">
                                   {editFormData.videoFile ? editFormData.videoFile.name : 'Click to Choose Video'}
                                </span>
                             </label>
                          </div>
                        </div>
                        <button 
                          disabled={saving || !editFormData.videoFile}
                          onClick={handleUpdateVideo}
                          className="w-full bg-purple-600 hover:bg-purple-700 text-white rounded-2xl py-4 text-[11px] font-black uppercase tracking-widest flex items-center justify-center gap-2 shadow-xl shadow-purple-200 transition-all hover:scale-[1.03] active:scale-95 disabled:opacity-30 disabled:hover:scale-100"
                        >
                          {saving ? 'Processing...' : <><Check size={16} /> Update Media</>}
                        </button>
                      </div>
                    )}
                  </button>
                ))
              )}

               {/* Teacher Add New Video Button at bottom of playlist */}
               {isTeacher && (
                 <div className="p-6 border-t border-gray-50 bg-gray-50/30">
                    {!isAddingNew ? (
                      <button 
                        onClick={() => setIsAddingNew(true)}
                        className="w-full py-4 px-6 bg-[#1c1d1f] hover:bg-black text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-gray-200 transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-2"
                      >
                         <VideoIcon size={16} className="text-purple-500" />
                         Add New Video to Playlist
                      </button>
                    ) : (
                      <form onSubmit={handleAddNewVideo} className="space-y-4 animate-in slide-in-from-bottom-4 duration-300">
                         <div className="flex justify-between items-center mb-2">
                            <span className="text-[9px] font-black uppercase tracking-widest text-purple-600">New Video Details</span>
                            <button type="button" onClick={() => setIsAddingNew(false)} className="text-gray-400 hover:text-red-500"><X size={14} /></button>
                         </div>
                         <input 
                           type="text" 
                           placeholder="Video Title..."
                           value={newVideoData.title}
                           onChange={(e) => setNewVideoData({...newVideoData, title: e.target.value})}
                           className="w-full px-4 py-3 bg-white border border-gray-200 rounded-xl text-[11px] font-bold outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500"
                           required
                         />
                         <div className="relative">
                            <input 
                              type="file" 
                              id="new-video-file"
                              accept="video/*"
                              className="hidden"
                              onChange={(e) => setNewVideoData({...newVideoData, videoFile: e.target.files[0]})}
                              required
                            />
                            <label 
                              htmlFor="new-video-file"
                              className="block w-full text-center py-4 border-2 border-dashed border-gray-100 rounded-xl bg-white cursor-pointer hover:bg-gray-50 transition-colors"
                            >
                               <span className="text-[10px] font-bold text-gray-500">
                                 {newVideoData.videoFile ? newVideoData.videoFile.name : 'Select Video File'}
                               </span>
                            </label>
                         </div>
                         <button 
                           type="submit"
                           disabled={saving}
                           className="w-full py-4 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-purple-100 disabled:opacity-50"
                         >
                            {saving ? 'Uploading...' : 'Confirm Upload'}
                         </button>
                      </form>
                    )}
                 </div>
               )}
            </div>
         </aside>
      </div>

      <style jsx>{`
        .custom-scrollbar-udemy::-webkit-scrollbar { width: 10px; }
        .custom-scrollbar-udemy::-webkit-scrollbar-track { background: #000; }
        .custom-scrollbar-udemy::-webkit-scrollbar-thumb { background: #333; border-radius: 4px; border: 2px solid #000; }
        
        .custom-scrollbar-sidebar::-webkit-scrollbar { width: 5px; }
        .custom-scrollbar-sidebar::-webkit-scrollbar-track { background: #fff; }
        .custom-scrollbar-sidebar::-webkit-scrollbar-thumb { background: #ddd; border-radius: 10px; }
        
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
};

export default StudentWatchCourse;
