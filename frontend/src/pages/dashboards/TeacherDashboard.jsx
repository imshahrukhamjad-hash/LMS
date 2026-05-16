import React, { useState, useEffect, useContext, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import AuthContext from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import {
  LayoutDashboard, Upload, Video, Radio, Users,
  CheckCircle, FileText, MessageSquare, User, LogOut, Bell, Search, Save, Camera, Trash2,
  ChevronLeft, ChevronRight, FolderOpen, ChevronDown, Tag, Star, HelpCircle, BookOpen, AlertCircle, Clock, XCircle, Menu, X
} from 'lucide-react';
import DashboardLogo from '../../components/DashboardLogo';
import NotificationDropdown from '../../components/NotificationDropdown';

// Import all teacher dashboard pages
import Dashboard from './teacher/Dashboard';

import UploadCourse from './teacher/UploadCourse';
import MyCourses from './teacher/MyCourses';
import ManageLectures from './teacher/ManageLectures';
import VideoLibrary from './teacher/VideoLibrary';
import LiveClasses from './teacher/LiveClasses';
import Students from './teacher/Students';
import Assignments from './teacher/Assignments';
import Attendance from './teacher/Attendance';
import Quizzes from './teacher/Quizzes';
import Reviews from './teacher/Reviews';
import StudentWatchCourse from './student/StudentWatchCourse';
import LicenseRenewalModal from '../../components/LicenseRenewalModal';
import CategoriesSelectionModal from '../../components/CategoriesSelectionModal';
import Chat from '../../components/Chat';
import Report from '../../components/Report';

const CountdownTimer = ({ expiry, onExpire }) => {
  const [timeLeft, setTimeLeft] = useState({ label: '--', exactLabel: '--', urgent: false, warning: false });

  useEffect(() => {
    if (!expiry) return;

    let isExpiredHandled = false;

    const calculate = () => {
      const remaining = Math.max(0, new Date(expiry).getTime() - Date.now());

      if (remaining === 0) {
        setTimeLeft({ label: 'Expired', exactLabel: 'Expired', urgent: true, warning: false });
        if (!isExpiredHandled && onExpire) {
          isExpiredHandled = true;
          onExpire();
        }
        return;
      }

      const totalSecs  = Math.floor(remaining / 1000);
      const totalMins  = Math.floor(totalSecs  / 60);
      const totalHours = Math.floor(totalMins  / 60);
      const totalDays  = Math.floor(totalHours / 24);
      const months     = Math.floor(totalDays  / 30);
      const days       = totalDays % 30;
      const hours      = totalHours % 24;
      const mins       = totalMins  % 60;
      const secs       = totalSecs  % 60;

      let label = '';
      const urgent  = totalHours < 24;          // < 1 day
      const warning = totalDays < 14;           // < 2 weeks

      if (months > 0) {
        label = `${months}mo ${days}d ${hours}h`;
      } else if (totalDays > 0) {
        label = `${totalDays}d ${hours}h ${mins}m`;
      } else if (totalHours > 0) {
        label = `${hours}h ${mins}m ${secs}s`;
      } else {
        label = `${mins}m ${secs}s`;
      }

      let exactLabel = '';
      if (months > 0) exactLabel += `${months} months, `;
      if (days > 0 || months > 0) exactLabel += `${days} days, `;
      exactLabel += `${hours} hours, ${mins} minutes, ${secs} seconds`;

      setTimeLeft({ label, exactLabel, urgent, warning });
    };

    calculate();
    const id = setInterval(calculate, 1000);
    return () => clearInterval(id);
  }, [expiry]);

  return <span className="font-black tabular-nums cursor-help" title={`Exact time left: ${timeLeft.exactLabel}`}>{timeLeft.label}</span>;
};

const TeacherDashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const { socket } = useSocket();
  const navigate = useNavigate();
  const [activeMenu, setActiveMenu] = useState('Dashboard');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isCategoryDropdownOpen, setIsCategoryDropdownOpen] = useState(false);
  const [profileImg, setProfileImg] = useState(null); // Local preview
  const [profilePicture, setProfilePicture] = useState(''); // From backend
  const [selectedFile, setSelectedFile] = useState(null); // For upload
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [unlockedCategories, setUnlockedCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState('LIVE VIRTUAL');

  // if auth context already has category info (e.g. after login)
  // seed the state so the UI doesn't flash defaults.
  useEffect(() => {
    if (user && user.role === 'teacher') {
      if (user.unlockedCategories && user.unlockedCategories.length > 0) {
        setUnlockedCategories(user.unlockedCategories);
      }
      if (user.activeCategory) {
        setActiveCategory(user.activeCategory);
      }
    }
  }, [user]);
  const [showCategoriesModal, setShowCategoriesModal] = useState(false);
  const dropdownRef = useRef(null);
  const categoryDropdownRef = useRef(null);

  const [profileData, setProfileData] = useState({
    firstName: '', lastName: '', dob: '',
    country: '', nationality: '', city: '', phone: '', bio: ''
  });
  const [showRenewalModal, setShowRenewalModal] = useState(false);
  const [selectedCourseForLectures, setSelectedCourseForLectures] = useState(null);
  const [selectedCourseForVideos, setSelectedCourseForVideos] = useState(null);
  const [editingCourse, setEditingCourse] = useState(null);
  const loaderRef = useRef(null); // DOM node for spinner toggle
  const processingUrlRef = useRef(false);

  // Blocked Dashboard State
  const [blockStatus, setBlockStatus] = useState({
    dashboardBlocked: false,
    unblockAppealStatus: 'none',
    reportResolveDeadline: null,
    activeReportsCount: 0
  });
  const [appealText, setAppealText] = useState('');

  const handleAppealSubmit = async (e) => {
    e.preventDefault();
    if (!appealText.trim()) return alert('Please enter your appeal message.');
    try {
      if (loaderRef.current) loaderRef.current.style.display = 'flex';
      await axios.post('/user/unblock-appeal', { appealText });
      alert('Appeal submitted successfully.');
      setAppealText('');
      fetchProfile();
    } catch (err) {
      alert(err.response?.data?.message || 'Error submitting appeal');
    } finally {
      if (loaderRef.current) loaderRef.current.style.display = 'none';
    }
  };

  // Logic to safely handle data fetching and unlocks sequentially
  useEffect(() => {
    const handleInitialLoad = async () => {
      if (!user) return;
      if (processingUrlRef.current) return;
      processingUrlRef.current = true;

      const params = new URLSearchParams(window.location.search);
      const stripeSuccess = params.get('category_unlock');
      const categoryName = params.get('categoryName');

      let unlockedSuccessfully = false;
      if (stripeSuccess === 'success' && categoryName) {
        try {
          const planType = params.get('planType') || '3months';
          const response = await axios.post('/user/unlock-category', { categoryName, planType });
          console.log('Category unlocked successfully:', response.data);

          setUnlockedCategories(response.data.unlockedCategories || []);
          setActiveCategory(response.data.activeCategory || 'LIVE VIRTUAL');
          unlockedSuccessfully = true;

          window.history.replaceState({}, document.title, window.location.pathname);
        } catch (err) {
          console.error('Error unlocking category:', err);
        }
      }

      const unlockAllSuccess = params.get('unlock_all');
      const categoriesParam = params.get('categories');
      if (unlockAllSuccess === 'success' && categoriesParam) {
        try {
          const catArray = categoriesParam.split(',');
          const planType = params.get('planType') || '3months';
          const response = await axios.post('/user/unlock-categories', { categories: catArray, planType });
          console.log('Bulk categories unlocked successfully:', response.data);

          setUnlockedCategories(response.data.unlockedCategories || []);
          setActiveCategory(response.data.activeCategory || 'LIVE VIRTUAL');
          unlockedSuccessfully = true;

          window.history.replaceState({}, document.title, window.location.pathname);
        } catch (err) {
          console.error('Error bulk unlocking categories:', err);
        }
      }

      // Handle open_categories param from PricingPlans redirect
      const openCategories = params.get('open_categories');
      if (openCategories === 'true') {
        setShowCategoriesModal(true);
        window.history.replaceState({}, document.title, window.location.pathname);
      }

      // If we didn't just unlock, fetch categories from backend so we get the accurate list
      if (!unlockedSuccessfully && user.role === 'teacher') {
        const hasUnlocksInContext = user.unlockedCategories && user.unlockedCategories.length > 0;
        if (!hasUnlocksInContext) {
          await fetchCategories();
        } else {
          setUnlockedCategories(user.unlockedCategories);
          setActiveCategory(user.activeCategory || 'LIVE VIRTUAL');
        }
      }

      await fetchProfile();
      await checkLicense();
    };

    handleInitialLoad();

    // Add interceptor to catch 403 license expiry errors from any component
    const interceptor = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 403 && error.response.data?.message?.includes('License expired')) {
          console.warn('License expired detected via 403, triggering modal...');
          setShowRenewalModal(true);
        }
        return Promise.reject(error);
      }
    );

    return () => axios.interceptors.response.eject(interceptor);
  }, [user]);

  const handleMenuClick = (menuName) => {
    if (menuName === 'Categories') {
      setShowCategoriesModal(prev => !prev);
    } else {
      if (menuName === 'Upload Course') setEditingCourse(null);
      setActiveMenu(menuName);
      // Proactively check license on menu transition (silent)
      checkLicense(false);
    }
    setIsDropdownOpen(false);
    setIsMobileSidebarOpen(false);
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

      setBlockStatus({
        dashboardBlocked: data.dashboardBlocked || false,
        unblockAppealStatus: data.unblockAppealStatus || 'none',
        reportResolveDeadline: data.reportResolveDeadline || null,
        activeReportsCount: data.activeReportsCount || 0
      });

    } catch (err) {
      console.error('Error fetching profile:', err);
    }
  };

  // Real-time listener for profile updates (e.g., getting a report)
  useEffect(() => {
    if (!socket) return;

    socket.on('profile_updated', () => {
      console.log('Real-time update: profile_updated event received, refreshing profile...');
      fetchProfile();
    });

    return () => {
      socket.off('profile_updated');
    };
  }, [socket]);

  const checkLicense = async (showLoader = true, currentActiveCategory = activeCategory) => {
    try {
      if (showLoader && loaderRef.current) loaderRef.current.style.display = 'flex';
      const res = await axios.get('/me');
      const userData = res.data;

      let latestCategories = userData.unlockedCategories || [];
      if (latestCategories.length > 0) {
        setUnlockedCategories(latestCategories);
      }

      // Resolve category name (handle closure stale state)
      let catNameToCheck = currentActiveCategory;
      if (latestCategories.length > 0 && !latestCategories.find(c => c.name === catNameToCheck) && userData.activeCategory) {
          catNameToCheck = userData.activeCategory;
      }
      
      const activeCatData = latestCategories.find(c => c.name === catNameToCheck);

      if (latestCategories.length === 0) {
          setShowRenewalModal(false);
          setShowCategoriesModal(true);
      } else if (!activeCatData || new Date(activeCatData.licenseExpiry).getTime() <= Date.now()) {
          // If the selected category is invalid or expired, show renewal modal to block access
          setShowRenewalModal(true);
      } else {
          setShowRenewalModal(false);
      }
    } catch (err) {
      console.error('Error checking license:', err);
    } finally {
      if (showLoader && loaderRef.current) loaderRef.current.style.display = 'none';
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await axios.get('/user/categories');
      const data = res.data || {};
      const unlockedCategories = data.unlockedCategories || [];
      const activeCategory = data.activeCategory || 'LIVE VIRTUAL';
      console.log('fetchCategories response', unlockedCategories, activeCategory);

      setUnlockedCategories(unlockedCategories);
      setActiveCategory(activeCategory);

      // Show modal if no categories are unlocked
      if (!unlockedCategories || unlockedCategories.length === 0) {
        setShowCategoriesModal(true);
      }
    } catch (err) {
      console.error('Error fetching categories:', err);
      // Set defaults on error
      setUnlockedCategories([]);
      setActiveCategory('LIVE VIRTUAL');
      setShowCategoriesModal(true);
    }
  };

  const handleCategoryUnlocked = (data) => {
    // merge incoming list with existing state to defend against any
    // response anomalies or partial results. this also ensures the UI
    // always retains previously unlocked categories even if the server
    // accidentally returns only the newest one.
    if (data && data.unlockedCategories) {
      console.log('handleCategoryUnlocked received', data.unlockedCategories, data.activeCategory);
      setUnlockedCategories(prev => {
        const existingNames = new Set(prev.map(c => c.name));
        const merged = [...prev];
        data.unlockedCategories.forEach(cat => {
          if (!existingNames.has(cat.name)) {
            merged.push(cat);
          }
        });
        return merged;
      });
      // always switch to whatever the backend says is active (after
      // our recent change it will now be the newly purchased category)
      if (data.activeCategory) {
        setActiveCategory(data.activeCategory);
      }
      // optionally close the modal if this was the first unlock or if
      // teacher requested an explicit transition. for now we continue to
      // leave it open unless it was automatically shown because there
      // were no categories; in that case, the first unlock should close
      // it so the user actually sees the new dashboard state.
      if (showCategoriesModal && unlockedCategories.length === 0) {
        setShowCategoriesModal(false);
      }
    }
  };

  const handleCategorySwitch = async (categoryName) => {
    // optimistic update: update UI immediately for better UX
    setActiveCategory(categoryName);
    setIsCategoryDropdownOpen(false);

    try {
      const res = await axios.post('/user/switch-category', { categoryName });
      console.log('Category switch response:', res.data);
      if (res.data && res.data.activeCategory) {
        // only update if server returned a different category than what we set optimistically
        if (res.data.activeCategory !== categoryName) {
          setActiveCategory(res.data.activeCategory);
        }
        // re-run checkLicense silently (no loader) passing the new active category to verify it
        await checkLicense(false, res.data.activeCategory);
      }
    } catch (err) {
      console.error('Error switching category:', err);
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

  const menuItems = [
    { section: 'Overview', name: 'Dashboard', icon: <LayoutDashboard size={22} />, categories: ['LIVE VIRTUAL', 'OFFLINE', 'ON-CAMPUS', 'HOME TUITION'] },
    { section: 'Overview', name: 'Categories', icon: <Tag size={22} />, categories: ['LIVE VIRTUAL', 'OFFLINE', 'ON-CAMPUS', 'HOME TUITION'] },

    { section: 'Content', name: 'Upload Course', icon: <Upload size={22} />, categories: ['LIVE VIRTUAL', 'OFFLINE', 'ON-CAMPUS', 'HOME TUITION'] },
    { section: 'Content', name: 'My Courses', icon: <BookOpen size={22} />, categories: ['LIVE VIRTUAL', 'OFFLINE', 'ON-CAMPUS', 'HOME TUITION'] },
    { section: 'Content', name: 'Live Classes', icon: <Radio size={22} />, categories: ['LIVE VIRTUAL'] },

    { section: 'Academic', name: 'Students', icon: <Users size={22} />, categories: ['LIVE VIRTUAL', 'OFFLINE', 'ON-CAMPUS', 'HOME TUITION'] },
    { section: 'Academic', name: 'Attendance', icon: <CheckCircle size={22} />, categories: ['LIVE VIRTUAL', 'OFFLINE', 'ON-CAMPUS', 'HOME TUITION'] },
    { section: 'Academic', name: 'Assignments', icon: <FileText size={22} />, categories: ['OFFLINE', 'LIVE VIRTUAL', 'ON-CAMPUS', 'HOME TUITION'] },
    { section: 'Academic', name: 'Quizzes', icon: <HelpCircle size={22} />, categories: ['LIVE VIRTUAL', 'ON-CAMPUS', 'HOME TUITION'] },
    { section: 'Academic', name: 'Reviews', icon: <Star size={22} />, categories: ['LIVE VIRTUAL', 'OFFLINE', 'ON-CAMPUS', 'HOME TUITION'] },
    
    { section: 'Interact', name: 'Messages', icon: <MessageSquare size={22} />, categories: ['LIVE VIRTUAL', 'OFFLINE', 'ON-CAMPUS', 'HOME TUITION'] },
    { section: 'Interact', name: 'Support', icon: <AlertCircle size={22} />, categories: ['LIVE VIRTUAL', 'OFFLINE', 'ON-CAMPUS', 'HOME TUITION'] },
  ];

  const getFilteredMenuItems = () => {
    // filter menu items based on the currently active category
    // only show items that are relevant to the selected category
    return menuItems.filter(item => item.categories.includes(activeCategory));
  };

  const renderContent = () => {
    switch (activeMenu) {
      case 'Dashboard':
        return <Dashboard user={user} activeCategory={activeCategory} />;

      case 'Upload Course':
        return <UploadCourse user={user} editingCourse={editingCourse} activeCategory={activeCategory} onEditComplete={() => { setEditingCourse(null); setActiveMenu('My Courses'); }} />;
      case 'My Courses':
        if (selectedCourseForLectures) {
          return <ManageLectures course={selectedCourseForLectures} onBack={() => setSelectedCourseForLectures(null)} />;
        }
        if (selectedCourseForVideos) {
          return <StudentWatchCourse courseId={selectedCourseForVideos._id} user={user} onBack={() => setSelectedCourseForVideos(null)} />;
        }
        return <MyCourses 
                 activeCategory={activeCategory}
                 onManageLectures={(course) => setSelectedCourseForLectures(course)} 
                 onManageVideos={(course) => setSelectedCourseForVideos(course)}
                 onEditCourse={(course) => { setEditingCourse(course); setActiveMenu('Upload Course'); }} 
                 onUploadClick={() => setActiveMenu('Upload Course')}
               />;
      case 'Live Classes':
        return <LiveClasses activeCategory={activeCategory} />;

      case 'Students':
        return <Students activeCategory={activeCategory} />;
      case 'Attendance':
        return <Attendance user={user} activeCategory={activeCategory} />;
      case 'Assignments':
        return <Assignments user={user} activeCategory={activeCategory} />;
      case 'Quizzes':
        return <Quizzes user={user} activeCategory={activeCategory} />;
      case 'Reviews':
        return <Reviews user={user} activeCategory={activeCategory} />;

      case 'Messages':
        return <Chat user={{ ...user, phone: profileData.phone }} />;
      case 'Support':
        return <Report user={user} />;

      case 'Profile':
        return (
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
                        <div className="w-full h-full flex items-center justify-center text-gray-400 font-bold text-2xl">TA</div>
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
        );
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="flex h-screen bg-[#f8f9fb] overflow-hidden font-sans">
      {/* loader overlay - manipulated via loaderRef, not affecting component state */}
      <div ref={loaderRef} className="fixed inset-0 flex items-center justify-center bg-white bg-opacity-75 z-50" style={{ display: 'none' }}>
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>

      {/* Categories Selection Modal */}
      <CategoriesSelectionModal
        isOpen={showCategoriesModal}
        onClose={() => { setShowCategoriesModal(false); }}
        onCategoryUnlocked={handleCategoryUnlocked}
        unlockedCategories={unlockedCategories}
      />

      {!user ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="text-2xl font-bold text-gray-800 mb-4">Please login first</div>
            <button
              onClick={() => navigate('/login')}
              className="bg-purple-600 text-white px-6 py-3 rounded-lg hover:bg-purple-700"
            >
              Go to Login
            </button>
          </div>
        </div>
      ) : blockStatus.dashboardBlocked ? (
        <div className="fixed inset-0 bg-white/60 backdrop-blur-2xl z-[9999] flex items-center justify-center p-4">
           <div className="bg-white max-w-2xl w-full p-8 md:p-12 rounded-[2rem] md:rounded-[3rem] shadow-2xl border border-red-100 flex flex-col items-center text-center relative overflow-hidden animate-in zoom-in-95 duration-300">
              <div className="absolute top-0 right-0 w-64 h-64 bg-red-100 rounded-full blur-[80px] -mr-32 -mt-32 opacity-50 pointer-events-none"></div>
              
              <div className="relative z-10 w-full flex flex-col items-center">
                 <div className="bg-red-50 w-20 h-20 rounded-3xl flex items-center justify-center mb-8 mx-auto -rotate-6 shadow-sm border border-red-100">
                    <AlertCircle size={40} className="text-red-500 animate-pulse" />
                 </div>
                 
                 <h2 className="text-3xl md:text-5xl font-black italic uppercase text-gray-900 mb-4 tracking-tighter">Dashboard Suspended</h2>
                 <div className="w-20 h-1.5 bg-red-500 mx-auto mb-6 rounded-full opacity-20"></div>
                 
                 <p className="text-gray-500 mb-8 max-w-lg font-medium leading-relaxed">
                    Access Denied. Your instructor account features have been suspended after receiving 10 or more student reports.
                 </p>
                 
                 {blockStatus.unblockAppealStatus === 'pending' ? (
                    <div className="w-full bg-yellow-50 border border-yellow-200 p-6 rounded-2xl text-left">
                       <h3 className="text-lg font-bold text-yellow-800 mb-2 flex items-center gap-2">
                          <Clock size={18} /> Appeal Under Review
                       </h3>
                       <p className="text-yellow-700 text-sm font-medium">Your appeal is being reviewed by the administration. You will be notified of the decision soon.</p>
                    </div>
                 ) : (
                    <form onSubmit={handleAppealSubmit} className="w-full text-left space-y-4">
                       <textarea
                         required
                         rows={5}
                         placeholder="Explain how you will resolve the reported issues..."
                         value={appealText}
                         onChange={(e) => setAppealText(e.target.value)}
                         className="w-full bg-gray-50 border border-gray-200 rounded-2xl p-5 text-sm outline-none focus:ring-2 focus:ring-red-500 transition-all font-medium resize-none shadow-sm"
                       ></textarea>
                       
                       <button type="submit" className="bg-red-600 hover:bg-red-700 text-white font-black uppercase italic tracking-widest py-4 px-10 rounded-2xl shadow-xl transition-all shadow-red-600/20 hover:scale-[1.02] active:scale-95 w-full flex items-center justify-center gap-3">
                          Submit Appeal to Admin
                       </button>
                    </form>
                 )}
                 
                 <div className="mt-8 pt-8 border-t border-gray-100 w-full flex items-center justify-between">
                     <span className="text-xs font-black uppercase tracking-widest text-red-500 animate-pulse">{blockStatus.activeReportsCount}/10 Reports</span>
                     <button 
                       onClick={logout}
                       className="flex items-center gap-2 text-gray-900 font-black uppercase italic tracking-widest text-xs hover:text-red-500 transition-all"
                     >
                       <LogOut size={16} /> Logout Securely
                     </button>
                 </div>
              </div>
           </div>
        </div>
      ) : (
        <>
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
          } flex flex-col z-[70] shadow-xl`}>
            <div className={`flex items-center h-20 transition-all duration-300 ${isSidebarExpanded ? 'justify-start px-8' : 'justify-center px-0'}`}>
              <DashboardLogo isExpanded={isSidebarExpanded} role="teacher" />
            </div>

            {/* Close button for mobile */}
            <button 
              onClick={() => setIsMobileSidebarOpen(false)}
              className="md:hidden absolute top-6 right-4 text-gray-400 hover:text-white"
            >
              <X size={24} />
            </button>

            {/* SIDEBAR TOGGLE BUTTON - CENTER RIGHT, blended with sidebar (Desktop Only) */}
            <button
              onClick={() => setIsSidebarExpanded(!isSidebarExpanded)}
              className="flex absolute -right-4 top-1/2 transform -translate-y-1/2 w-8 h-8 items-center justify-center text-white bg-[#1c1d1f] hover:bg-[#232425] rounded-full transition-colors duration-300 z-50 border border-gray-700"
            >
              {isSidebarExpanded ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
            </button>

            <nav className="flex-1 px-3 mt-4 space-y-1 overflow-y-auto overflow-x-hidden custom-scrollbar pb-10">
              {getFilteredMenuItems().map((item, idx, array) => {
                const showHeader = idx === 0 || array[idx-1].section !== item.section;
                return (
                  <React.Fragment key={item.name}>
                    {showHeader && isSidebarExpanded && (
                       <div className="px-4 pt-6 pb-2 text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 animate-in fade-in duration-500">
                          {item.section}
                       </div>
                    )}
                    <button
                      onClick={() => handleMenuClick(item.name)}
                      className={`flex items-center w-full p-3 rounded-xl transition-all overflow-hidden mb-1 ${
                        isSidebarExpanded ? 'justify-start px-4' : 'justify-center px-0'
                      } ${
                        activeMenu === item.name ? 'bg-purple-600 text-white shadow-xl shadow-purple-900/20' : 'text-gray-400 hover:text-white hover:bg-white/5'
                      }`}
                      title={!isSidebarExpanded ? item.name : ''}
                    >
                      <div className={`flex justify-center transition-transform duration-300 ${activeMenu === item.name ? 'scale-110' : 'group-hover:scale-110'}`}>{item.icon}</div>
                      {isSidebarExpanded && (
                        <span className="ml-4 font-black uppercase italic tracking-widest text-[11px] animate-in fade-in slide-in-from-left-2 whitespace-nowrap">
                          {item.name}
                        </span>
                      )}
                    </button>
                  </React.Fragment>
                );
              })}
            </nav>
            <button
              onClick={logout}
              className={`m-3 p-3 flex items-center text-red-400 hover:text-red-400 hover:bg-[#2d2f31] rounded-lg transition-all border-t border-gray-700 pt-5 overflow-hidden ${
                isSidebarExpanded ? 'justify-start px-4' : 'justify-center px-0'
              }`}
            >
              <div className="flex justify-center">
                <LogOut size={22} />
              </div>
              {isSidebarExpanded && <span className="ml-4 font-medium animate-in fade-in slide-in-from-left-2 whitespace-nowrap">Logout</span>}
            </button>
          </aside>

          {/* --- MAIN CONTENT --- */}
          <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">

             {blockStatus.activeReportsCount > 0 && !blockStatus.dashboardBlocked && (
                <div className="bg-red-50/80 text-red-600 p-3 px-8 font-bold flex flex-col md:flex-row items-start md:items-center justify-between border-b border-red-200 shadow-sm relative z-40 gap-3 md:gap-0">
                    <div className="flex items-center gap-3">
                        <div className="bg-red-100 p-1.5 rounded-lg shrink-0">
                           <AlertCircle size={18} />
                        </div>
                        <span className="text-xs uppercase tracking-widest font-black italic">
                            Warning ({blockStatus.activeReportsCount}/10)
                            <span className="font-medium not-italic ml-2 text-gray-700 tracking-wide text-transform-none">
                                You have {blockStatus.activeReportsCount} active report{blockStatus.activeReportsCount > 1 ? 's' : ''}. Reaching 10 reports will suspend your dashboard. Please review your courses.
                            </span>
                        </span>
                    </div>
                </div>
            )}

            {/* Header */}
            <header className="h-20 md:h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 md:px-8 shadow-sm z-40">
              <div className="flex items-center gap-3">
                <button 
                  onClick={() => setIsMobileSidebarOpen(true)}
                  className="md:hidden p-2 -ml-2 text-gray-600 hover:text-gray-900 focus:outline-none"
                >
                  <Menu size={24} />
                </button>
                <div className="min-w-0">
                  <h1 className="font-black text-gray-900 text-sm md:text-xl uppercase tracking-tighter sm:tracking-widest truncate">Teacher</h1>
                  <p className="hidden sm:block text-[10px] md:text-sm text-gray-500 uppercase tracking-wide truncate">{activeMenu}</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-6 ml-auto">
                {(() => {
                  const catData = unlockedCategories.find(c => c.name === activeCategory);
                  const expiry = catData?.licenseExpiry;
                  if (!expiry) return null;

                  const remaining = new Date(expiry).getTime() - Date.now();
                  const totalDays = Math.floor(remaining / (1000 * 60 * 60 * 24));
                  const urgent = remaining < 24 * 60 * 60 * 1000;         // < 1 day
                  const warning = totalDays < 14;                          // < 2 weeks
                  const ok = !urgent && !warning;

                  const badgeClass = urgent
                    ? 'bg-red-50 border-red-200 text-red-600'
                    : warning
                    ? 'bg-orange-50 border-orange-200 text-orange-600'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-600';

                  const dotClass = urgent
                    ? 'bg-red-500'
                    : warning
                    ? 'bg-orange-500'
                    : 'bg-emerald-500';

                  const labelText = urgent
                    ? 'Expiring Soon!'
                    : warning
                    ? 'License Expires In'
                    : 'License Active';

                  return (
                    <div className={`hidden md:flex items-center gap-2.5 px-4 py-2 rounded-full border text-sm font-semibold transition-all ${badgeClass}`}>
                      <div className={`w-2 h-2 rounded-full animate-pulse ${dotClass}`} />
                      <span className="text-[11px] uppercase tracking-widest font-black opacity-70">{labelText}</span>
                      <span className="font-black text-sm border-l border-current/20 pl-2.5">
                        <CountdownTimer
                          expiry={expiry}
                          onExpire={() => {
                            if (new Date(expiry).getTime() <= Date.now()) {
                              setShowRenewalModal(true);
                            }
                          }}
                        />
                      </span>
                    </div>
                  );
                })()}
                {/* Category Dropdown */}
                {unlockedCategories && unlockedCategories.length > 0 && (
                  <div className="relative" ref={categoryDropdownRef}>
                    <button
                      onClick={() => setIsCategoryDropdownOpen(!isCategoryDropdownOpen)}
                      className="flex items-center space-x-1 md:space-x-2 bg-purple-100 hover:bg-purple-200 text-purple-700 px-3 md:px-4 py-2 rounded-full border border-purple-300 font-semibold text-[10px] md:text-sm transition-colors whitespace-nowrap"
                    >
                      <span className="truncate max-w-[80px] md:max-w-none">{activeCategory}</span>
                      <ChevronDown size={14} className={`shrink-0 transition-transform ${isCategoryDropdownOpen ? 'rotate-180' : ''}`} />
                    </button>

                    {isCategoryDropdownOpen && (
                      <div className="absolute right-[-4rem] sm:right-0 top-12 mt-2 w-64 sm:w-80 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden flex flex-col z-[100] animate-in fade-in slide-in-from-top-2 duration-200 max-h-[70vh] overflow-y-auto">
                        {unlockedCategories.map((cat) => {
                          const isExpired = new Date(cat.licenseExpiry).getTime() <= Date.now();
                          return (
                            <button
                              key={cat.name}
                              disabled={isExpired}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!isExpired) {
                                  handleCategorySwitch(cat.name);
                                }
                              }}
                              className={`px-4 py-3.5 flex items-center justify-between text-sm font-semibold transition-colors border-b border-gray-50 last:border-b-0 gap-6 ${isExpired
                                  ? 'opacity-50 cursor-not-allowed bg-gray-100 text-gray-400'
                                  : activeCategory === cat.name
                                    ? 'bg-purple-50 text-purple-700'
                                    : 'text-gray-700 hover:bg-gray-50'
                                }`}
                            >
                              <span className="truncate max-w-[120px]">{cat.name}</span>
                              <div className="text-[10px] sm:text-xs text-red-500 px-2 py-0.5 bg-red-50 border border-red-100 rounded-full whitespace-nowrap">
                                <CountdownTimer expiry={cat.licenseExpiry} />
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}


                {blockStatus.dashboardBlocked && (
                  <div className="flex items-center gap-2 bg-red-600 rounded-full px-3 py-1.5">
                    <AlertCircle size={14} className="text-white shrink-0" />
                    <span className="text-[10px] font-black text-white uppercase tracking-widest">Suspended</span>
                  </div>
                )}

                <NotificationDropdown />

                <div className="text-right hidden sm:block">
                  <p className="text-sm font-semibold text-gray-800 leading-tight">{user?.name}</p>
                  <p className="text-[10px] text-gray-500 font-medium">{user?.email}</p>
                </div>

                <div className="relative" ref={dropdownRef}>
                  <div
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className="w-10 h-10 rounded-full bg-[#1c1d1f] flex items-center justify-center text-white text-xs font-bold border-2 border-purple-500 shadow-sm cursor-pointer hover:scale-105 transition-transform overflow-hidden"
                  >
                    {profilePicture ? <img src={`http://localhost:5000/uploads/profiles/${profilePicture}`} className="w-full h-full object-cover" alt="Profile" /> : 'TA'}
                  </div>

                  {/* Y-AXIS VERTICAL DROPDOWN */}
                  {isDropdownOpen && (
                    <div className="absolute right-0 top-12 mt-2 w-48 bg-white rounded-xl shadow-2xl border border-gray-100 overflow-hidden flex flex-col z-[100] animate-in fade-in slide-in-from-top-2 duration-200">
                      <button
                        onClick={(e) => { e.stopPropagation(); setActiveMenu('Profile'); setIsDropdownOpen(false); }}
                        className="flex items-center px-4 py-3 hover:bg-gray-50 text-gray-700 text-sm font-semibold transition-colors border-b border-gray-50"
                      >
                        <User size={16} className="mr-3 text-purple-600" /> My Profile
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); logout(); }}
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
            <section className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 bg-[#f8f9fb]">
              <div className="max-w-4xl mx-auto">
                {showRenewalModal ? (
                  <LicenseRenewalModal
                    isOpen={showRenewalModal}
                    onClose={() => { /* hidden anyway */ }}
                    userId={user?.id}
                    activeCategory={activeCategory}
                    unlockedCategories={unlockedCategories}
                    isInline={true}
                  />
                ) : (
                  renderContent()
                )}
              </div>
            </section>
          </main>
        </>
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

export default TeacherDashboard;