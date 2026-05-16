import React, { useState, useEffect, useContext, useRef } from 'react';
import { useParams, useNavigate, Link, useLocation } from 'react-router-dom';
import { GoogleLogin } from '@react-oauth/google';
import axios from 'axios';
import {
  ArrowLeft, Lock, Play, CheckCircle2,
  Clock, BookOpen, Star, Info, ShoppingCart, User, Users,
  ChevronDown, ChevronUp, Globe, Award, Shield, MapPin, Calendar, Layout,
  Fingerprint, ShieldAlert
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import AuthContext from '../context/AuthContext';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix for default marker icons in Leaflet
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const CourseDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);

  const [course, setCourse] = useState(null);
  const [lectures, setLectures] = useState([]);
  const [activeLecture, setActiveLecture] = useState(null);
  const [watchedLectures, setWatchedLectures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [expandedLectures, setExpandedLectures] = useState({});
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);
  const [isTermsAccepted, setIsTermsAccepted] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [enrolling, setEnrolling] = useState(false);
  const videoRef = useRef(null);
  const location = useLocation();

  const { login, oauthLogin } = useContext(AuthContext);
  const isFullWidthCategory = course?.category === 'OFFLINE' || course?.category === 'LIVE VIRTUAL';


  useEffect(() => {
    window.scrollTo(0, 0);
    fetchData();
    checkPaymentSuccess();
  }, [id, location.search]);

  const checkPaymentSuccess = async () => {
    const params = new URLSearchParams(location.search);

    // Handle cancelled payment
    if (params.get('payment') === 'cancelled') {
      alert('Payment was cancelled. You have not been enrolled in this course.');
      navigate(location.pathname, { replace: true });
      return;
    }

    // Handle successful payment — verify with backend before enrolling
    if (params.get('payment') === 'success') {
      const sessionId = params.get('session_id');
      if (!sessionId) {
        alert('Invalid payment session. Enrollment not processed.');
        navigate(location.pathname, { replace: true });
        return;
      }

      setEnrolling(true);
      try {
        // Backend verifies Stripe session status is 'paid' before creating enrollment
        await axios.post('/payment/verify-course-payment', { sessionId, courseId: id });
        setIsEnrolled(true);
        fetchData();
        navigate('/student/dashboard', { replace: true });
      } catch (err) {
        console.error('Enrollment verification error:', err);
        const errorMsg = err.response?.data?.error || err.response?.data?.message || 'Enrollment failed. Please contact support.';
        alert(errorMsg);
        // Remove params so user isn't stuck in a loop
        navigate(location.pathname, { replace: true });
      } finally {
        setEnrolling(false);
      }
    }
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [courseRes, lectureRes] = await Promise.all([
        axios.get(`/course/${id}`),
        axios.get(`/lecture/course/${id}`)
      ]);

      setCourse(courseRes.data);
      setLectures(lectureRes.data);

      if (lectureRes.data.length > 0) {
        setActiveLecture(lectureRes.data[0]);
      }

      // Check enrollment (backend also enforces this via getLecturesByCourse)
      const enrolled = lectureRes.data.some(l => !l.isLocked && !l.isFreePreview);
      setIsEnrolled(enrolled);

    } catch (err) {
      console.error('Error fetching course data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current && activeLecture) {
      const progress = (videoRef.current.currentTime / videoRef.current.duration) * 100;
      if (progress >= 80 && !watchedLectures.includes(activeLecture._id)) {
        setWatchedLectures([...watchedLectures, activeLecture._id]);
      }
    }
  };

  const handleEnroll = () => {
    if (!user) {
      setIsLoginModalOpen(true);
      return;
    }
    setIsTermsModalOpen(true);
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setLoginLoading(true);
    try {
      await login(loginEmail, loginPassword);
      setIsLoginModalOpen(false);
      setIsTermsModalOpen(true); // Automatically proceed to terms
    } catch (err) {
      setLoginError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleGoogleSuccess = async (response) => {
    setLoginLoading(true);
    try {
      const { credential } = response;
      const res = await axios.post('http://localhost:5000/google-auth', {
        credential,
        role: 'student'
      });
      
      if (res.data.user) {
        oauthLogin(res.data.user);
        setIsLoginModalOpen(false);
        setIsTermsModalOpen(true); // Proceed to terms after Google login
      }
    } catch (error) {
      console.error('Google login error:', error);
      setLoginError('Google authentication failed.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleProceedToPayment = async () => {
    if (isTermsAccepted) {
      setIsTermsModalOpen(false);
      try {
        setLoading(true);
        const res = await axios.post('/payment/create-course-checkout-session', { courseId: course._id });
        if (res.data.url) {
          window.location.href = res.data.url;
        }
      } catch (err) {
        console.error('Payment session error:', err);
        const errorMsg = err.response?.data?.error || err.response?.data?.message || "Payment session failed";
        alert(errorMsg);
        setLoading(false);
      }
    }
  };

  const getYouTubeId = (url) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  const getMediaUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    return `http://localhost:5000/uploads/videos/${url}`;
  };

  const toggleLectureExpand = (id) => {
    setExpandedLectures(prev => ({ ...prev, [id]: !prev[id] }));
  };

  if (loading) return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
    </div>
  );

  if (!course) return (
    <div className="min-h-screen bg-[#050505] flex flex-col items-center justify-center text-white">
      <Info size={48} className="text-gray-600 mb-4" />
      <h3 className="text-2xl font-bold uppercase tracking-tighter">Course Not Found</h3>
      <button onClick={() => navigate(-1)} className="mt-4 text-purple-500 font-black uppercase hover:underline">Go Back</button>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#050505] text-white pt-24 pb-20">
      <div className="max-w-[1400px] mx-auto px-4 lg:px-8">

        {/* TOP ROW: VIDEO & SIDE CARD */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-12">

          {/* Main Content: Video Player */}
          <div className="lg:col-span-8 space-y-6">
            <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-gray-500 hover:text-white mb-2 text-[10px] font-black uppercase tracking-widest transition-all">
              <ArrowLeft size={14} /> Back to Courses
            </button>

            <h1 className="text-3xl lg:text-5xl font-black uppercase italic tracking-tighter text-white leading-tight">
              {course.title}
            </h1>

            {/* Main Content Area handles both Active Lecture OR Course Preview Video */}
            {(activeLecture?.videoUrl || course?.videoUrl) ? (
              <div className="relative aspect-video rounded-[2.5rem] overflow-hidden bg-black border border-white/10 shadow-[0_0_50px_rgba(168,85,247,0.15)] group">
                {/* Priority 1: Specifically selected active lecture with video url */}
                {activeLecture?.videoUrl ? (
                  <>
                    {getYouTubeId(activeLecture.videoUrl) ? (
                      <iframe
                        className="w-full h-full"
                        src={`https://www.youtube.com/embed/${getYouTubeId(activeLecture.videoUrl)}?autoplay=0&rel=0`}
                        title="YouTube video player"
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      ></iframe>
                    ) : (
                      <video
                        ref={videoRef}
                        key={activeLecture?._id}
                        onTimeUpdate={handleTimeUpdate}
                        controls
                        className="w-full h-full object-contain"
                        poster={`http://localhost:5000/uploads/${course.thumbnail}`}
                      >
                        <source src={getMediaUrl(activeLecture.videoUrl)} type="video/mp4" />
                      </video>
                    )}
                  </>
                ) : (
                  /* Priority 2: General Course Preview Video (Unlocked for everyone) */
                  <>
                    {getYouTubeId(course.videoUrl) ? (
                      <iframe
                        className="w-full h-full"
                        src={`https://www.youtube.com/embed/${getYouTubeId(course.videoUrl)}?autoplay=1&rel=0`}
                        title="Course Preview"
                        frameBorder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      ></iframe>
                    ) : (
                      <video
                        ref={videoRef}
                        key="course-preview"
                        controls
                        autoPlay
                        className="w-full h-full object-contain"
                        poster={`http://localhost:5000/uploads/${course.thumbnail}`}
                      >
                        <source src={getMediaUrl(course.videoUrl)} type="video/mp4" />
                      </video>
                    )}
                  </>
                )}
              </div>
            ) : (
              /* Fallback: Only shown if neither Lecture nor Course has a video link */
              <div className="relative aspect-video rounded-[2.5rem] overflow-hidden bg-[#0a0a0a] border border-white/10 flex flex-col items-center justify-center text-center p-8">
                <div className="w-24 h-24 bg-purple-500/10 rounded-full flex items-center justify-center mb-6 border border-purple-500/20 shadow-[0_0_30px_rgba(168,85,247,0.2)]">
                  <Lock size={40} className="text-purple-500" />
                </div>
                <h3 className="text-3xl font-black uppercase italic tracking-tighter mb-4 text-white">Lecture Unavailable</h3>
                <p className="text-gray-400 text-sm max-w-md mx-auto mb-8 font-medium">
                  Select a preview lecture from the curriculum below or enroll to unlock all premium content.
                </p>
                <button
                  onClick={handleEnroll}
                  className="bg-white text-black px-12 py-4 rounded-full font-black uppercase italic text-sm hover:bg-purple-600 hover:text-white transition-all transform hover:scale-105 active:scale-95 shadow-2xl shadow-purple-500/20"
                >
                  Enroll Now — ${course?.price}
                </button>
              </div>
            )}
          </div>

          {/* SIDE PANEL: TEACHER & ENROLLMENT */}
          <div className="lg:col-span-4">
            <div className="sticky top-28 space-y-6">
              {/* Enrollment Card */}
              <div className="bg-[#0a0a0a] border border-white/5 rounded-[2.5rem] p-8 lg:p-10 shadow-3xl relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-purple-600/10 blur-3xl -mr-16 -mt-16 group-hover:bg-purple-600/20 transition-all duration-700"></div>

                <div className="relative z-10 space-y-8">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] bg-purple-500/10 text-purple-500 px-4 py-1.5 rounded-full border border-purple-500/20"> Premium Course </span>
                    <div className="flex items-center gap-1 text-yellow-500">
                      <Star size={14} fill="currentColor" />
                      <span className="text-xs font-bold">4.9 (124)</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest">Enrollment Fee</p>
                    <div className="flex items-baseline gap-3">
                      <span className="text-4xl lg:text-5xl font-black italic tracking-tighter">${course.price}</span>
                      <span className="text-gray-600 line-through text-lg font-bold italic tracking-tighter">${(course.price * 1.5).toFixed(0)}</span>
                    </div>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-white/5">
                    <button
                      onClick={isEnrolled ? () => {
                        const curriculum = document.getElementById('curriculum');
                        curriculum?.scrollIntoView({ behavior: 'smooth' });
                      } : handleEnroll}
                      className="w-full bg-purple-600 hover:bg-purple-500 text-white py-4 rounded-2xl font-black uppercase italic text-sm tracking-widest transition-all transform hover:translate-y-[-4px] active:translate-y-0 shadow-[0_10px_30px_rgba(168,85,247,0.3)] flex items-center justify-center gap-3"
                    >
                      {isEnrolled ? (
                        <><CheckCircle2 size={18} /> Already Enrolled</>
                      ) : (
                        <><ShoppingCart size={18} /> Enroll Now</>
                      )}
                    </button>
                    {/* 30-Day Money-Back Guarantee Removed */}
                  </div>

                  {/* Teacher Info in Card */}
                  <div className="pt-8 border-t border-white/5 space-y-6">
                    <h4 className="text-[11px] font-black uppercase tracking-widest text-purple-400 flex items-center gap-2">
                      <User size={14} /> Meet Your Instructor
                    </h4>

                    <div className="flex items-center gap-5">
                      <div className="relative">
                        <div className="w-16 h-16 rounded-2xl overflow-hidden border-2 border-purple-600/30">
                          {course.teacher?.profilePicture ? (
                            <img src={`http://localhost:5000/uploads/${course.teacher.profilePicture}`} alt={course.teacher?.name} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full bg-purple-600/20 flex items-center justify-center">
                              <User size={30} className="text-purple-500" />
                            </div>
                          )}
                        </div>
                        <div className="absolute -bottom-1 -right-1 bg-blue-500 p-1 rounded-lg border-2 border-black">
                          <Award size={10} className="text-white" />
                        </div>
                      </div>
                      <div>
                        <h5 className="text-lg font-black uppercase italic tracking-tighter leading-none">{course.teacher?.name || "Expert Educator"}</h5>
                        <p className="text-[9px] text-gray-500 font-bold uppercase tracking-widest mt-1">Verified Netrider Expert</p>
                      </div>
                    </div>

                    <p className="text-gray-400 text-xs leading-relaxed italic font-medium">
                      "{course.teacher?.bio || "Expert instructor with over 10 years of experience in modern technology and industry requirements."}"
                    </p>

                    <div className="flex items-center gap-4 text-[9px] font-black uppercase tracking-widest text-blue-400">
                      <span className="flex items-center gap-1"><Shield size={12} /> 10+ Courses</span>
                      <span className="flex items-center gap-1"><Users size={12} /> 5K+ Students</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* BOTTOM SECTION: DESCRIPTION & CURRICULUM */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">

          <div className="lg:col-span-12">

            {/* Top Grid: About & Location (Dynamic Layout based on Category) */}
            <div className={`grid grid-cols-1 ${isFullWidthCategory ? '' : 'xl:grid-cols-2'} gap-8 items-stretch mb-12`}>

              {/* About this Course */}
              <div className="space-y-6 flex flex-col">
                <div className="flex items-center gap-4">
                  <h2 className="text-2xl lg:text-3xl font-black uppercase italic tracking-tighter">About This Course</h2>
                  <div className="h-[2px] flex-1 bg-gradient-to-r from-purple-600/50 to-transparent" />
                </div>
                <div className="bg-white/[0.03] border border-white/10 rounded-[2.5rem] p-8 lg:p-10 flex-1 backdrop-blur-sm shadow-xl flex flex-col">
                  <div className="flex-1">
                    <p className="text-gray-300 text-base leading-relaxed font-medium mb-8 italic">
                      {course.description || "Learn the most in-demand skills with our comprehensive, project-based course architecture."}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-8 border-b border-white/5">
                      <div className="flex items-center gap-3 group">
                        <div className="p-2.5 rounded-xl bg-blue-600/10 border border-blue-600/20 group-hover:bg-blue-600/20 transition-all duration-300">
                          <Globe size={18} className="text-blue-500" />
                        </div>
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Language</p>
                          <p className="text-xs font-bold text-white uppercase italic">English / Hindi / Urdu</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 group">
                        <div className="p-2.5 rounded-xl bg-purple-600/10 border border-purple-600/20 group-hover:bg-purple-600/20 transition-all duration-300">
                          <Clock size={18} className="text-purple-500" />
                        </div>
                        <div>
                          <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Access</p>
                          <p className="text-xs font-bold text-white uppercase italic">Life-Time Access</p>
                        </div>
                      </div>
                    </div>

                    {/* What you will learn (Points) */}
                    {course.learningPoints && course.learningPoints.length > 0 && (
                      <div className="mt-8">
                        <h3 className="text-[10px] font-black uppercase tracking-[0.25em] text-blue-400 mb-5 flex items-center gap-2">
                          <CheckCircle2 size={16} /> Learning Outcomes
                        </h3>
                        <div className={`grid grid-cols-1 ${isFullWidthCategory ? 'md:grid-cols-3' : 'md:grid-cols-2'} gap-x-8 gap-y-3`}>

                          {course.learningPoints.map((point, idx) => (
                            <div key={idx} className="flex items-center gap-3 p-3 rounded-xl bg-white/5 border border-white/5 hover:border-white/10 transition-all duration-300">
                              <div className="w-1 h-1 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]" />
                              <p className="text-gray-300 text-xs font-semibold leading-tight">{point}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Course Location Map (Only for non-OFFLINE/LIVE courses) */}
              {course.location && !isFullWidthCategory && (
                <div className="space-y-6 flex flex-col">
                  <div className="flex items-center gap-4">
                    <h2 className="text-2xl lg:text-3xl font-black uppercase italic tracking-tighter whitespace-nowrap">Location</h2>
                    <div className="h-[2px] flex-1 bg-gradient-to-r from-blue-600/50 to-transparent" />
                  </div>
                  <div className="bg-white/[0.03] border border-white/10 rounded-[2.5rem] p-4 flex-1 flex flex-col backdrop-blur-sm shadow-xl overflow-hidden">
                    <div className="flex-1 min-h-[350px] w-full rounded-[1.8rem] overflow-hidden border border-white/10 z-0 text-gray-900 group shadow-inner relative">
                      <MapContainer
                        center={[course.location.lat || 24.8607, course.location.lng || 67.0011]}
                        zoom={13}
                        scrollWheelZoom={false}
                        style={{ height: '100%', width: '100%' }}
                        className="grayscale hover:grayscale-0 transition-all duration-700 hover:scale-105"
                      >
                        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                        <Marker position={[course.location.lat || 24.8607, course.location.lng || 67.0011]}>
                          <Popup>
                            <div className="p-2 font-bold">
                              <p className="text-purple-600 font-black uppercase tracking-tighter leading-none mb-1 text-sm">{course.title}</p>
                              <p className="text-[9px] text-gray-500 uppercase tracking-widest">{course.location.address || "Contact for Details"}</p>
                            </div>
                          </Popup>
                        </Marker>
                      </MapContainer>
                    </div>
                    {course.location.address && (
                      <div className="mt-4 p-4 rounded-2xl bg-white/5 border border-white/5 flex items-center gap-3">
                        <MapPin size={16} className="text-blue-500 flex-shrink-0" />
                        <p className="text-[10px] text-gray-400 font-semibold tracking-wide italic uppercase truncate">{course.location.address}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className={`${isFullWidthCategory ? 'lg:col-span-12' : 'lg:col-span-8'} space-y-12`}>


            {/* Course Content / Curriculum */}
            <div className="space-y-8">
              <div className="flex items-center justify-start gap-8">
                <div className="flex items-center gap-4">
                  <h2 id="curriculum" className="text-2xl lg:text-3xl font-black uppercase italic tracking-tighter">Course Curriculum</h2>
                  <div className="h-[2px] w-24 bg-gradient-to-r from-blue-600/50 to-transparent" />
                </div>
                <div className="text-left">
                  <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">
                    {lectures.length > 0 ? `${lectures.length} Total Lessons` : course?.schedule?.length > 0 ? `${course.schedule.length} Sessions/Week` : 'Curriculum'}
                  </p>
                  <p className="text-[10px] font-black uppercase tracking-widest text-purple-500">
                    {lectures.length > 0 ? 'Multi-Module Structure' : 'Structured Study Plan'}
                  </p>
                </div>
              </div>               <div className="space-y-4">
                {lectures.length > 0 ? (
                  lectures.map((lecture, index) => {
                    const isLocked = lecture.isLocked;
                    const isActive = activeLecture?._id === lecture._id;
                    const isExpanded = expandedLectures[lecture._id];

                    return (
                      <div
                        key={lecture._id}
                        className={`group border rounded-[1.5rem] transition-all duration-500 overflow-hidden
                          ${isActive ? 'bg-purple-600/10 border-purple-500/30' : 'bg-white/[0.02] border-white/5 hover:border-white/10'}`}
                      >
                        {/* Lecture Header */}
                        <div
                          onClick={() => toggleLectureExpand(lecture._id)}
                          className="p-6 cursor-pointer flex items-center justify-between gap-6"
                        >
                          <div className="flex items-center gap-6">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center font-black italic tracking-tighter text-xl border transition-all duration-500
                              ${isActive ? 'bg-purple-600 border-purple-500 text-white shadow-[0_0_20px_rgba(168,85,247,0.4)]' : 'bg-white/5 border-white/5 text-gray-500 group-hover:border-white/20'}`}>
                              {(index + 1).toString().padStart(2, '0')}
                            </div>
                            <div>
                              <div className="flex items-center gap-3 mb-1">
                                <h4 className={`text-lg font-black uppercase italic tracking-tight transition-colors ${isActive ? 'text-white' : 'text-gray-300 group-hover:text-white'}`}>
                                  {lecture.title}
                                </h4>
                                {index < 2 && (
                                  <span className="text-[8px] font-black uppercase tracking-widest bg-blue-500/10 text-blue-500 px-2 py-0.5 rounded border border-blue-500/20"> Free Preview </span>
                                )}
                              </div>
                              <div className="flex items-center gap-4 text-[9px] font-black uppercase tracking-widest text-gray-500">
                                <span className="flex items-center gap-1"><Clock size={10} /> 12:45 min</span>
                                <span className="flex items-center gap-1"><Shield size={10} /> Verified Content</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-4">
                            {isLocked ? (
                              <div className="bg-white/5 p-2.5 rounded-xl border border-white/10">
                                <Lock size={16} className="text-gray-600" />
                              </div>
                            ) : (
                              <button
                                onClick={(e) => { e.stopPropagation(); setActiveLecture(lecture); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                className={`p-2.5 rounded-xl border transition-all
                                  ${isActive ? 'bg-white text-black border-white' : 'bg-purple-600/10 border-purple-500/20 text-purple-500 hover:bg-purple-600 hover:text-white hover:shadow-lg hover:shadow-purple-500/20'}`}
                              >
                                <Play size={16} fill={isActive ? "currentColor" : "none"} />
                              </button>
                            )}
                            <div className="text-gray-600">
                              {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                            </div>
                          </div>
                        </div>

                        {/* Expandable Content */}
                        <AnimatePresence>
                          {isExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="border-t border-white/5 bg-black/40"
                            >
                              <div className="p-8 space-y-4">
                                <p className="text-gray-400 text-sm leading-relaxed max-w-2xl">
                                  {lecture.description || "No specific description provided for this lecture. Follow the video content for detailed instructions and walkthroughs."}
                                </p>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    );
                  })
                ) : course?.schedule && course.schedule.length > 0 ? (
                  /* PHYSICAL SCHEDULE / WEEKLY PLAN (For Home Tuition / Live) */
                  <div className="bg-white/[0.02] border border-white/5 rounded-[2.5rem] overflow-hidden backdrop-blur-sm shadow-2xl">
                    <div className="grid grid-cols-3 bg-white/5 p-6 border-b border-white/5">
                      <div className="text-[10px] font-black uppercase tracking-widest text-purple-400 flex items-center gap-2 italic">
                        <Calendar size={14} /> Day
                      </div>
                      <div className="text-[10px] font-black uppercase tracking-widest text-blue-400 flex items-center gap-2 italic text-center justify-center">
                        <Clock size={14} /> Time Slot
                      </div>
                      <div className="text-[10px] font-black uppercase tracking-widest text-gray-500 flex items-center gap-2 italic text-right justify-end">
                        <BookOpen size={14} /> Planned Topic
                      </div>
                    </div>
                    <div className="divide-y divide-white/5">
                      {course.schedule.map((item, idx) => (
                        <motion.div
                          key={idx}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.1 }}
                          className="grid grid-cols-3 p-8 group hover:bg-white/[0.02] transition-colors"
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-2 h-2 rounded-full bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.5)]" />
                            <span className="text-sm font-black uppercase italic tracking-tighter text-white group-hover:text-purple-400 transition-colors">{item.day}</span>
                          </div>
                          <div className="flex items-center justify-center">
                            <span className="text-xs font-bold text-gray-400 bg-white/5 px-4 py-1.5 rounded-full border border-white/5 group-hover:border-blue-500/20 group-hover:text-blue-400 transition-all">{item.time}</span>
                          </div>
                          <div className="flex items-center justify-end">
                            <span className="text-sm font-semibold text-gray-300 italic group-hover:text-white transition-colors">{item.topic || "Weekly Session"}</span>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                    <div className="p-6 bg-purple-600/5 border-t border-white/5 text-center">
                      <p className="text-[9px] text-gray-500 font-bold uppercase tracking-widest italic">
                        * The teacher may adjust the schedule based on student mutual agreement.
                      </p>
                    </div>
                  </div>
                ) : (
                  /* FALLBACK: Empty Curriculum */
                  <div className="bg-[#0a0a0a] border border-white/5 border-dashed rounded-[2.5rem] p-16 flex flex-col items-center justify-center text-center group">
                    <div className="w-20 h-20 bg-purple-500/5 rounded-full flex items-center justify-center mb-6 border border-white/5 group-hover:border-purple-500/20 transition-all duration-700">
                      <Layout size={32} className="text-gray-600 group-hover:text-purple-500 transition-colors" />
                    </div>
                    <h3 className="text-xl font-black uppercase italic tracking-tighter text-gray-300 mb-2">Curriculum Pending</h3>
                    <p className="text-xs text-gray-500 font-medium max-w-xs leading-relaxed">
                      The instructor is currently preparing the detailed study plan and session materials for this course.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Enrollment Terms & Conditions Modal */}
        <AnimatePresence>
          {isTermsModalOpen && (
            <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsTermsModalOpen(false)}
                className="absolute inset-0 bg-black/80 backdrop-blur-md"
              />
              <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="relative w-full max-w-xl bg-[#0a0a0a] border border-white/10 rounded-[3rem] p-8 lg:p-12 shadow-[0_0_100px_rgba(168,85,247,0.2)] overflow-hidden"
              >
                {/* Decorative background glow */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600/10 blur-[100px] -mr-32 -mt-32" />

                <div className="relative z-10 space-y-8">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-purple-600/20 rounded-2xl flex items-center justify-center border border-purple-500/30">
                      <Shield size={24} className="text-purple-500" />
                    </div>
                    <div>
                      <h3 className="text-2xl lg:text-3xl font-black uppercase italic tracking-tighter">Enrollment Agreement</h3>
                      <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-1">Home Tuition Services Terms</p>
                    </div>
                  </div>

                  <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-6 h-[250px] overflow-y-auto custom-scrollbar space-y-4 text-gray-400 text-sm leading-relaxed font-medium">
                    <p className="font-bold text-white mb-2">Please read the following agreement carefully:</p>
                    <p>1. By enrolling in this {course.category || "Home Tuition"} course, you agree to the schedule and location specified by the teacher.</p>
                    <p>2. The tuition fee paid via this platform is for the specified duration and curriculum highlights mentioned in the course details.</p>
                    <p>3. Cancellations or rescheduling must be communicated directly with the teacher at least 24 hours in advance.</p>
                    <p>4. Netrider LMS acts as an intermediary plateforme. Quality of service and physical attendance are managed between the student and the teacher.</p>
                    <p>5. You acknowledge that you have reviewed the teacher's location and verified it's suitable for your requirements.</p>
                    <p className="pt-4 border-t border-white/5 italic text-blue-400">By checking the box below, you acknowledge that you have read and understood these terms.</p>
                  </div>

                  <div className="flex flex-col gap-6">
                    <label className="flex items-center gap-4 cursor-pointer group">
                      <div className="relative">
                        <input
                          type="checkbox"
                          checked={isTermsAccepted}
                          onChange={(e) => setIsTermsAccepted(e.target.checked)}
                          className="peer sr-only"
                        />
                        <div className="w-6 h-6 border-2 border-white/10 rounded-lg bg-white/5 group-hover:border-purple-500/50 transition-all peer-checked:bg-purple-600 peer-checked:border-purple-500" />
                        <CheckCircle2 size={12} className="absolute inset-0 m-auto text-white opacity-0 peer-checked:opacity-100 transition-opacity" />
                      </div>
                      <span className="text-sm font-bold italic text-gray-400 group-hover:text-white transition-colors">I agree to the Teacher's Home Tuition Agreement</span>
                    </label>

                    <div className="flex gap-4">
                      <button
                        onClick={() => setIsTermsModalOpen(false)}
                        className="flex-1 px-8 py-4 rounded-2xl border border-white/10 font-black uppercase italic text-xs tracking-widest hover:bg-white/5 transition-all"
                      >
                        Cancel
                      </button>
                      <button
                        disabled={!isTermsAccepted}
                        onClick={handleProceedToPayment}
                        className={`flex-[2] py-4 rounded-2xl font-black uppercase italic text-xs tracking-widest transition-all transform active:scale-95 flex items-center justify-center gap-2
                          ${isTermsAccepted ? 'bg-purple-600 text-white hover:bg-purple-500 shadow-[0_10px_30px_rgba(168,85,247,0.3)]' : 'bg-white/5 text-gray-600 cursor-not-allowed border border-white/5'}`}
                      >
                        Proceed to Payment <ShoppingCart size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Guest Login Modal */}
        <AnimatePresence>
          {isLoginModalOpen && (
            <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsLoginModalOpen(false)}
                className="absolute inset-0 bg-black/90 backdrop-blur-xl"
              />
              <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="relative w-full max-w-lg bg-[#0a0a0a] border border-white/10 rounded-[3rem] p-8 lg:p-12 shadow-[0_0_100px_rgba(168,85,247,0.3)] overflow-hidden"
              >
                {/* Visual Elements */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 blur-[100px] -mr-32 -mt-32" />
                <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-600/10 blur-[100px] -ml-32 -mb-32" />

                <div className="relative z-10 space-y-8">
                  <div className="text-center space-y-2">
                    <div className="w-16 h-16 bg-purple-600/20 rounded-2xl flex items-center justify-center border border-purple-500/30 mx-auto mb-6 shadow-lg shadow-purple-500/20">
                      <Fingerprint size={32} className="text-purple-500" />
                    </div>
                    <h3 className="text-3xl font-black uppercase italic tracking-tighter">Student Login</h3>
                    <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">Sign in to start your enrollment</p>
                  </div>

                  {loginError && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="p-4 bg-red-500/10 border border-red-500/30 rounded-2xl text-red-400 text-[10px] font-black uppercase tracking-widest flex items-center gap-3"
                    >
                      <ShieldAlert size={16} /> {loginError}
                    </motion.div>
                  )}

                  <form onSubmit={handleLoginSubmit} className="space-y-5">
                    <div className="space-y-2 group">
                      <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-4 group-focus-within:text-purple-500 transition-colors">Email Address</p>
                      <div className="relative">
                        <User className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-600" size={18} />
                        <input
                          type="email"
                          required
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          className="w-full bg-white/[0.03] border border-white/10 rounded-2xl py-4 pl-12 pr-6 text-white text-sm outline-none focus:border-purple-500/50 transition-all placeholder:text-gray-700 font-medium"
                          placeholder="your@email.com"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 group">
                      <p className="text-[10px] font-black uppercase tracking-widest text-gray-500 ml-4 group-focus-within:text-purple-500 transition-colors">Security Code</p>
                      <div className="relative">
                        <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-gray-600" size={18} />
                        <input
                          type="password"
                          required
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          className="w-full bg-white/[0.03] border border-white/10 rounded-2xl py-4 pl-12 pr-6 text-white text-sm outline-none focus:border-purple-500/50 transition-all placeholder:text-gray-700 font-medium"
                          placeholder="••••••••"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={loginLoading}
                      className="w-full bg-purple-600 hover:bg-purple-500 text-white py-4 rounded-2xl font-black uppercase italic text-xs tracking-widest transition-all transform hover:translate-y-[-4px] active:translate-y-0 shadow-[0_10px_30px_rgba(168,85,247,0.3)] flex items-center justify-center gap-3 disabled:bg-gray-800 disabled:text-gray-600 disabled:cursor-not-allowed"
                    >
                      {loginLoading ? 'Authenticating...' : 'Sign in & Resume'}
                    </button>
                  </form>

                  <div className="relative">
                    <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-white/5"></div></div>
                    <div className="relative flex justify-center text-[8px] uppercase font-black tracking-[0.5em] text-gray-700">
                      <span className="bg-[#0a0a0a] px-4 font-black">Secure Switch</span>
                    </div>
                  </div>

                  <div className="flex justify-center pb-2">
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={() => setLoginError('Google Login Failed')}
                      useOneTap
                      theme="filled_black"
                      shape="pill"
                      width="100%"
                      text="continue_with"
                    />
                  </div>

                  <div className="pt-6 border-t border-white/5 text-center">
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-[0.2em]">
                      New to Netrider? <Link to="/register" className="text-purple-400 hover:text-white transition-colors underline ml-1 cursor-pointer">Register Now</Link>
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default CourseDetail;