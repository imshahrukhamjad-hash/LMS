import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import AuthContext from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { PlayCircle, Video as VideoIcon, ChevronLeft, Layout, BookOpen, Clock, Lock, Youtube, Trash2, Edit2, X, Check } from 'lucide-react';

const WatchCourse = () => {
  const { courseId } = useParams();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [course, setCourse] = useState(null);
  const [videos, setVideos] = useState([]);
  const [activeVideo, setActiveVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { socket } = useSocket();

  useEffect(() => {
    if (!socket || !courseId) return;

    // Join room for this specific course
    socket.emit('join_course_room', courseId);

    const handlePlaylistUpdate = () => {
      console.log('Real-time: Playlist updated signal received for course:', courseId);
      fetchVideos();
      // Optional: you could add a toast here like "New video added to playlist!"
    };

    socket.on('playlist_updated', handlePlaylistUpdate);

    return () => {
      socket.off('playlist_updated', handlePlaylistUpdate);
      socket.emit('leave_course_room', courseId);
    };
  }, [socket, courseId]);

  // Editing states
  const [editingId, setEditingId] = useState(null);
  const [editFormData, setEditFormData] = useState({
    title: '',
    description: '',
    duration: ''
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchCourseData();
  }, [courseId]);

  const fetchCourseData = async () => {
    try {
      setLoading(true);
      setError('');
      
      let courseData = null;
      try {
        const courseRes = await axios.get(`/course/${courseId}`);
        courseData = courseRes.data;
        setCourse(courseData);
      } catch (err) {
        console.error('Error fetching course:', err);
        setError('Course details not found or access denied');
        setLoading(false);
        return;
      }

      fetchVideos();
      setLoading(false);
    } catch (err) {
      console.error('General error:', err);
      setError('Unexpected error loading classroom');
      setLoading(false);
    }
  };

  const fetchVideos = async () => {
    try {
      const videosRes = await axios.get(`/video/course/${courseId}`);
      const videoList = videosRes.data;
      setVideos(videoList);
      
      if (videoList.length > 0 && !activeVideo) {
        setActiveVideo(videoList[0]);
      }
    } catch (err) {
      console.warn('Error fetching videos:', err);
    }
  };

  const isTeacher = user && course && (
    (course.teacher?._id || course.teacher || '').toString().toLowerCase() === (user._id || user.id || '').toString().toLowerCase() ||
    user.role === 'admin'
  );

  const handleDeleteVideo = async (e, videoId) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to remove this video from the playlist?')) return;
    
    try {
      await axios.delete(`/teacher/videos/${videoId}`);
      fetchVideos();
      if (activeVideo?._id === videoId) {
        setActiveVideo(null);
      }
    } catch (err) {
      alert('Error deleting video');
    }
  };

  const handleEditClick = (e, video) => {
    e.stopPropagation();
    setEditingId(video._id);
    setEditFormData({
      title: video.title,
      description: video.description || '',
      duration: video.duration || ''
    });
  };

  const handleUpdateVideo = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      await axios.put(`/teacher/videos/${editingId}`, editFormData);
      setEditingId(null);
      fetchVideos();
      if (activeVideo?._id === editingId) {
        setActiveVideo({ ...activeVideo, ...editFormData });
      }
    } catch (err) {
      alert('Error updating video');
    } finally {
      setSaving(false);
    }
  };

  const isOffline = course?.category?.toLowerCase() === 'offline';

  const PlayerSection = () => (
    <div className="relative aspect-video bg-black rounded-[2.5rem] overflow-hidden shadow-2xl border border-white/5 group">
      {activeVideo ? (
        activeVideo.videoType === 'youtube' ? (
          <iframe
            src={`https://www.youtube.com/embed/${activeVideo.videoUrl}?autoplay=1&modestbranding=1&rel=0`}
            title={activeVideo.title}
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full"
          ></iframe>
        ) : (
          <video 
            src={`http://localhost:5000/uploads/videos/${activeVideo.videoUrl}`} 
            controls 
            className="w-full h-full object-contain"
            poster={`http://localhost:5000/uploads/${course?.thumbnail}`}
          />
        )
      ) : (
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-gray-500 font-bold uppercase tracking-widest text-sm">No Active Video Content</p>
        </div>
      )}
    </div>
  );

  const DetailsSection = () => (
    <div className="space-y-6 pt-6 mb-10">
       <div className="flex items-center gap-3">
          <span className="bg-blue-600 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">Now Watching</span>
          <span className="text-gray-600">•</span>
          <span className="text-gray-400 font-bold text-xs uppercase tracking-widest">{course?.category || 'General'}</span>
       </div>
       <h2 className="text-4xl font-black italic uppercase tracking-tighter leading-tight bg-gradient-to-r from-white to-gray-400 bg-clip-text text-transparent">
          {activeVideo?.title || course?.title || 'Select a Lesson'}
       </h2>
       <div className="text-gray-400 text-lg leading-relaxed max-w-4xl bg-[#111] p-6 rounded-3xl border border-white/5 shadow-inner">
          <h3 className="text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Course Overview & Content</h3>
          <p>{activeVideo?.description || course?.description || 'No overview available.'}</p>
       </div>

      {/* Course Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
         <div className="bg-white/5 border border-white/5 p-6 rounded-[2rem] hover:bg-white/[0.07] transition-all">
            <BookOpen className="text-blue-500 mb-4" size={24} />
            <h4 className="font-black uppercase text-xs tracking-widest mb-1">Total Lessons</h4>
            <p className="text-2xl font-black italic">{videos.length} Lectures</p>
         </div>
         <div className="bg-white/5 border border-white/5 p-6 rounded-[2rem] hover:bg-white/[0.07] transition-all">
            <Clock className="text-purple-500 mb-4" size={24} />
            <h4 className="font-black uppercase text-xs tracking-widest mb-1">Total Content</h4>
            <p className="text-2xl font-black italic">{videos.reduce((acc, obj) => acc + (obj.duration || 0), 0)} Minutes</p>
         </div>
         <div className="bg-white/5 border border-white/5 p-6 rounded-[2rem] hover:bg-white/[0.07] transition-all">
            <Layout className="text-teal-500 mb-4" size={24} />
            <h4 className="font-black uppercase text-xs tracking-widest mb-1">Category</h4>
            <p className="text-2xl font-black italic">{course?.category}</p>
         </div>
      </div>
    </div>
  );

  const PlaylistSection = ({ horizontal = false }) => (
     <div className={`p-4 ${horizontal ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 pb-20' : 'space-y-3'}`}>
        {videos.length === 0 ? (
          <div className="p-10 text-center opacity-40 col-span-full">
             <Lock size={32} className="mx-auto mb-4" />
             <p className="text-[10px] font-black uppercase tracking-widest">No Library Videos Available</p>
          </div>
        ) : (
          videos.map((vid, i) => (
            <div key={vid._id} className="relative">
              <button
                onClick={() => setActiveVideo(vid)}
                className={`w-full text-left p-4 rounded-3xl transition-all border flex gap-4 items-center group ${
                  activeVideo?._id === vid._id 
                    ? 'bg-blue-600/10 border-blue-500/30 text-white shadow-lg' 
                    : 'bg-white/5 border-white/5 text-gray-400 hover:bg-white/[0.08] hover:border-white/10 hover:text-white'
                }`}
              >
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-all ${
                  activeVideo?._id === vid._id ? 'bg-blue-600 text-white scale-110 shadow-lg shadow-blue-500/40' : 'bg-black/60 text-gray-600'
                }`}>
                  {vid.videoType === 'youtube' ? <Youtube size={20} /> : <PlayCircle size={20} />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[9px] font-black text-blue-500 uppercase tracking-widest">Lesson {i + 1}</span>
                    {vid.videoType === 'youtube' && <span className="bg-red-600/20 text-red-500 text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded italic">YouTube</span>}
                  </div>
                  <h4 className="text-sm font-black italic uppercase tracking-tighter truncate leading-none">
                    {vid.title}
                  </h4>
                  <div className="flex items-center gap-2 mt-2 opacity-60">
                    <Clock size={10} />
                    <span className="text-[10px] font-bold">{vid.duration || '5'} min</span>
                  </div>
                </div>
                
                {isTeacher && (
                  <div className="flex flex-col gap-1 md:gap-2 ml-auto">
                    <button 
                      onClick={(e) => handleEditClick(e, vid)}
                      className="p-1.5 md:p-2 bg-white/10 hover:bg-blue-600 hover:text-white rounded-xl transition-all text-white/60 flex items-center justify-center shadow-lg"
                      title="Edit Video"
                    >
                      <Edit2 size={12} className="md:w-[14px] md:h-[14px]" />
                    </button>
                    <button 
                      onClick={(e) => handleDeleteVideo(e, vid._id)}
                      className="p-1.5 md:p-2 bg-white/10 hover:bg-red-600 hover:text-white rounded-xl transition-all text-white/60 flex items-center justify-center shadow-lg"
                      title="Remove Video"
                    >
                      <Trash2 size={12} className="md:w-[14px] md:h-[14px]" />
                    </button>
                  </div>
                )}
                
                {activeVideo?._id === vid._id && !isTeacher && (
                  <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse shrink-0" />
                )}
              </button>

              {/* Inline Edit Form */}
              {editingId === vid._id && (
                <div className="absolute inset-0 z-20 bg-black/95 rounded-3xl p-4 flex flex-col gap-3 border border-blue-500/50">
                   <div className="flex justify-between items-center">
                      <h5 className="text-[10px] font-black uppercase tracking-widest text-blue-500">Edit Lesson Details</h5>
                      <button onClick={(e) => { e.stopPropagation(); setEditingId(null); }} className="text-gray-500 hover:text-white"><X size={14} /></button>
                   </div>
                   <input 
                      className="bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 text-xs font-bold focus:ring-1 focus:ring-blue-500 outline-none"
                      value={editFormData.title}
                      onChange={(e) => setEditFormData({...editFormData, title: e.target.value})}
                      placeholder="Video Title"
                   />
                   <div className="flex gap-2">
                      <input 
                        className="bg-white/5 border border-white/10 rounded-xl px-3 py-1.5 text-xs font-bold w-20 outline-none"
                        value={editFormData.duration}
                        onChange={(e) => setEditFormData({...editFormData, duration: e.target.value})}
                        placeholder="Min"
                        type="number"
                      />
                      <button 
                        disabled={saving}
                        onClick={handleUpdateVideo}
                        className="flex-1 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2"
                      >
                         {saving ? '...' : <><Check size={14} /> Save</>}
                      </button>
                   </div>
                </div>
              )}
            </div>
          ))
        )}
     </div>
  );

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans flex flex-col pt-16 md:pt-20">
      {/* Top Navigation */}
      <header className="h-16 md:h-20 bg-black/40 backdrop-blur-xl border-b border-white/5 flex items-center justify-between px-6 md:px-8 absolute top-0 w-full z-50">
        <div className="flex items-center gap-4 md:gap-6">
          <button 
            onClick={() => navigate('/student/dashboard')} 
            className="w-10 h-10 md:w-12 md:h-12 bg-white/5 hover:bg-white/10 rounded-full flex items-center justify-center border border-white/10 transition-all group shrink-0"
          >
            <ChevronLeft size={20} className="group-hover:-translate-x-0.5 transition-transform" />
          </button>
          <div>
            <h1 className="text-lg md:text-xl font-black italic uppercase tracking-tighter leading-none line-clamp-1">{course?.title}</h1>
            <p className="text-[9px] md:text-[10px] font-bold text-gray-500 uppercase tracking-widest mt-1 hidden sm:block">Instructor: {course?.teacher?.name}</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
           <div className="bg-blue-600/10 border border-blue-500/20 px-3 py-1.5 md:px-4 md:py-2 rounded-xl">
              <span className="text-blue-500 text-[9px] md:text-[10px] font-black uppercase tracking-widest">Enrolled</span>
           </div>
        </div>
      </header>

      {/* Conditionally Render Layout based on Category */}
      {isOffline ? (
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* Playlist Sidebar (LEFT) */}
          <div className="w-full lg:w-1/4 bg-[#0a0a0a] border-r border-white/5 flex flex-col h-1/3 lg:h-full z-10 lg:z-auto order-2 lg:order-1 overflow-y-auto custom-scrollbar">
             <div className="p-6 md:p-8 border-b border-white/5 sticky top-0 bg-[#0a0a0a]/90 backdrop-blur-md z-10">
                <h3 className="text-lg font-black italic uppercase tracking-tighter mb-1">Course Playlist</h3>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest italic">{course?.category} Learning</p>
             </div>
             <PlaylistSection horizontal={false} />
          </div>

          {/* Main Player Area (RIGHT) */}
          <div className="w-full lg:w-3/4 flex-1 h-2/3 lg:h-full overflow-y-auto custom-scrollbar p-6 lg:p-10 order-1 lg:order-2">
             <div className="max-w-5xl mx-auto">
               <PlayerSection />
               <DetailsSection />
             </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6 lg:p-10">
          <div className="max-w-5xl mx-auto">
             <PlayerSection />
             <DetailsSection />
             
             {/* If there are lists of videos for these categories, display them horizontally */}
             {videos.length > 0 && (
                <div className="mt-6 border-t border-white/5 pt-10">
                  <h3 className="text-2xl font-black italic uppercase tracking-tighter mb-4 text-white p-4">More Course Videos</h3>
                  <PlaylistSection horizontal={true} />
                </div>
             )}
          </div>
        </div>
      )}
    </div>
  );
};

export default WatchCourse;