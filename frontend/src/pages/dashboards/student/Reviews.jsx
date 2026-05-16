import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Star, MessageSquare, BookOpen, Clock, User } from 'lucide-react';
import { motion } from 'framer-motion';

const StarDisplay = ({ rating, onRate }) => (
  <div className="flex items-center gap-1">
    {[1, 2, 3, 4, 5].map(s => (
      <button
        key={s}
        type="button"
        disabled={!onRate}
        onClick={() => onRate && onRate(s)}
        className={`${onRate ? 'hover:scale-125 transition-transform' : 'cursor-default'}`}
      >
        <Star
          size={onRate ? 24 : 16}
          className={s <= Math.round(rating) ? 'text-yellow-400 fill-yellow-400' : 'text-gray-200 fill-gray-200'}
        />
      </button>
    ))}
  </div>
);

const StudentReviews = ({ user }) => {
  const [enrollments, setEnrollments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reviewModal, setReviewModal] = useState(null); // {courseId, courseTitle, existingReview}
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });

  useEffect(() => {
    fetchEnrollments();
  }, []);

  const fetchEnrollments = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/enrollment/my');
      setEnrollments(res.data);
    } catch (err) {
      console.error('Error fetching enrollments:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitReview = async () => {
    try {
      await axios.post(`/course/${reviewModal.courseId}/review`, reviewForm);
      alert('Review submitted! Thank you.');
      setReviewModal(null);
      setReviewForm({ rating: 5, comment: '' });
      fetchEnrollments();
    } catch (err) {
      alert(err.response?.data?.message || 'Error submitting review');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h2 className="text-4xl font-black italic uppercase tracking-tighter text-gray-900">My Reviews</h2>
        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Share your learning experience with others</p>
      </div>

      {enrollments.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-[3rem] border border-gray-100 shadow-sm">
          <BookOpen size={48} className="mx-auto text-gray-100 mb-4" />
          <p className="text-gray-400 font-bold">No courses enrolled yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {enrollments.filter(e => e.course).map((enr, idx) => {
            const myReview = enr.course.reviews?.find(r => r.student === user?.id || r.student?._id === user?.id);
            
            return (
              <motion.div
                key={enr._id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
                className="bg-white rounded-3xl border border-gray-100 shadow-sm p-6 hover:shadow-xl transition-all group"
              >
                <div className="flex items-start gap-4 mb-6">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden bg-gray-50 shrink-0 border border-gray-100">
                    <img
                      src={enr.course.thumbnail ? `http://localhost:5000/uploads/${enr.course.thumbnail}` : `https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=200&q=80`}
                      className="w-full h-full object-cover"
                      alt={enr.course.title}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-gray-900 group-hover:text-purple-600 transition-colors uppercase italic tracking-tighter truncate">
                      {enr.course.title}
                    </h4>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-black text-white px-2 py-0.5 bg-purple-600 rounded-full uppercase tracking-widest">
                        {enr.course.category}
                      </span>
                    </div>
                  </div>
                </div>

                {myReview ? (
                  <div className="bg-purple-50 rounded-2xl p-4 border border-purple-100 relative">
                    <div className="flex justify-between items-start mb-2">
                       <StarDisplay rating={myReview.rating} />
                       <span className="text-[10px] font-bold text-gray-400">
                         {new Date(myReview.createdAt).toLocaleDateString()}
                       </span>
                    </div>
                    <p className="text-sm text-gray-700 leading-relaxed italic">"{myReview.comment}"</p>
                    <div className="absolute -top-3 -left-2 bg-white text-purple-600 p-1.5 rounded-lg shadow-sm border border-purple-100 italic font-black text-[9px] uppercase tracking-widest">Your Feedback</div>
                  </div>
                ) : (
                  <div className="text-center py-6 border-2 border-dashed border-gray-100 rounded-2xl">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">No review submitted yet</p>
                    <button
                      onClick={() => {
                        setReviewModal({ 
                          courseId: enr.course._id, 
                          courseTitle: enr.course.title,
                          category: enr.course.category,
                          teacher: enr.course.teacher?.name || 'Instructor'
                        });
                        setReviewForm({ rating: 5, comment: '' });
                      }}
                      className="inline-flex items-center gap-2 bg-white hover:bg-purple-600 text-purple-600 hover:text-white px-6 py-2.5 rounded-xl font-black uppercase italic text-[10px] tracking-widest border border-purple-200 hover:border-purple-600 transition-all shadow-sm"
                    >
                      <Star size={14} /> Write a Review
                    </button>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Review Modal */}
      {reviewModal && (
        <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center animate-in fade-in duration-300">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-[2.5rem] p-10 w-full max-w-md shadow-2xl relative overflow-hidden"
          >
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-purple-500 to-indigo-600"></div>
            
            <h3 className="text-2xl font-black text-gray-900 mb-1 italic uppercase tracking-tighter">Your Feedback</h3>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-8">{reviewModal.courseTitle} ({reviewModal.category}) - By {reviewModal.teacher}</p>
            
            <div className="flex justify-center mb-8">
              <StarDisplay rating={reviewForm.rating} onRate={(rating) => setReviewForm(f => ({...f, rating}))} />
            </div>

            <div className="space-y-2 mb-8">
               <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest ml-1">Your Comment</label>
               <textarea 
                 rows={4} 
                 value={reviewForm.comment} 
                 onChange={e => setReviewForm(f => ({...f, comment: e.target.value}))}
                 className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                 placeholder="Share your experience with the teacher..." 
               />
            </div>

            <div className="flex gap-4">
              <button 
                onClick={handleSubmitReview}
                className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-4 rounded-2xl font-black uppercase italic text-xs tracking-widest transition-all shadow-lg shadow-purple-200"
              >
                Submit Review
              </button>
              <button 
                onClick={() => setReviewModal(null)} 
                className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-600 py-4 rounded-2xl font-black uppercase italic text-xs tracking-widest transition-all"
              >
                Cancel
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default StudentReviews;
