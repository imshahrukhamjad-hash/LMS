import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { ChevronDown, Youtube, Film, Trash2, FileVideo } from 'lucide-react';

const VideoLibrary = ({ user, activeCategory, course = null, onBack = null }) => {
  const [videos, setVideos] = useState([]);
  const [courses, setCourses] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    course: course?._id || '',
    videoFile: null
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchVideos();
    if (!course) {
      fetchCourses();
    }
  }, [activeCategory, course]);

  const fetchVideos = async () => {
    try {
      const res = await axios.get('/teacher/videos/teacher');
      let filteredVideos = res.data || [];

      if (course) {
        filteredVideos = filteredVideos.filter(v => v.course?._id === course._id);
      } else {
        filteredVideos = filteredVideos.filter(v => v.course && v.course.category === activeCategory);
      }

      setVideos(filteredVideos);
    } catch (err) {
      console.error('Error fetching videos:', err);
    }
  };

  const fetchCourses = async () => {
    try {
      const res = await axios.get('/course/my-courses');
      // Only show courses belonging to the current active category
      const filtered = (res.data || []).filter(course => course.category === activeCategory);
      setCourses(filtered);
    } catch (err) {
      console.error('Error fetching courses:', err);
    }
  };

  const handleChange = (e) => {
    if (e.target.name === 'videoFile') {
      setFormData({
        ...formData,
        videoFile: e.target.files[0]
      });
    } else {
      setFormData({
        ...formData,
        [e.target.name]: e.target.value
      });
    }
  };


  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.videoFile) {
      alert("Please select a video file!");
      return;
    }

    try {
      setLoading(true);
      const data = new FormData();
      data.append('title', formData.title);
      data.append('description', formData.description || '');
      data.append('course', formData.course);
      data.append('videoType', 'file');
      data.append('videoFile', formData.videoFile);

      await axios.post('/teacher/videos', data, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      alert('Video uploaded successfully!');
      setFormData({
        title: '',
        description: '',
        course: '',
        videoFile: null
      });
      setShowForm(false);
      fetchVideos();
    } catch (err) {
      alert('Error uploading video: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  const deleteVideo = async (videoId) => {
    if (window.confirm('Are you sure?')) {
      try {
        await axios.delete(`/teacher/videos/${videoId}`);
        setVideos(videos.filter(v => v._id !== videoId));
        alert('Video deleted successfully!');
      } catch (err) {
        alert('Error deleting video');
      }
    }
  };

  return (
    <div className="space-y-6">
      {onBack && (
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-gray-500 hover:text-blue-600 transition-colors font-bold text-xs uppercase tracking-widest"
        >
          <Film size={16} /> Back to Courses
        </button>
      )}

      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-black italic uppercase tracking-tighter text-gray-900">Video Library</h2>
          {course && <p className="text-blue-600 text-[10px] font-black uppercase tracking-widest mt-1">Course: {course.title}</p>}
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="bg-[#1c1d1f] text-white py-3 px-6 rounded-2xl hover:bg-gray-800 transition-all font-black uppercase tracking-widest text-[10px] shadow-lg shadow-gray-200"
        >
          {showForm ? 'Cancel Upload' : 'Upload Video'}
        </button>
      </div>

      {/* Upload Form */}
      {showForm && (
        <div className="bg-white rounded-3xl shadow-xl p-8 border border-gray-100">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Video Title</label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                  placeholder="Enter video title"
                />
              </div>

              {!course ? (
                <div>
                  <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Select Course</label>
                  <div className="relative group">
                    <select
                      name="course"
                      value={formData.course}
                      onChange={handleChange}
                      required
                      className="w-full px-4 pr-10 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none cursor-pointer font-bold"
                    >
                      <option value="">Choose a course</option>
                      {courses.map(c => (
                        <option key={c._id} value={c._id}>{c.title}</option>
                      ))}
                    </select>
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-gray-400">
                      <ChevronDown size={18} />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="opacity-60">
                  <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Target Course</label>
                  <div className="w-full px-4 py-3 bg-gray-100 border border-gray-100 rounded-2xl font-black italic text-gray-600">
                    {course.title}
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2 ml-1">Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows="3"
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                  placeholder="Enter video description"
                />
              </div>

              <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 flex gap-4 items-center">
                <Film size={20} className="text-blue-500" strokeWidth={2.5} />
                <h4 className="text-[10px] font-black uppercase tracking-widest text-blue-600">Secure Direct Video Upload</h4>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-black text-gray-400 uppercase tracking-[0.2em] mb-2 ml-1">Video File</label>
                <div className="relative group/vid">
                  <input
                    type="file"
                    name="videoFile"
                    onChange={handleChange}
                    accept="video/*"
                    required
                    className="w-full px-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:ring-2 focus:ring-blue-500 font-bold text-gray-800 outline-none transition-all group-hover/vid:bg-white group-hover/vid:border-blue-100 shadow-sm file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                  />
                </div>
              </div>

              <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-4 flex gap-4 items-start">
                <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                  <FileVideo size={16} className="text-blue-600" />
                </div>
                <div>
                  <h5 className="text-[10px] font-black uppercase tracking-widest text-blue-700 mb-1">Teacher Tip: Direct Sharing</h5>
                  <p className="text-xs text-blue-600/70 font-medium leading-relaxed">
                    Upload your lectures directly. Students will stream them through our secure high-speed video network.
                  </p>
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-4 rounded-xl hover:bg-blue-700 disabled:bg-gray-400 font-black uppercase tracking-widest text-xs transition-all shadow-lg shadow-blue-100"
            >
              {loading ? 'Uploading Video...' : 'Upload Video to Library'}
            </button>
          </form>
        </div>
      )}

      {/* Videos List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {videos.length === 0 ? (
          <div className="col-span-full bg-white rounded-lg shadow p-12 text-center">
            <p className="text-gray-500 text-lg">No videos uploaded yet.</p>
          </div>
        ) : (
          videos.map(video => (
            <div key={video._id} className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-all group">
              <div className="h-44 flex items-center justify-center relative bg-blue-50">
                <FileVideo className="w-16 h-16 text-blue-500 opacity-60 group-hover:scale-110 transition-transform" strokeWidth={1.5} />
                <div className="absolute top-3 right-3">
                  <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-full border bg-white text-blue-600 border-blue-100">
                    Cloud File
                  </span>
                </div>
              </div>
              <div className="p-5">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[10px] font-black text-purple-600 uppercase tracking-widest bg-purple-50 px-2 py-0.5 rounded italic">
                    {video.course?.title || 'Course'}
                  </span>
                </div>
                <h3 className="font-black italic uppercase tracking-tighter text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1">{video.title}</h3>
                <p className="text-xs text-gray-500 mt-2 font-bold line-clamp-2 leading-relaxed h-8">{video.description}</p>
                <div className="mt-5 flex gap-3 pt-4 border-t border-gray-50">
                  <button
                    onClick={() => deleteVideo(video._id)}
                    className="w-full bg-red-50 text-red-600 font-black uppercase tracking-widest text-[10px] py-2.5 rounded-xl hover:bg-red-600 hover:text-white transition-all"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Put Add New Video Button at the bottom as requested */}
      {videos.length > 0 && (
        <div className="mt-8 flex justify-center pb-8">
          <button
            onClick={() => {
              setShowForm(true);
              // Scroll to top where the form is
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="bg-[#1c1d1f] text-white py-4 px-8 rounded-2xl hover:bg-gray-800 transition-all font-black uppercase tracking-widest text-xs shadow-xl shadow-gray-200 flex items-center gap-3 hover:scale-105 active:scale-95"
          >
            <Film size={18} /> Add New Video to Playlist
          </button>
        </div>
      )}
    </div>
  );
};

export default VideoLibrary;
