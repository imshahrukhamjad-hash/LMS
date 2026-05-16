import React, { useState, useEffect, useContext, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import AuthContext from '../../context/AuthContext';
import {
  LayoutDashboard, PlayCircle, Video, ClipboardCheck,
  Award, User, LogOut, Bell, Search, Save, Camera, Trash2,
  ChevronLeft, ChevronRight, ChevronDown, Download, Star, HelpCircle, FileText,
  Play, BookOpen, Clock, CheckCircle, MapPin, Map, MessageSquare, LayoutGrid, List, AlertCircle, Tag, Menu, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import Chat from '../../components/Chat';
import DashboardLogo from '../../components/DashboardLogo';
import NotificationDropdown from '../../components/NotificationDropdown';
import CertificateTemplate from '../../components/CertificateTemplate';
import StudentQuizzes from './student/StudentQuizzes';
import StudentAssignments from './student/StudentAssignments';
import StudentAttendance from './student/StudentAttendance';
import StudentReviews from './student/Reviews';
import Report from '../../components/Report';
import StudentLiveClasses from './student/StudentLiveClasses';
import StudentWatchCourse from './student/StudentWatchCourse';

const StudentDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [activeMenu, setActiveMenu] = useState('Dashboard');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [profileImg, setProfileImg] = useState(null);
  const [profilePicture, setProfilePicture] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [enrollments, setEnrollments] = useState([]);
  const [printingEnrollment, setPrintingEnrollment] = useState(null);
  const [reviewModal, setReviewModal] = useState(null); // {courseId, courseTitle}
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [reportCourseModal, setReportCourseModal] = useState(null);
  const [reportForm, setReportForm] = useState({ subject: '', description: '' });
  const [courseViewMode, setCourseViewMode] = useState('grid');
  const [courseFilter, setCourseFilter] = useState('ALL');
  const [isMyCoursesOpen, setIsMyCoursesOpen] = useState(false);
  const [selectedCourseId, setSelectedCourseId] = useState(null);
  const dropdownRef = useRef(null);
  const certRef = useRef(null);

  const [profileData, setProfileData] = useState({
    firstName: '', lastName: '', dob: '',
    country: '', nationality: '', city: '', phone: '', bio: ''
  });

  useEffect(() => {
    fetchProfile();
    fetchEnrollments();
  }, []);

  const fetchEnrollments = async () => {
    try {
      const res = await axios.get('/enrollment/my');
      setEnrollments(res.data);
    } catch (err) { console.error(err); }
  };

  const fetchProfile = async () => {
    try {
      const res = await axios.get('/user/profile');
      const data = res.data;
      setProfileData({
        firstName: data.firstName || '',
        lastName: data.lastName || '',
        dob: data.dob ? data.dob.split('T')[0] : '',
        country: data.country || '',
        nationality: data.nationality || '',
        city: data.city || '',
        phone: data.phone || '',
        bio: data.bio || ''
      });
      setProfilePicture(data.profilePicture || '');
    } catch (err) {
      console.error('Error fetching profile:', err);
    }
  };

  const handleProfileChange = (e) => {
    setProfileData({
      ...profileData,
      [e.target.name]: e.target.value
    });
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfileImg(URL.createObjectURL(file));
      setSelectedFile(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const formData = new FormData();
      Object.keys(profileData).forEach(key => {
        formData.append(key, profileData[key]);
      });
      if (selectedFile) {
        formData.append('profilePicture', selectedFile);
      }

      await axios.put('/user/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      alert('Profile updated successfully!');
      fetchProfile(); // Refresh data
    } catch (err) {
      alert('Error updating profile');
    }
  };

  const categories = ['Live Virtual', 'Offline', 'On-Campus', 'Home Tuition'];

  const menuItems = [
    { section: 'Overview', name: 'Dashboard', icon: <LayoutDashboard size={22} /> },
    { 
      section: 'Learning', 
      name: 'My Courses', 
      icon: <PlayCircle size={22} />,
      isParent: true
    },
    { section: 'Learning', name: 'Live Classes', icon: <Video size={22} /> },
    { section: 'Learning', name: 'Attendance', icon: <ClipboardCheck size={22} /> },
    
    { section: 'Assessments', name: 'Quizzes', icon: <HelpCircle size={22} /> },
    { section: 'Assessments', name: 'Assignments', icon: <FileText size={22} /> },
    
    { section: 'Achievements', name: 'Certificates', icon: <Award size={22} /> },
    { section: 'Achievements', name: 'Reviews', icon: <Star size={22} /> },
    
    { section: 'Tools', name: 'Messages', icon: <MessageSquare size={22} /> },
    { section: 'Tools', name: 'Support', icon: <AlertCircle size={22} /> },
  ];

  return (
    <div className="flex h-screen bg-[#f8f9fb] overflow-hidden font-sans print:h-auto print:overflow-visible">
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          aside, header, section, .print-hidden { display: none !important; }
          .print-only { display: block !important; }
          body { background: white !important; }
          .fixed { position: static !important; }
        }
      `}} />
      {/* Mobile Sidebar Overlay */}
      {isMobileSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-[60] md:hidden backdrop-blur-sm"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}
      
      {/* --- SIDEBAR --- */}
      <aside className={`fixed md:relative h-full bg-[#1c1d1f] transition-all duration-300 ease-in-out ${
        isSidebarExpanded ? 'w-64' : 'w-[88px]'
      } ${
        isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      } flex flex-col z-[70] shadow-xl print:hidden`}>
        <div className={`flex items-center h-20 transition-all duration-300 ${isSidebarExpanded ? 'justify-start px-8' : 'justify-center px-0'}`}>
          <DashboardLogo isExpanded={isSidebarExpanded} role="student" />
        </div>

        {/* Close button for mobile */}
        <button 
          onClick={() => setIsMobileSidebarOpen(false)}
          className="md:hidden absolute top-6 right-4 text-gray-400 hover:text-white"
        >
          <X size={24} />
        </button>

        {/* SIDEBAR TOGGLE BUTTON - CENTER RIGHT, blended with sidebar */}
        <button
          onClick={() => setIsSidebarExpanded(!isSidebarExpanded)}
          className="flex absolute -right-4 top-1/2 transform -translate-y-1/2 w-8 h-8 items-center justify-center text-white bg-[#1c1d1f] hover:bg-[#232425] rounded-full transition-colors duration-300 z-50 border border-gray-700"
        >
          {isSidebarExpanded ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>

            <nav className="flex-1 px-3 mt-4 space-y-1 overflow-y-auto overflow-x-hidden custom-scrollbar pb-20">
              {menuItems.map((item, idx, array) => {
                const showHeader = idx === 0 || array[idx-1].section !== item.section;
                return (
                  <React.Fragment key={item.name}>
                    {showHeader && isSidebarExpanded && (
                      <div className="px-4 pt-6 pb-2 text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 animate-in fade-in duration-500">
                        {item.section}
                      </div>
                    )}
                    {item.isParent ? (
                      <div className="flex flex-col">
                        <button
                          onClick={() => {
                            if (isSidebarExpanded) {
                              setIsMyCoursesOpen(!isMyCoursesOpen);
                            } else {
                              setIsSidebarExpanded(true);
                              setIsMyCoursesOpen(true);
                            }
                          }}
                          className={`flex items-center w-full p-3 rounded-xl transition-all overflow-hidden mb-1 ${
                            isSidebarExpanded ? 'justify-start px-4' : 'justify-center px-0'
                          } ${
                            activeMenu === item.name || isMyCoursesOpen
                              ? 'bg-purple-600 text-white shadow-xl shadow-purple-900/20' 
                              : 'text-gray-400 hover:text-white hover:bg-white/5'
                          }`}
                          title={!isSidebarExpanded ? item.name : ''}
                        >
                          <div className={`flex justify-center transition-transform duration-300 ${activeMenu === item.name || isMyCoursesOpen ? 'scale-110' : 'group-hover:scale-110'}`}>
                            {item.icon}
                          </div>
                          {isSidebarExpanded && (
                            <>
                              <span className="ml-4 font-black uppercase italic tracking-widest text-[11px] animate-in fade-in slide-in-from-left-2 whitespace-nowrap flex-1 text-left">
                                {item.name}
                              </span>
                              <ChevronDown 
                                size={14} 
                                className={`transition-transform duration-300 ${isMyCoursesOpen ? 'rotate-180' : ''}`} 
                              />
                            </>
                          )}
                        </button>
                        
                        {/* Categories (No nested courses) */}
                        <AnimatePresence>
                          {isMyCoursesOpen && isSidebarExpanded && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="overflow-hidden flex flex-col ml-4 border-l border-gray-700/50 my-1 space-y-1"
                            >
                              {categories.map(cat => (
                                <button
                                  key={cat}
                                  onClick={() => {
                                    setActiveMenu(cat);
                                    setCourseFilter(cat);
                                    setIsDropdownOpen(false);
                                    setIsMobileSidebarOpen(false);
                                  }}
                                  className={`flex items-center w-full py-2.5 px-6 rounded-lg text-left transition-all ${
                                    activeMenu === cat
                                      ? 'text-purple-400 font-bold bg-white/5'
                                      : 'text-gray-500 hover:text-white hover:bg-white/5'
                                  }`}
                                >
                                  <span className="text-[10px] font-black uppercase tracking-widest italic truncate">{cat}</span>
                                </button>
                              ))}
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                    ) : (
                      <button
                        onClick={() => { setActiveMenu(item.name); setIsDropdownOpen(false); setIsMobileSidebarOpen(false); }}
                        className={`flex items-center w-full p-3 rounded-xl transition-all overflow-hidden mb-1 ${
                          isSidebarExpanded ? 'justify-start px-4' : 'justify-center px-0 md:justify-center'
                        } ${
                          activeMenu === item.name ? 'bg-purple-600 text-white shadow-xl shadow-purple-900/20' : 'text-gray-400 hover:text-white hover:bg-white/5'
                        }`}
                        title={!isSidebarExpanded ? item.name : ''}
                      >
                        <div className={`flex justify-center transition-transform duration-300 ${activeMenu === item.name ? 'scale-110' : 'group-hover:scale-110'}`}>
                          {item.icon}
                        </div>
                        {isSidebarExpanded && (
                          <span className="ml-4 font-black uppercase italic tracking-widest text-[11px] animate-in fade-in slide-in-from-left-2 whitespace-nowrap">
                            {item.name}
                          </span>
                        )}
                      </button>
                    )}
                  </React.Fragment>
                );
              })}
            </nav>
               <button 
              onClick={logout}
              className={`m-3 p-3 flex items-center text-red-400 hover:text-red-400 hover:bg-[#2d2f31] rounded-lg transition-all border-t border-gray-700 pt-5 ${
                isSidebarExpanded ? 'justify-start px-4' : 'justify-center px-0'
              }`}
            >
              <div className="flex items-center justify-center">
                <LogOut size={22} />
              </div>
              {isSidebarExpanded && <span className="ml-4 font-medium animate-in fade-in slide-in-from-left-2 whitespace-nowrap">Logout</span>}
            </button>
      </aside>

      {/* --- MAIN CONTENT --- */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        
        {/* Header */}
        <header className="h-20 md:h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 md:px-8 shadow-sm z-40 print:hidden">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsMobileSidebarOpen(true)}
              className="md:hidden p-2 -ml-2 text-gray-600 hover:text-gray-900 focus:outline-none"
            >
              <Menu size={24} />
            </button>
            <div className="min-w-0">
              <h1 className="font-black text-gray-900 text-sm md:text-xl uppercase tracking-tighter sm:tracking-widest truncate">Student</h1>
              <p className="hidden sm:block text-[10px] md:text-sm text-gray-500 uppercase tracking-wide truncate">{activeMenu}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-6 ml-auto">
            <NotificationDropdown onNavigate={(page) => setActiveMenu(page)} />

            <div className="text-right hidden sm:block">
              <p className="text-sm font-semibold text-gray-800 leading-tight">{user?.name}</p>
              <p className="text-[10px] text-gray-500 font-medium">{user?.email}</p>
            </div>

            <div className="relative" ref={dropdownRef}>
              <div 
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="w-10 h-10 rounded-full bg-[#1c1d1f] flex items-center justify-center text-white text-xs font-bold border-2 border-purple-500 shadow-sm cursor-pointer hover:scale-105 transition-transform overflow-hidden"
              >
                {profilePicture ? <img src={`http://localhost:5000/uploads/profiles/${profilePicture}`} className="w-full h-full object-cover" alt="Profile" /> : 'DA'}
              </div>

              {/* Y-AXIS VERTICAL DROPDOWN */}
              {isDropdownOpen && (
                <div className="absolute right-0 top-12 mt-2 w-48 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden flex flex-col z-[100] animate-in fade-in slide-in-from-top-2 duration-200">
                  <button 
                    onClick={() => { setActiveMenu('Profile'); setIsDropdownOpen(false); }}
                    className="flex items-center px-4 py-3 hover:bg-gray-50 text-gray-700 text-sm font-semibold transition-colors border-b border-gray-50"
                  >
                    <User size={16} className="mr-3 text-purple-600" /> My Profile
                  </button>
                  <button 
                    onClick={logout}
                    className="flex items-center px-4 py-3 hover:bg-red-50 text-red-600 text-sm font-semibold transition-colors"
                  >
                    <LogOut size={16} className="mr-3" /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content Section */}
        <section className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 bg-[#f8f9fb] print:hidden">
           <div className="max-w-7xl mx-auto">
              {activeMenu === 'Profile' ? (
                <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                  <div className="bg-[#1c1d1f] p-10 text-white relative">
                    <h2 className="text-2xl font-black italic uppercase tracking-tight">Edit Profile</h2>
                    <p className="text-gray-400 text-sm">Manage your personal information and profile picture.</p>
                  </div>
                  
                  <div className="p-8">
                    <form onSubmit={handleSubmit}>
                      {/* IMAGE UPLOAD SECTION */}
                      <div className="flex flex-col items-center -mt-20 mb-10">
                        <div className="relative group">
                          <div className="w-32 h-32 rounded-3xl border-4 border-white shadow-xl bg-gray-200 overflow-hidden">
                            {profileImg ? (
                              <img src={profileImg} className="w-full h-full object-cover" alt="Avatar" />
                            ) : profilePicture ? (
                              <img src={`http://localhost:5000/uploads/profiles/${profilePicture}`} className="w-full h-full object-cover" alt="Avatar" />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-gray-400 font-bold text-2xl">DA</div>
                            )}
                          </div>
                          <label className="absolute bottom-2 right-2 p-2 bg-purple-600 text-white rounded-lg cursor-pointer hover:bg-purple-700 shadow-lg transition-transform hover:scale-110">
                            <Camera size={18} />
                            <input type="file" className="hidden" onChange={handleImageChange} accept="image/*" />
                          </label>
                        </div>
                        <p className="mt-3 text-xs font-bold text-gray-400 uppercase tracking-widest">Profile Picture</p>
                      </div>

                      {/* FORM FIELDS */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
                        <InputField label="First Name" name="firstName" value={profileData.firstName} onChange={handleProfileChange} placeholder="John" />
                        <InputField label="Last Name" name="lastName" value={profileData.lastName} onChange={handleProfileChange} placeholder="Doe" />
                        <InputField label="Date of Birth" name="dob" type="date" value={profileData.dob} onChange={handleProfileChange} />
                        <InputField label="Phone Number" name="phone" value={profileData.phone} onChange={handleProfileChange} placeholder="+92 3XX XXXXXXX" />
                        <InputField label="Country" name="country" value={profileData.country} onChange={handleProfileChange} placeholder="Pakistan" />
                        <InputField label="City" name="city" value={profileData.city} onChange={handleProfileChange} placeholder="Karachi" />
                      </div>
                      
                      <div className="mt-12 flex justify-end">
                        <button type="submit" className="bg-purple-600 hover:bg-purple-700 text-white px-12 py-3 rounded-xl font-bold flex items-center shadow-lg shadow-purple-200 transition-all hover:scale-105 active:scale-95">
                          <Save size={18} className="mr-2" /> Update Profile
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              ) : (activeMenu === 'My Courses' || categories.includes(activeMenu)) ? (
                <div className="space-y-10 pb-20">
                  {/* Premium Page Header */}
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                    <div>
                      <motion.div 
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="flex items-center gap-2 mb-2"
                      >
                        <div className="w-8 h-[2px] bg-purple-600 rounded-full"></div>
                        <span className="text-[10px] font-black uppercase tracking-[0.3em] text-purple-600">Learning Hub</span>
                      </motion.div>
                      <h2 className="text-5xl font-black italic uppercase tracking-tighter text-gray-900 leading-none">
                        {activeMenu === 'My Courses' ? 'My Courses' : `${activeMenu} Courses`}
                      </h2>
                      <p className="text-gray-400 font-medium mt-2 max-w-md">Continue your journey where you left off. Every lesson brings you closer to your goals.</p>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <div className="flex bg-white p-1.5 rounded-2xl shadow-sm border border-gray-100">
                        <button 
                          onClick={() => setCourseViewMode('grid')}
                          className={`p-2.5 rounded-xl transition-all duration-300 ${courseViewMode === 'grid' ? 'bg-purple-600 text-white shadow-lg shadow-purple-200' : 'text-gray-400 hover:text-gray-600'}`}
                        >
                          <LayoutGrid size={20} />
                        </button>
                        <button 
                          onClick={() => setCourseViewMode('list')}
                          className={`p-2.5 rounded-xl transition-all duration-300 ${courseViewMode === 'list' ? 'bg-purple-600 text-white shadow-lg shadow-purple-200' : 'text-gray-400 hover:text-gray-600'}`}
                        >
                          <List size={20} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {enrollments.filter(e => e.course).length === 0 ? (
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="text-center py-24 bg-white rounded-[3rem] border border-gray-100 shadow-xl shadow-gray-200/50"
                    >
                      <div className="w-24 h-24 bg-purple-50 rounded-[2rem] flex items-center justify-center mx-auto mb-8 relative">
                        <PlayCircle size={48} className="text-purple-600 relative z-10" />
                        <div className="absolute inset-0 bg-purple-400/20 rounded-[2rem] animate-ping opacity-20"></div>
                      </div>
                      <h3 className="text-2xl font-black text-gray-900 mb-3 uppercase italic italic">Empty Library</h3>
                      <p className="text-gray-400 max-w-sm mx-auto text-sm font-medium mb-10 leading-relaxed">It looks like you haven't started any courses yet. Our premium catalog is waiting for you.</p>
                      <button 
                        onClick={() => navigate('/courses')}
                        className="group bg-[#1c1d1f] hover:bg-purple-600 text-white px-10 py-4 rounded-2xl font-black uppercase italic text-xs tracking-[0.2em] transition-all duration-500 shadow-xl hover:shadow-purple-200 flex items-center gap-3 mx-auto"
                      >
                        Browse Courses
                        <ChevronRight size={16} className="transition-transform group-hover:translate-x-1" />
                      </button>
                    </motion.div>
                  ) : (
                    <div className="space-y-12">


                      {/* Course Grid/List */}
                      <div className={courseViewMode === 'grid' ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8" : "space-y-4"}>
                        {enrollments
                          .filter(e => e.course)
                          .filter(e => courseFilter === 'ALL' || (e.course.category || 'Other').toLowerCase() === courseFilter.toLowerCase())
                          .map((enr, idx) => (
                          <motion.div 
                            key={enr._id}
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ delay: idx * 0.05, duration: 0.4 }}
                            className={`${
                              courseViewMode === 'grid' 
                                ? "bg-white rounded-[2rem] border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_50px_rgba(139,92,246,0.15)] transition-all duration-500 overflow-hidden flex flex-col group" 
                                : "bg-white rounded-[1.5rem] p-4 flex items-center gap-6 border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-500 group"
                            }`}
                          >
                            {/* Card Media Section */}
                            <div className={`${courseViewMode === 'grid' ? "h-52" : "w-44 h-28"} relative shrink-0 overflow-hidden`}>
                               <img 
                                 src={enr.course?.thumbnail ? `http://localhost:5000/uploads/${enr.course.thumbnail}` : `https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&q=80`} 
                                 className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110" 
                                 alt={enr.course?.title} 
                               />
                               
                               {/* Gradient Overlay for Text Visibility */}
                               <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                               
                               {/* Badges Layout */}
                               <div className="absolute top-3 left-3 flex items-center gap-2">
                                  <div className="bg-[#1c1d1f]/80 backdrop-blur-md text-white px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border border-white/10 flex items-center gap-1.5 shadow-xl">
                                    <Tag size={10} className="text-purple-400" />
                                    {enr.course?.category || 'PRO COURSE'}
                                  </div>
                               </div>

                               {enr.completed && (
                                 <div className="absolute top-3 right-3">
                                    <div className="bg-green-500 text-white p-2 rounded-xl shadow-lg border border-white/20">
                                      <CheckCircle size={14} />
                                    </div>
                                 </div>
                               )}

                               {/* Progress Bar (Visual Only) */}
                               <div className="absolute bottom-0 left-0 h-1 bg-purple-500 w-full transform translate-y-1 group-hover:translate-y-0 transition-transform duration-500 shadow-[0_-4px_10px_rgba(139,92,246,0.5)]"></div>
                               
                               {/* Hover VIEW Button Trigger */}
                               <div 
                                 onClick={() => { setSelectedCourseId(enr.course?._id); setActiveMenu('WatchCourse'); }}
                                 className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-500 cursor-pointer z-20 bg-black/40 backdrop-blur-[2px]"
                               >
                                  <button className="bg-white text-black px-5 py-2 rounded-xl text-[9px] font-black uppercase tracking-[0.2em] transform translate-y-3 group-hover:translate-y-0 transition-all duration-500 shadow-2xl hover:bg-purple-600 hover:text-white border border-white/20">
                                    View Course
                                  </button>
                               </div>
                            </div>

                            {/* Card Body Section */}
                            <div className={`${courseViewMode === 'grid' ? "p-6 flex-1 flex flex-col bg-white" : "flex-1 overflow-hidden"}`}>
                              <div className="mb-4">
                                <h4 
                                  onClick={() => { setSelectedCourseId(enr.course?._id); setActiveMenu('WatchCourse'); }}
                                  className="text-[17px] font-black text-[#1c1d1f] leading-tight group-hover:text-purple-600 transition-colors uppercase italic tracking-tighter line-clamp-2 min-h-[44px] cursor-pointer"
                                >
                                  {enr.course?.title}
                                </h4>
                                
                                <div className="flex items-center gap-4 mt-3">
                                  <div className="flex items-center gap-2">
                                    <div className="w-6 h-6 rounded-lg bg-gray-100 flex items-center justify-center border border-gray-200">
                                      <User size={12} className="text-gray-400" />
                                    </div>
                                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest truncate max-w-[100px]">
                                      {enr.course?.teacher?.name || 'Expert Instructor'}
                                    </span>
                                  </div>
                                  
                                  <div className="h-4 w-[1px] bg-gray-100"></div>
                                  
                                  <div className="flex items-center gap-2">
                                    <Clock size={12} className="text-gray-400" />
                                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Ongoing</span>
                                  </div>
                                </div>
                              </div>

                              {/* Action Buttons */}
                              <div className="mt-auto flex items-center gap-2 pt-4 border-t border-gray-50">
                                <button
                                  onClick={() => setReviewModal({ 
                                    courseId: enr.course?._id, 
                                    courseTitle: enr.course?.title,
                                    category: enr.course?.category,
                                    teacher: enr.course?.teacher?.name || 'Instructor'
                                  })}
                                  className="flex-1 bg-gray-100 hover:bg-yellow-400 text-gray-500 hover:text-white h-11 rounded-2xl flex items-center justify-center gap-3 transition-all duration-500 border border-gray-200/50 shadow-sm hover:shadow-yellow-200 group/rate active:scale-95"
                                  title="Rate Course"
                                >
                                  <Star size={16} className="group-hover/rate:rotate-[72deg] transition-transform duration-500" />
                                  <span className="text-[10px] font-black uppercase tracking-[0.2em]">Rate Course</span>
                                </button>

                                {enr.completed && enr.certificateUrl && (
                                  <button
                                    onClick={() => { setPrintingEnrollment(enr); setTimeout(() => window.print(), 300); }}
                                    className="w-11 h-11 bg-purple-50 hover:bg-purple-100 text-purple-600 rounded-2xl flex items-center justify-center transition-all duration-300 border border-purple-100 active:scale-90"
                                    title="Get Certificate"
                                  >
                                    <Award size={18} />
                                  </button>
                                )}

                                <button
                                  onClick={() => setReportCourseModal({ 
                                    courseId: enr.course?._id, 
                                    courseTitle: enr.course?.title,
                                    teacher: enr.course?.teacher?.name || 'Instructor',
                                    teacherEmail: enr.course?.teacher?.email || ''
                                  })}
                                  className="w-11 h-11 bg-red-50 hover:bg-red-100 text-red-500 hover:text-red-600 rounded-2xl flex items-center justify-center transition-all duration-300 border border-red-100 shadow-sm active:scale-95"
                                  title="Report Course"
                                >
                                  <AlertCircle size={16} />
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>


              ) : activeMenu === 'Certificates' ? (
                <div className="space-y-4">
                  <h2 className="text-3xl font-bold text-gray-900">My Certificates</h2>
                  {enrollments.filter(e => e.completed && e.certificateUrl).length === 0 ? (
                    <div className="text-center py-16 border-2 border-dashed border-gray-100 rounded-2xl">
                      <Award size={40} className="mx-auto text-gray-200 mb-4" />
                      <p className="text-gray-400 font-bold">No certificates yet</p>
                      <p className="text-sm text-gray-300">Complete a course to earn your Netrider certificate.</p>
                    </div>
                  ) : (
                    enrollments.filter(e => e.completed && e.certificateUrl).map(enr => (
                      <div key={enr._id} className="bg-white rounded-2xl border border-purple-100 shadow-sm p-5 flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-gray-900">{enr.course?.title || 'Archived/Deleted Course'}</h4>
                          <div className="flex items-center gap-2 mt-1">
                             <span className="text-[10px] font-black text-purple-600 uppercase tracking-widest">{enr.course?.category}</span>
                             <span className="text-gray-300">•</span>
                             <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">By {enr.course?.teacher?.name || 'Instructor'}</span>
                          </div>
                          <p className="text-[10px] font-mono text-gray-400 mt-1.5 opacity-60">Serial: {enr.certificateUrl}</p>
                        </div>
                        <button
                          onClick={() => { setPrintingEnrollment(enr); setTimeout(() => window.print(), 300); }}
                          className="flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg transition-all hover:scale-105"
                        >
                          <Download size={18} /> Download PDF
                        </button>
                      </div>
                    ))
                  )}
                </div>
              ) : activeMenu === 'Quizzes' ? (
                <StudentQuizzes user={user} />
              ) : activeMenu === 'Assignments' ? (
                <StudentAssignments user={user} />
              ) : activeMenu === 'Attendance' ? (
                <StudentAttendance user={user} />
              ) : activeMenu === 'Live Classes' ? (
                <StudentLiveClasses user={user} />
              ) : activeMenu === 'Support' ? (
                <Report user={user} />
              ) : activeMenu === 'Reviews' ? (
                <StudentReviews user={user} />
              ) : activeMenu === 'Messages' ? (
                <Chat user={{ ...user, phone: profileData.phone }} />
              ) : activeMenu === 'WatchCourse' ? (
                <StudentWatchCourse courseId={selectedCourseId} user={user} onBack={() => setActiveMenu('My Courses')} />
              ) : activeMenu === 'Dashboard' ? (
                <div className="space-y-10 pb-20">
              <div className="bg-[#1c1d1f] rounded-[2rem] sm:rounded-[3rem] p-6 sm:p-8 md:p-12 text-white relative overflow-hidden shadow-2xl shadow-purple-900/20">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-purple-600/20 blur-[100px] -mr-32 -mt-32 rounded-full"></div>
                    <div className="relative z-10">
                      <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-3 mb-4"
                      >
                         <div className="px-3 py-1 bg-purple-600 rounded-full text-[10px] font-black uppercase tracking-widest italic">Personalized Hub</div>
                         <span className="text-gray-500 font-bold tracking-widest text-[10px] uppercase">{new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
                      </motion.div>
                      <h1 className="text-3xl sm:text-4xl md:text-6xl font-black italic uppercase tracking-tighter leading-none mb-4">Welcome Back, <span className="text-purple-500">{user?.name?.split(' ')[0] || 'Scholar'}</span></h1>
                      <p className="text-gray-400 text-sm sm:text-base md:text-lg max-w-xl font-medium">Continue your learning journey exactly where you left off. Your premium courses and assessments are all synchronized.</p>
                    </div>
                  </div>

                  {/* Stats Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <StatCard icon={<PlayCircle className="text-purple-600" size={24} />} label="Enrolled" value={enrollments.length} />
                    <StatCard icon={<CheckCircle className="text-green-600" size={24} />} label="Completed" value={enrollments.filter(e => e.completed).length} />
                    <StatCard icon={<FileText className="text-blue-600" size={24} />} label="Assignments" value="Active" />
                    <StatCard icon={<Award className="text-yellow-600" size={24} />} label="Certificates" value={enrollments.filter(e => e.completed && e.certificateUrl).length} />
                  </div>

                  {/* Recently Accessed Courses */}
                  <div className="space-y-6">
                     <div className="flex items-center justify-between">
                        <h3 className="text-2xl font-black italic uppercase tracking-tighter text-gray-900">Enrolled Courses</h3>
                        <button onClick={() => setActiveMenu('My Courses')} className="text-xs font-black uppercase text-purple-600 tracking-widest hover:translate-x-1 transition-transform">View All Hubs →</button>
                     </div>

                     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {enrollments.slice(0, 3).filter(e => e.course).map((enr, idx) => (
                           <motion.div 
                             key={enr._id}
                             initial={{ opacity: 0, scale: 0.95 }}
                             animate={{ opacity: 1, scale: 1 }}
                             transition={{ delay: idx * 0.1 }}
                             className="bg-white rounded-[2rem] border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_50px_rgba(139,92,246,0.15)] transition-all duration-500 p-6 group cursor-pointer"
                             onClick={() => { setSelectedCourseId(enr.course._id); setActiveMenu('WatchCourse'); }}
                           >
                              <div className="h-40 rounded-2xl overflow-hidden mb-5 relative">
                                 <img src={enr.course.thumbnail ? `http://localhost:5000/uploads/${enr.course.thumbnail}` : `https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&q=80`} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt={enr.course.title} />
                                 <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest text-[#1c1d1f]">{enr.course.category}</div>
                              </div>
                              <h4 className="text-[17px] font-black italic leading-tight uppercase tracking-tighter mb-3 group-hover:text-purple-600 transition-colors line-clamp-1">{enr.course.title}</h4>
                              <div className="flex items-center justify-between">
                                 <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-[10px] font-bold text-gray-400">DA</div>
                                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Instructor</span>
                                 </div>
                                 <div className="bg-purple-600 text-white p-2 rounded-xl group-hover:translate-x-2 transition-transform shadow-lg shadow-purple-600/20">
                                    <ChevronRight size={14} />
                                 </div>
                              </div>
                           </motion.div>
                        ))}
                     </div>
                  </div>
                </div>
              ) : (
                <div className="p-12 text-center h-full flex flex-col items-center justify-center bg-white rounded-[3rem] border border-dashed border-gray-200">
                  <div className="w-20 h-20 bg-gray-50 rounded-full flex items-center justify-center mb-6">
                    <LayoutDashboard size={40} className="text-gray-200" />
                  </div>
                  <h1 className="text-3xl font-black text-gray-900 mb-2 italic uppercase">System Navigation</h1>
                  <p className="text-gray-400 font-medium max-w-xs">Select an option from the sidebar to visualize specialized modules.</p>
                </div>
              )}
           </div>
        </section>
      </main>

      {/* Hidden certificate for printing */}
      {printingEnrollment && (
        <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center print:bg-transparent print:inset-auto print:relative" onClick={() => setPrintingEnrollment(null)}>
          <div onClick={e => e.stopPropagation()} className="print:shadow-none">
            <CertificateTemplate
              studentName={user?.name || 'Student'}
              courseName={printingEnrollment.courseTitle || printingEnrollment.course?.title || 'Archived/Deleted Course'}
              teacherName={printingEnrollment.teacherName || printingEnrollment.course?.teacher?.name || 'Expert Instructor'}
              certId={printingEnrollment.certificateUrl}
              completedAt={new Date(printingEnrollment.updatedAt || printingEnrollment.enrolledAt || Date.now()).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
            />
            <div className="flex gap-3 justify-center mt-4 print:hidden">
              <button onClick={() => window.print()} className="bg-purple-600 text-white px-6 py-2.5 rounded-xl font-bold hover:bg-purple-700">
                <Download size={16} className="inline mr-2" /> Save as PDF
              </button>
              <button onClick={() => setPrintingEnrollment(null)} className="bg-gray-100 text-gray-600 px-6 py-2.5 rounded-xl font-bold hover:bg-gray-200">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review Modal */}
      {reviewModal && (
        <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl">
            <h3 className="text-xl font-bold text-gray-900 mb-1">Leave a Review</h3>
            <p className="text-sm text-gray-400 mb-6">{reviewModal.courseTitle} ({reviewModal.category}) - By {reviewModal.teacher}</p>
            <div className="flex gap-2 mb-4">
              {[1,2,3,4,5].map(s => (
                <button key={s} onClick={() => setReviewForm(f => ({...f, rating: s}))}
                  className={`text-2xl transition-transform hover:scale-125 ${reviewForm.rating >= s ? 'text-yellow-400' : 'text-gray-200'}`}>★</button>
              ))}
            </div>
            <textarea rows={4} value={reviewForm.comment} onChange={e => setReviewForm(f => ({...f, comment: e.target.value}))}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 mb-6"
              placeholder="Share your experience about the teacher's teaching method and behavior..." />
            <div className="flex gap-3">
              <button className="flex-1 bg-purple-600 hover:bg-purple-700 text-white py-3 rounded-xl font-bold"
                onClick={async () => {
                  try {
                    await axios.post(`/course/${reviewModal.courseId}/review`, reviewForm);
                    alert('Review submitted! Thank you.');
                    setReviewModal(null);
                    setReviewForm({ rating: 5, comment: '' });
                  } catch (err) { alert(err.response?.data?.message || 'Error submitting review'); }
                }}>Submit Review</button>
              <button onClick={() => setReviewModal(null)} className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-600 py-3 rounded-xl font-bold">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Report Course Modal */}
      {reportCourseModal && (
        <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center">
          <div className="bg-white rounded-2xl p-8 w-full max-w-md shadow-2xl">
            <h3 className="text-xl font-black italic uppercase tracking-tighter text-red-600 mb-1">Report Course</h3>
            <p className="text-sm font-medium text-gray-500 mb-6">Explain the issue with "{reportCourseModal.courseTitle}"</p>
            
            <div className="space-y-4 mb-6">
               <div>
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1">Subject</label>
                  <input
                     type="text"
                     value={reportForm.subject}
                     onChange={e => setReportForm(f => ({...f, subject: e.target.value}))}
                     className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl mt-1 text-sm focus:outline-none focus:border-red-500"
                     placeholder="e.g., Inappropriate content, Scam, etc."
                  />
               </div>
               <div>
                  <label className="text-xs font-bold text-gray-400 uppercase tracking-widest ml-1">Detail Description</label>
                  <textarea
                     rows={4}
                     value={reportForm.description}
                     onChange={e => setReportForm(f => ({...f, description: e.target.value}))}
                     className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl mt-1 text-sm focus:outline-none focus:border-red-500"
                     placeholder="Please provide details so admins can verify..."
                  />
               </div>
            </div>

            <div className="flex gap-3">
              <button 
                className="flex-1 bg-red-500 hover:bg-red-600 text-white py-3 rounded-xl font-bold transition-colors disabled:opacity-50"
                disabled={!reportForm.subject || !reportForm.description}
                onClick={async () => {
                  try {
                    await axios.post('/report', {
                      type: 'course',
                      courseId: reportCourseModal.courseId,
                      reporteeEmail: reportCourseModal.teacherEmail,
                      subject: reportForm.subject,
                      description: reportForm.description,
                      priority: 'high'
                    });
                    alert('Report successfully submitted. Admins will review it.');
                    setReportCourseModal(null);
                    setReportForm({ subject: '', description: '' });
                  } catch (err) { 
                    alert(err.response?.data?.message || 'Error submitting report'); 
                  }
                }}
              >
                Submit Report
              </button>
              <button 
                 onClick={() => {
                   setReportCourseModal(null);
                   setReportForm({ subject: '', description: '' });
                 }} 
                 className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-600 py-3 rounded-xl font-bold transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Reusable Input Component
const InputField = ({ label, name, type = "text", placeholder, value, onChange }) => (
  <div className="space-y-1.5">
    <label className="text-xs font-black text-gray-400 uppercase tracking-wider ml-1">{label}</label>
    <input
      type={type}
      name={name}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-500/10 focus:border-purple-500 transition-all"
    />
  </div>
);

// Reusable Stat Card
const StatCard = ({ icon, label, value }) => (
  <div className="bg-white p-8 rounded-[2rem] border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-500 group">
    <div className="w-14 h-14 bg-gray-50 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-500">
      {icon}
    </div>
    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-1">{label}</p>
    <div className="flex items-end gap-2">
      <h4 className="text-3xl font-black italic uppercase tracking-tighter text-[#1c1d1f]">{value}</h4>
    </div>
  </div>
);

export default StudentDashboard;