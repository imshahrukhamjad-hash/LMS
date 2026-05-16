import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Star, Trash2, Search, Filter, MessageSquare, 
  User, BookOpen, Clock, AlertCircle, RefreshCw 
} from 'lucide-react';

const AdminReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [toast, setToast] = useState(null);

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const response = await axios.get('/course/reviews/admin');
      setReviews(response.data);
    } catch (err) {
      console.error('Error fetching reviews:', err);
      // Only show toast if it's not a 401/403 which would trigger logout anyway
      if (err.response?.status !== 401 && err.response?.status !== 403) {
        showToast('Failed to load feedback', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const handleDelete = async (courseId, reviewId) => {
    if (!window.confirm('Are you absolutely sure you want to purge this review from the records?')) return;
    
    try {
      await axios.delete(`/course/reviews/admin/${courseId}/${reviewId}`);
      setReviews(reviews.filter(r => r._id !== reviewId));
      showToast('Review purged successfully', 'success');
    } catch (err) {
      console.error('Error deleting review:', err);
      showToast('Operation failed', 'error');
    }
  };

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const filteredReviews = reviews.filter(rev => 
    rev.comment?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    rev.student?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    rev.courseTitle?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 border-4 border-purple-100 border-t-purple-600 rounded-full animate-spin" />
        <p className="text-gray-400 font-medium animate-pulse">Syncing global feedback...</p>
      </div>
    );
  }

  return (
    <div className="max-w-[1600px] mx-auto p-4 md:p-8 space-y-10 animate-in fade-in duration-700">
      {/* Toast Notification */}
      {toast && (
        <div className={`fixed top-8 right-8 z-[9999] px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-right duration-300 ${
          toast.type === 'error' ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
        }`}>
          {toast.type === 'error' ? <AlertCircle size={20} /> : <RefreshCw size={20} className="animate-spin" />}
          <span className="font-bold text-sm tracking-tight">{toast.message}</span>
        </div>
      )}

      {/* Header Section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
        <div>
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-purple-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-purple-200">
              <MessageSquare size={24} />
            </div>
            <h1 className="text-4xl font-black uppercase italic tracking-tighter text-gray-900 leading-none">
              Global <span className="text-purple-600">Feedback</span>
            </h1>
          </div>
          <p className="text-gray-400 font-medium max-w-md">
            Monitor and moderate student experiences across all academic offerings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-purple-600 transition-colors" size={18} />
            <input 
              type="text" 
              placeholder="Search reviews..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-12 pr-6 py-4 bg-white border border-gray-100 rounded-2xl w-full md:w-[300px] focus:outline-none focus:ring-4 focus:ring-purple-50 transition-all font-medium text-gray-600 placeholder:text-gray-300 shadow-sm"
            />
          </div>
          <button 
            onClick={fetchReviews}
            className="p-4 bg-white border border-gray-100 rounded-2xl text-gray-400 hover:text-purple-600 hover:shadow-lg transition-all"
          >
            <RefreshCw size={20} />
          </button>
        </div>
      </div>

      {/* Stats Quick View */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         {[
           { label: 'Total Reviews', value: reviews.length, icon: MessageSquare, color: 'purple' },
           { label: 'Avg Platform Rating', value: (reviews.reduce((s, r) => s + r.rating, 0) / (reviews.length || 1)).toFixed(1), icon: Star, color: 'emerald' },
           { label: 'Critical Feedback', value: reviews.filter(r => r.rating <= 2).length, icon: AlertCircle, color: 'rose' }
         ].map((stat, i) => (
           <div key={i} className="bg-white p-6 rounded-[2.5rem] border border-gray-50 shadow-sm flex items-center gap-6">
              <div className={`w-14 h-14 rounded-2xl bg-${stat.color}-50 flex items-center justify-center text-${stat.color}-600`}>
                 <stat.icon size={26} />
              </div>
              <div>
                 <p className="text-xs font-black uppercase tracking-widest text-gray-400 mb-1">{stat.label}</p>
                 <h4 className="text-2xl font-black text-gray-900 leading-none">{stat.value}</h4>
              </div>
           </div>
         ))}
      </div>

      {/* Reviews Grid */}
      {filteredReviews.length === 0 ? (
        <div className="bg-white rounded-[3rem] p-20 text-center border border-dashed border-gray-200">
           <MessageSquare className="mx-auto text-gray-100 mb-6" size={80} />
           <h3 className="text-xl font-black text-gray-900 uppercase italic tracking-tighter mb-2">No Feedback Found</h3>
           <p className="text-gray-400 font-medium">There are no reviews matching your current filter.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
          {filteredReviews.map(review => (
            <div key={review._id} className="group bg-white rounded-[3rem] p-8 border border-gray-50 shadow-sm hover:shadow-2xl hover:shadow-purple-100 transition-all duration-500 relative overflow-hidden">
               {/* Accent decoration */}
               <div className="absolute top-0 right-0 w-32 h-32 bg-purple-50 rounded-bl-[5rem] -mr-8 -mt-8 opacity-40 group-hover:scale-110 transition-transform duration-700" />
               
               <div className="relative z-10 flex justify-between items-start mb-8">
                  <div className="flex items-center gap-4">
                     <div className="w-14 h-14 rounded-2xl bg-gray-50 flex items-center justify-center text-gray-300 overflow-hidden border border-gray-100">
                        {review.student?.avatar ? (
                          <img src={`http://localhost:5000/uploads/${review.student.avatar}`} className="w-full h-full object-cover" alt="" />
                        ) : (
                          <User size={24} />
                        )}
                     </div>
                     <div>
                        <h4 className="text-lg font-black text-gray-900 leading-tight">{review.studentName}</h4>
                        <p className="text-xs text-purple-600 font-bold uppercase tracking-widest">{review.student?.email}</p>
                     </div>
                  </div>
                  <button 
                    onClick={() => handleDelete(review.courseId, review._id)}
                    className="p-3 text-gray-300 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all"
                    title="Delete Review"
                  >
                     <Trash2 size={18} />
                  </button>
               </div>

               <div className="mb-6">
                  <div className="flex gap-1 mb-3">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={16} className={i < review.rating ? 'text-amber-400 fill-amber-400' : 'text-gray-200'} />
                    ))}
                  </div>
                  <p className="text-gray-600 font-medium leading-relaxed italic">"{review.comment}"</p>
               </div>

               <div className="pt-6 border-t border-gray-50 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-gray-400">
                       <BookOpen size={14} className="text-purple-600" />
                       <span className="text-xs font-bold text-gray-900 tracking-tight">{review.courseTitle}</span>
                    </div>
                    <span className="px-3 py-1 bg-purple-50 text-purple-600 text-[10px] font-black uppercase tracking-widest rounded-lg border border-purple-100">
                       {review.courseCategory}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                       <div className="w-6 h-6 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600 border border-emerald-100">
                          <User size={12} />
                       </div>
                       <span className="text-[11px] font-bold text-gray-500 uppercase tracking-tight italic">
                         Teach: <span className="text-gray-900 border-b border-gray-100">{review.teacherName}</span>
                       </span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-300">
                       <Clock size={12} />
                       <span className="text-[10px] font-black uppercase tracking-tighter">
                         {new Date(review.createdAt).toLocaleDateString()}
                       </span>
                    </div>
                  </div>
               </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminReviews;