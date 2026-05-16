import React, { useState, useEffect, useRef, useContext } from 'react';
import gsap from 'gsap';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import AuthContext from '../context/AuthContext';

const Navbar = () => {
  const { user, logout, isFocused } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  
  const [activeTab, setActiveTab] = useState(
    location.pathname === '/login' ? 'login' : 'register'
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navRef = useRef(null);
  const logoRef = useRef(null);
  const itemsRef = useRef([]);
  const authRef = useRef(null);
  const activeBgRef = useRef(null);
  const loginRef = useRef(null);
  const registerRef = useRef(null);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  useEffect(() => {
    const tl = gsap.timeline();
    tl.fromTo(navRef.current, { y: -100, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: "expo.out" })
      .fromTo(logoRef.current, { opacity: 0, x: -20 }, { opacity: 1, x: 0, duration: 0.5 }, "-=0.5")
      .fromTo(itemsRef.current, { opacity: 0, y: 15 }, { opacity: 1, y: 0, duration: 0.6, stagger: 0.1, ease: "power3.out" }, "-=0.3")
      .fromTo(authRef.current, { opacity: 0, scale: 0.9 }, { opacity: 1, scale: 1, duration: 0.5 }, "-=0.4");
  }, []);

  useEffect(() => {
    if (!user) {
      const target = activeTab === 'login' ? loginRef.current : registerRef.current;
      if (target && activeBgRef.current) {
        gsap.to(activeBgRef.current, {
          x: target.offsetLeft,
          width: target.offsetWidth,
          duration: 0.5,
          ease: "elastic.out(1, 0.8)",
        });
      }
    }
  }, [activeTab, user]);

  useEffect(() => {
    if (!user) {
      if (location.pathname === '/login') setActiveTab('login');
      if (location.pathname === '/register') setActiveTab('register');
    }
  }, [location.pathname, user]);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  // FIXED THIS FUNCTION
  const getPath = (item) => {
    switch (item) {
      case 'Home': return '/';
      case 'Courses': return '/courses';
      case 'How It Works': return '/how-it-works';
      case 'Become a Teacher': return '/become-teacher'; // Lowercase & Hyphen
      case 'Pricing Plans': return '/pricing';
      case 'Contact': return '/contact';
      default: return '#';
    }
  };

  const dashboardPath = user ? (user.role === 'student' ? '/student/dashboard' : user.role === 'teacher' ? '/teacher/dashboard' : '/admin/dashboard') : null;

  return (
    <div className={`fixed top-5 left-0 right-0 z-[9999] flex justify-center px-5 font-outfit antialiased transition-all duration-1000 ease-in-out ${isFocused ? 'blur-md opacity-40 scale-95 pointer-events-none' : 'blur-none opacity-100 scale-100'}`}>
      <nav 
        ref={navRef} 
        className="w-full max-w-7xl bg-white/5 backdrop-blur-xl border border-white/10 rounded-full flex justify-between items-center py-3 pl-8 pr-3 transition-all duration-300 hover:border-white/20 shadow-2xl"
      >
        
        <Link to="/" ref={logoRef} className="flex items-center gap-3 hover:opacity-90 transition-opacity">
          <img src="/netrider-navbar-logo.png" alt="NetRider Logo" className="h-10 w-auto object-contain drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]" />
          <div className="hidden sm:flex flex-col items-start leading-[0.8] -mt-1">
            <span className="text-xl font-black text-white tracking-tighter italic">NetRider</span>
            <span className="text-[9px] font-black text-blue-400 uppercase tracking-[0.2em] ml-0.5">LMS Platform</span>
          </div>
        </Link>

        <ul className="hidden lg:flex items-center gap-10">
          {['Home', 'How It Works', 'Courses', 'Become a Teacher', 'Pricing Plans', 'Contact'].map((item, index) => (
            <li key={item} ref={el => itemsRef.current[index] = el} className="relative group">
              <Link 
                to={getPath(item)} 
                className={`relative text-[14.5px] font-medium tracking-wide transition-all duration-300 ${
                  location.pathname === getPath(item) ? 'text-blue-400' : 'text-white/80 hover:text-white'
                }`}
              >
                {item}
                <span className={`absolute -bottom-1.5 left-0 h-[2px] bg-gradient-to-r from-blue-400 to-purple-500 transition-all duration-300 shadow-[0_0_8px_rgba(96,165,250,0.6)] ${
                  location.pathname === getPath(item) ? 'w-full' : 'w-0 group-hover:w-full'
                }`}></span>
              </Link>

              {item === 'Courses' && (
                <div className="absolute top-[calc(100%+10px)] left-1/2 -translate-x-1/2 w-48 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-300 transform group-hover:translate-y-2 z-50">
                  <div className="bg-[#0A0A0A]/90 backdrop-blur-2xl border border-white/10 rounded-2xl p-2 shadow-2xl">
                    {[
                      { name: 'Live Virtual', path: '/category/live-virtual' },
                      { name: 'Offline', path: '/category/offline' },
                      { name: 'On-Campus', path: '/category/on-campus' },
                      { name: 'Home Tuition', path: '/category/home-tuition' }
                    ].map((cat) => (
                      <Link
                        key={cat.name}
                        to={cat.path}
                        className="block px-4 py-2.5 text-[13px] font-medium text-white/70 hover:text-white hover:bg-white/5 rounded-xl transition-all"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>

        {/* Desktop Auth/User Tabs */}
        <div className="hidden lg:block">
          {user ? (
            <div className="relative flex items-center p-1 bg-white/10 rounded-full border border-white/10 backdrop-blur-md">
              <Link to={dashboardPath} className="relative z-10 px-8 py-2.5 text-[13px] font-bold uppercase tracking-[0.1em] text-white">
                Dashboard
              </Link>
              <button onClick={handleLogout} className="relative z-10 px-8 py-2.5 text-[13px] font-bold uppercase tracking-[0.1em] text-white/60 hover:text-white">
                Logout
              </button>
            </div>
          ) : (
            <div ref={authRef} className="relative flex items-center p-1 bg-white/10 rounded-full border border-white/10 backdrop-blur-md">
              <div ref={activeBgRef} className="absolute h-[85%] top-[7.5%] left-0 bg-gradient-to-r from-[#4481eb] via-[#7367f0] to-[#9b6cf3] rounded-full shadow-[0_0_20px_rgba(115,103,240,0.5)] z-0 pointer-events-none" />
              <Link to="/login" ref={loginRef} onClick={() => setActiveTab('login')} className={`relative z-10 px-8 py-2.5 text-[13px] font-bold uppercase tracking-[0.1em] ${activeTab === 'login' ? 'text-white' : 'text-white/60 hover:text-white'}`}>
                Login
              </Link>
              <Link to="/register" ref={registerRef} onClick={() => setActiveTab('register')} className={`relative z-10 px-8 py-2.5 text-[13px] font-bold uppercase tracking-[0.1em] ${activeTab === 'register' ? 'text-white' : 'text-white/60 hover:text-white'}`}>
                Register
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu Toggle Button */}
        <button 
          className="lg:hidden text-white/80 hover:text-white focus:outline-none p-2"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
        >
          {isMobileMenuOpen ? <X size={28} /> : <Menu size={28} />}
        </button>
      </nav>

      {/* Mobile Menu Dropdown */}
      {isMobileMenuOpen && (
        <div className="absolute top-[calc(100%+15px)] left-5 right-5 lg:hidden bg-[#0a0a0a]/95 backdrop-blur-3xl border border-white/10 rounded-3xl p-6 shadow-[0_20px_50px_rgba(0,0,0,0.5)] overflow-hidden">
          <ul className="flex flex-col gap-5 text-center">
            {['Home', 'How It Works', 'Courses', 'Become a Teacher', 'Pricing Plans', 'Contact'].map((item) => (
              <li key={item}>
                <Link 
                  to={getPath(item)} 
                  className={`text-[15px] font-bold uppercase tracking-[0.15em] transition-all block ${
                    location.pathname === getPath(item) ? 'text-blue-400' : 'text-white/70 hover:text-white'
                  }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {item}
                </Link>
              </li>
            ))}
          </ul>
          
          <div className="mt-8 border-t border-white/10 pt-8 flex flex-col gap-4">
            {user ? (
              <>
                <Link 
                  to={dashboardPath} 
                  className="w-full py-3.5 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl text-center text-white text-[13px] font-black uppercase tracking-[0.15em] shadow-lg"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Dashboard
                </Link>
                <button 
                  onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }} 
                  className="w-full py-3.5 bg-white/5 border border-white/10 rounded-xl text-center text-white/70 hover:text-white text-[13px] font-black uppercase tracking-[0.15em] transition-colors"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link 
                  to="/login" 
                  className="w-full py-3.5 bg-gradient-to-r from-[#4481eb] to-[#7367f0] rounded-xl text-center text-white text-[13px] font-black uppercase tracking-[0.15em] shadow-[0_0_15px_rgba(68,129,235,0.4)]"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Login
                </Link>
                <Link 
                  to="/register" 
                  className="w-full py-3.5 bg-white/5 border border-white/10 rounded-xl text-center text-white/70 hover:text-white text-[13px] font-black uppercase tracking-[0.15em] transition-colors"
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Navbar;