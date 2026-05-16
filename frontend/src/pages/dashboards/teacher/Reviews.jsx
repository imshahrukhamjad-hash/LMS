import React, { useState, useEffect, useMemo } from 'react';
import axios from 'axios';
import { Star, BookOpen, MessageSquare, ChevronDown, Search, Filter, SortDesc, SortAsc, User, Calendar, Trash2 } from 'lucide-react';
import { useSocket } from '../../../context/SocketContext';
import { motion, AnimatePresence } from 'framer-motion';

const StarDisplay = ({ rating, size = 16 }) => (
  <div className="flex items-center gap-0.5">
    {[1, 2, 3, 4, 5].map(s => (
      <Star
        key={s}
        size={size}
        className={s <= Math.round(rating) ? 'text-amber-400 fill-amber-400' : 'text-gray-200 fill-gray-100'}
      />
    ))}
  </div>
);

const Reviews = ({ user, activeCategory }) => {
  const [courses, setCourses] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState('');
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const { socket } = useSocket();

  useEffect(() => {
    if (!socket) return;

    socket.on('review_updated', () => {
      console.log('Real-time: Review update received, refreshing...');
      fetchReviews();
    });

    return () => {
      socket.off('review_updated');
    };
  }, [socket, selectedCourse, courses]);
  
  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [ratingFilter, setRatingFilter] = useState('all'); 
  const [sortBy, setSortBy] = useState('newest'); 

  useEffect(() => { fetchCourses(); }, [activeCategory]);
  useEffect(() => { if (selectedCourse) fetchReviews(); }, [selectedCourse]);

  const fetchCourses = async () => {
    try {
      const res = await axios.get('/course/my-courses');
      const normalize = (str) => (str || '').toString().toUpperCase().replace(/[-\s]/g, '').trim();
      
      const filtered = activeCategory 
        ? res.data.filter(c => normalize(c.category) === normalize(activeCategory))
        : res.data;
      setCourses(filtered);
      // Default to "All Domains" if courses exist
      if (filtered.length > 0) setSelectedCourse('all_domains');
      else {
        setSelectedCourse('');
        setReviews([]);
      }
    } catch (err) { console.error(err); }
  };

  const fetchReviews = async () => {
    if (selectedCourse === 'all_domains') {
        setLoading(true);
        try {
            // Fetch reviews for all courses in current domain context
            let all = [];
            for(const course of courses) {
                const res = await axios.get(`/course/${course._id}`);
                if(res.data.reviews) all = [...all, ...res.data.reviews];
            }
            setReviews(all);
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
        return;
    }

    setLoading(true);
    try {
      const res = await axios.get(`/course/${selectedCourse}`, { validateStatus: () => true });
      if (res.status === 200 && res.data.reviews) {
        setReviews(res.data.reviews);
      }
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  const stats = useMemo(() => {
    if (!reviews.length) return { avg: 0, total: 0, fiveStar: 0 };
    let sum = 0;
    let fiveStar = 0;
    reviews.forEach(r => {
      sum += r.rating;
      if (r.rating >= 4.5) fiveStar++;
    });
    return {
      avg: (sum / reviews.length).toFixed(1),
      total: reviews.length,
      fiveStar
    };
  }, [reviews]);

  const filteredReviews = useMemo(() => {
    let result = [...reviews];
    if (ratingFilter !== 'all') result = result.filter(r => Math.round(r.rating) === parseInt(ratingFilter));
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter(r => (r.comment?.toLowerCase().includes(q)) || (r.student?.name?.toLowerCase().includes(q)));
    }
    result.sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.createdAt) - new Date(a.createdAt);
      if (sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sortBy === 'highest') return b.rating - a.rating;
      if (sortBy === 'lowest') return a.rating - b.rating;
      return 0;
    });
    return result;
  }, [reviews, ratingFilter, searchQuery, sortBy]);

  return (
    <div className="space-y-8 pb-10">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black text-gray-900 tracking-tight">Course Reviews</h2>
          <p className="text-gray-500 text-sm mt-1 font-medium italic">Student feedback and ratings for your published courses.</p>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-5">
           <div className="w-12 h-12 bg-amber-50 rounded-2xl flex items-center justify-center text-amber-500"><Star size={24} /></div>
           <div>
              <p className="text-2xl font-black text-gray-900 leading-none">{stats.avg}</p>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">Average Rating</p>
           </div>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-5">
           <div className="w-12 h-12 bg-purple-50 rounded-2xl flex items-center justify-center text-purple-500"><MessageSquare size={24} /></div>
           <div>
              <p className="text-2xl font-black text-gray-900 leading-none">{stats.total}</p>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">Total Reviews</p>
           </div>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm flex items-center gap-5">
           <div className="w-12 h-12 bg-green-50 rounded-2xl flex items-center justify-center text-green-500"><User size={24} /></div>
           <div>
              <p className="text-2xl font-black text-gray-900 leading-none">{stats.fiveStar}</p>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1">5-Star Badges</p>
           </div>
        </div>
      </div>

      {/* Filters & Selector Bar */}
      <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-gray-50 bg-gray-50/10 flex flex-col md:flex-row md:items-center gap-6">
          <div className="flex-1 min-w-0">
             <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5 ml-1">Select Domain</label>
             <div className="relative group">
                <BookOpen size={18} className="absolute left-0 top-1/2 -translate-y-1/2 text-purple-500" />
                <select
                  value={selectedCourse}
                  onChange={e => setSelectedCourse(e.target.value)}
                  className="w-full pl-7 pr-4 py-1.5 bg-transparent border-none focus:ring-0 font-bold text-gray-800 text-lg appearance-none cursor-pointer"
                >
                  {courses.length === 0 && <option value="">No Domain Active</option>}
                  {courses.length > 0 && <option value="all_domains">All Domains Combined</option>}
                  {courses.map(c => <option key={c._id} value={c._id}>{c.title}</option>)}
                </select>
                <ChevronDown size={14} className="absolute right-0 top-1/2 -translate-y-1/2 text-gray-300" />
             </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative">
               <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300" />
               <input 
                 type="text" 
                 placeholder="Search feedback..." 
                 className="pl-9 pr-4 py-2 bg-white border border-gray-100 rounded-xl text-xs font-bold focus:outline-none focus:ring-2 focus:ring-purple-500/10 w-48"
                 value={searchQuery}
                 onChange={e => setSearchQuery(e.target.value)}
               />
            </div>
            <select 
               className="bg-gray-50 border-none rounded-xl px-4 py-2 text-xs font-black uppercase tracking-widest text-gray-500 focus:ring-0 cursor-pointer"
               value={ratingFilter}
               onChange={e => setRatingFilter(e.target.value)}
            >
               <option value="all">All Ratings</option>
               {[5,4,3,2,1].map(s => <option key={s} value={s}>{s} Stars</option>)}
            </select>
            <select 
               className="bg-gray-50 border-none rounded-xl px-4 py-2 text-xs font-black uppercase tracking-widest text-gray-500 focus:ring-0 cursor-pointer"
               value={sortBy}
               onChange={e => setSortBy(e.target.value)}
            >
               <option value="newest">Newest First</option>
               <option value="oldest">Oldest First</option>
               <option value="highest">Highest Score</option>
               <option value="lowest">Lowest Score</option>
            </select>
          </div>
        </div>

        {/* Content Area */}
        <div className="p-2">
           {loading ? (
             <div className="py-20 text-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div></div>
           ) : filteredReviews.length === 0 ? (
             <div className="py-20 text-center flex flex-col items-center">
                <MessageSquare size={40} className="text-gray-100 mb-4" />
                <p className="text-gray-400 font-bold">No matching records found</p>
             </div>
           ) : (
             <div className="divide-y divide-gray-50">
                <AnimatePresence mode='popLayout'>
                   {filteredReviews.map((review, i) => (
                      <motion.div 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        key={review._id || i} 
                        className="p-6 hover:bg-gray-50/50 transition-colors flex flex-col md:flex-row gap-6"
                      >
                         <div className="flex-1">
                            <div className="flex items-center justify-between mb-3">
                               <div className="flex items-center gap-3">
                                  <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-black text-sm border border-purple-100 shadow-sm shrink-0">
                                     {review.student?.name?.charAt(0) || '?'}
                                  </div>
                                  <div>
                                     <h4 className="font-bold text-gray-900 leading-none">{review.student?.name || 'Anonymous'}</h4>
                                     <div className="flex items-center gap-2 mt-1.5 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                                        <Calendar size={12} />
                                        {new Date(review.createdAt).toLocaleDateString()}
                                     </div>
                                  </div>
                               </div>
                               <StarDisplay rating={review.rating} size={14} />
                            </div>
                            <p className="text-gray-600 text-sm leading-relaxed font-medium pl-1">
                               {review.comment || <span className="text-gray-300 italic">No detailed feedback provided.</span>}
                            </p>
                         </div>
                      </motion.div>
                   ))}
                </AnimatePresence>
             </div>
           )}
        </div>
      </div>
    </div>
  );
};

export default Reviews;
