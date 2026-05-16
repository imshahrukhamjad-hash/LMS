import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { Clock, Users, Star, ArrowUpRight, Video, MapPin, Wifi, BookOpen, Tag, Search, X } from 'lucide-react';
import StudentReviews from './StudentReviews';

// Category metadata
const CATEGORY_META = {
  'LIVE VIRTUAL': {
    label: 'Live Virtual',
    icon: <Wifi size={18} />,
    color: 'from-blue-500 to-cyan-400',
    badge: 'bg-blue-500/20 text-blue-400 border-blue-500/30',
    description: 'Interactive live sessions with expert teachers via Zoom. Ask questions in real-time.',
  },
  'OFFLINE': {
    label: 'Offline',
    icon: <Video size={18} />,
    color: 'from-purple-500 to-pink-400',
    badge: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    description: 'Pre-recorded video lectures you can watch anytime, anywhere at your own pace.',
  },
  'ON-CAMPUS': {
    label: 'On-Campus',
    icon: <MapPin size={18} />,
    color: 'from-green-500 to-emerald-400',
    badge: 'bg-green-500/20 text-green-400 border-green-500/30',
    description: 'In-person classes at the instructor\'s campus location in your city.',
  },
  'HOME TUITION': {
    label: 'Home Tuition',
    icon: <BookOpen size={18} />,
    color: 'from-orange-500 to-amber-400',
    badge: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    description: 'One-on-one private tutoring sessions at the comfort of your own home.',
  },
};

// Convert Category Key to URL Slug
const slugify = (text) => {
  if (!text) return 'general';
  return text.toLowerCase().replace(/ /g, '-').replace(/[^\w-]/g, '');
};

// Reusable course card component
const CourseCard = ({ course }) => {
  const [activeVideo, setActiveVideo] = useState(0);
  const previews = course.previewVideos?.slice(0, 2) || [];
  const avgRating = course.reviews?.length
    ? (course.reviews.reduce((s, r) => s + r.rating, 0) / course.reviews.length).toFixed(1)
    : null;
  const enrollCount = course.enrollments || 0;

  return (
    <div className="bg-[#111] border border-white/10 rounded-[1.5rem] overflow-hidden hover:border-white/20 hover:shadow-2xl hover:shadow-black/50 transition-all duration-300 group flex flex-col">
      {/* Media Section */}
      <div className="relative h-52 bg-[#0a0a0a] overflow-hidden">
        {course.thumbnail ? (
          <div className="relative w-full h-full group/media">
            <img
              src={`http://localhost:5000/uploads/${course.thumbnail}`}
              alt={course.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            {/* Hover Overlay */}
            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/media:opacity-100 backdrop-blur-[2px] transition-all duration-300 flex items-center justify-center z-30">
              <Link
                to={`/category/${slugify(course.category)}/course/${course._id}`}
                className="bg-white text-black font-bold text-xs px-6 py-2 rounded-full transform translate-y-4 group-hover/media:translate-y-0 transition-all duration-300 hover:bg-blue-500 hover:text-white"
              >
                VIEW COURSE
              </Link>
            </div>
          </div>
        ) : (
          <div className="w-full h-full flex items-center justify-center text-white/20 text-6xl font-black">
            {course.title?.charAt(0) || '?'}
          </div>
        )}

        {/* Rating badge */}
        {avgRating && (
          <div className="absolute top-3 right-3 z-20 flex items-center gap-1 bg-black/70 backdrop-blur-md text-yellow-400 text-xs font-bold px-2.5 py-1 rounded-full border border-yellow-500/30">
            <Star size={11} fill="currentColor" />
            {avgRating}
          </div>
        )}
      </div>

      {/* Card Body */}
      <div className="p-5 flex flex-col flex-1">
        {/* Teacher name */}
        <p className="text-xs font-bold uppercase tracking-widest text-blue-400 mb-2">
          {course.teacher?.name || 'Unknown'}
        </p>

        {/* Title */}
        <h3 className="text-white font-bold text-[15px] leading-snug mb-3 line-clamp-2 flex-1">
          {course.title}
        </h3>

        {/* Meta row */}
        <div className="flex items-center gap-4 text-white/40 text-[11px] uppercase tracking-wide font-semibold mb-4">
          {course.schedule?.length > 0 && (
            <span className="flex items-center gap-1">
              <Clock size={11} /> {course.schedule.length} SESSIONS
            </span>
          )}
          {enrollCount > 0 && (
            <span className="flex items-center gap-1">
              <Users size={11} /> {enrollCount} STUDENTS
            </span>
          )}
        </div>

        {/* Price + Enroll */}
        <div className="flex items-center justify-between mt-auto pt-3 border-t border-white/10">
          <span className="text-white font-black text-lg">${course.price}</span>
          <Link
            to={`/category/${slugify(course.category)}/course/${course._id}`}
            className="flex items-center gap-1.5 text-white font-bold text-[12px] uppercase tracking-wider hover:text-blue-400 transition-colors group/enroll"
          >
            ENROLL NOW
            <ArrowUpRight size={15} className="group-hover/enroll:translate-x-0.5 group-hover/enroll:-translate-y-0.5 transition-transform" />
          </Link>
        </div>

        {/* HOME TUITION specific info */}
        {course.category === 'HOME TUITION' && (
          <div className="mt-3 pt-3 border-t border-white/10 space-y-2">
            {course.serviceArea && (
              <div className="flex items-start gap-1.5 text-[11px] text-orange-300 font-semibold">
                <MapPin size={13} className="mt-0.5 shrink-0" />
                <span>{course.serviceArea}</span>
              </div>
            )}
            {course.subjects && course.subjects.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {course.subjects.map((sub, i) => (
                  <span key={i} className="flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-300 border border-orange-500/20">
                    <Tag size={9} />{sub}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

// Main reusable page component
const CategoryCoursePage = ({ categoryKey }) => {
  const [courses, setCourses] = useState([]);
  const [filteredCourses, setFilteredCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  const meta = CATEGORY_META[categoryKey] || {};

  useEffect(() => {
    setLoading(true);
    // Encode the category for the URL (handles spaces, hyphens, etc.)
    const encodedCat = encodeURIComponent(categoryKey);
    axios
      .get(`/course/by-category/${encodedCat}`)
      .then((res) => {
        setCourses(res.data || []);
        setFilteredCourses(res.data || []);
      })
      .catch((err) => console.error('Error fetching courses:', err))
      .finally(() => setLoading(false));
  }, [categoryKey]);

  useEffect(() => {
    const filtered = courses.filter(course => 
      course.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      course.teacher?.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    setFilteredCourses(filtered);
  }, [searchTerm, courses]);

  return (
    <div className="min-h-screen bg-[#080808] text-white">
      {/* Hero Banner */}
      <div className={`pt-32 pb-16 px-8 bg-gradient-to-b from-[#0e0e0e] to-[#080808] relative overflow-hidden`}>
        {/* Glow orbs */}
        <div className={`absolute -top-20 -left-20 w-96 h-96 bg-gradient-to-br ${meta.color} opacity-10 blur-[120px] rounded-full pointer-events-none`} />
        <div className={`absolute top-10 right-1/4 w-72 h-72 bg-gradient-to-br ${meta.color} opacity-5 blur-[100px] rounded-full pointer-events-none`} />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className={`inline-flex items-center gap-2 text-sm font-bold px-4 py-1.5 rounded-full border mb-6 ${meta.badge}`}>
            {meta.icon}
            {meta.label}
          </div>
          <h1 className="text-5xl md:text-7xl font-black italic uppercase tracking-tight mb-4">
            {meta.label}
            <br />
            <span className={`text-transparent bg-clip-text bg-gradient-to-r ${meta.color}`}>Courses</span>
          </h1>
          <p className="text-white/50 text-lg max-w-xl mt-4">{meta.description}</p>
        </div>
      </div>

      {/* Course Grid */}
      <div className="max-w-7xl mx-auto px-8 pb-20">
        <div className="flex flex-col md:flex-row md:items-end gap-12 mb-12 border-b border-white/5 pb-8">
          <div className="shrink-0">
             <p className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em] mb-1">Explore Catalog</p>
             <h2 className="text-2xl font-black italic uppercase tracking-tight">
                {loading ? 'Fetching content...' : `${filteredCourses.length} Match found`}
             </h2>
          </div>

          <div className="relative group w-full md:w-96">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-white/30 group-focus-within:text-blue-400 transition-colors">
              <Search size={18} />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by course title or teacher..."
              className="w-full bg-[#111] border border-white/5 rounded-2xl py-4 pl-12 pr-12 focus:outline-none focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/10 transition-all text-sm font-medium placeholder:text-white/20"
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm('')}
                className="absolute inset-y-0 right-4 flex items-center text-white/30 hover:text-white transition-colors"
              >
                <X size={16} />
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-[#111] border border-white/5 rounded-[2rem] h-[450px] animate-pulse" />
            ))}
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="text-center py-32 bg-[#0a0a0a] rounded-[3rem] border border-dashed border-white/5">
            <div className={`w-24 h-24 mx-auto rounded-full flex items-center justify-center bg-gradient-to-br ${meta.color} opacity-20 mb-8`}>
              {meta.icon && React.cloneElement(meta.icon, { size: 40 })}
            </div>
            <h3 className="text-3xl font-black italic uppercase text-white/40 mb-3 tracking-tighter">No results found</h3>
            <p className="text-white/20 text-sm font-medium max-w-xs mx-auto">We couldn't find any courses matching "{searchTerm}". Try a different search.</p>
            {searchTerm && (
               <button 
                onClick={() => setSearchTerm('')}
                className="mt-8 text-blue-400 font-bold uppercase tracking-widest text-xs hover:text-blue-300 transition-colors"
               >
                 Clear Search
               </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
            {filteredCourses.map((course) => (
              <CourseCard key={course._id} course={course} />
            ))}
          </div>
        )}
      </div>

      <StudentReviews />
    </div>
  );
};

export default CategoryCoursePage;
