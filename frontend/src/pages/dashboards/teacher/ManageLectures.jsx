import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Plus, Trash2, Edit2, Play, Check, X, ArrowLeft, UploadCloud } from 'lucide-react';

const ManageLectures = ({ course, onBack }) => {
  const [lectures, setLectures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    videoUrl: '', // For now using external URL, can be adapted for upload
    order: 1
  });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchLectures();
  }, [course._id]);

  const fetchLectures = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`/lecture/course/${course._id}`);
      setLectures(res.data || []);
    } catch (err) {
      console.error('Error fetching lectures:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setUploading(true);
      const data = { ...formData, courseId: course._id };
      await axios.post('/lecture', data);
      setIsAdding(false);
      setFormData({ title: '', description: '', videoUrl: '', order: (lectures.length + 1) });
      fetchLectures();
    } catch (err) {
      alert('Error creating lecture: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this lecture?')) return;
    try {
      await axios.delete(`/lecture/${id}`);
      fetchLectures();
    } catch (err) {
      alert('Error deleting lecture');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-gray-500 hover:text-purple-600 transition-colors font-bold text-xs uppercase tracking-widest"
        >
          <ArrowLeft size={16} /> Back to Courses
        </button>
        <button
          onClick={() => {
            setIsAdding(true);
            setFormData({ ...formData, order: lectures.length + 1 });
          }}
          className="bg-purple-600 text-white px-6 py-2 rounded-xl font-bold text-xs uppercase tracking-widest flex items-center gap-2 shadow-lg shadow-purple-200 hover:scale-105 active:scale-95 transition-all"
        >
          <Plus size={16} /> Add Lecture
        </button>
      </div>

      <div className="bg-[#1c1d1f] p-8 rounded-3xl text-white">
        <h2 className="text-2xl font-black italic uppercase tracking-tighter italic">Manage Curriculum</h2>
        <p className="text-purple-400 text-xs font-bold uppercase tracking-[0.3em] mt-1">{course.title}</p>
        <p className="text-gray-400 text-[10px] mt-4 uppercase font-bold tracking-widest opacity-60">First 2 lectures will be available as Free Preview</p>
      </div>

      {isAdding && (
        <div className="bg-white rounded-3xl p-8 border border-purple-100 shadow-xl shadow-purple-50">
          <h3 className="text-lg font-black uppercase italic text-gray-800 mb-6">New Lecture</h3>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-gray-400">Title</label>
                <input
                  type="text" required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 font-bold"
                  placeholder="e.g. Introduction to React"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase text-gray-400">Video URL (Public Link)</label>
                <input
                  type="url" required
                  value={formData.videoUrl}
                  onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                  className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 font-bold"
                  placeholder="YouTube/Vimeo/Direct MP4 Link"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase text-gray-400">Description</label>
              <textarea
                rows="3"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 font-medium"
                placeholder="What will students learn in this lecture?"
              />
            </div>

            <div className="flex justify-end gap-3 pt-4">
              <button type="button" onClick={() => setIsAdding(false)} className="px-6 py-2 text-gray-400 font-bold uppercase text-[10px] tracking-widest hover:text-red-500">Cancel</button>
              <button type="submit" disabled={uploading} className="bg-purple-600 text-white px-8 py-3 rounded-xl font-bold uppercase text-[10px] tracking-widest shadow-lg shadow-purple-100 disabled:opacity-50">
                {uploading ? 'Processing...' : 'Save Lecture'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="space-y-3">
        {loading ? (
          <div className="py-10 text-center text-gray-400">Loading curriculum...</div>
        ) : lectures.length === 0 ? (
          <div className="py-20 text-center bg-gray-50 rounded-3xl border border-dashed border-gray-200">
            <p className="text-gray-400 font-bold italic uppercase tracking-widest">Curriculum is empty</p>
          </div>
        ) : (
          lectures.map((lecture, index) => (
            <div key={lecture._id} className="bg-white p-4 rounded-2xl border border-gray-100 flex items-center justify-between hover:border-purple-200 transition-all group">
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black italic ${index < 2 ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-400'}`}>
                  {index + 1}
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 group-hover:text-purple-600 transition-colors">{lecture.title}</h4>
                  <div className="flex items-center gap-3 mt-1">
                    <span className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${index < 2 ? 'bg-blue-50 text-blue-500 border border-blue-100' : 'bg-gray-50 text-gray-400 border border-gray-100'}`}>
                      {index < 2 ? 'Free Preview' : 'Premium'}
                    </span>
                    <span className="text-[9px] text-gray-400 font-bold flex items-center gap-1">
                      <Play size={10} /> {lecture.videoUrl.substring(0, 30)}...
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
                <button onClick={() => handleDelete(lecture._id)} className="p-2 text-gray-400 hover:bg-red-50 hover:text-red-500 rounded-lg transition-all" title="Delete">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ManageLectures;
