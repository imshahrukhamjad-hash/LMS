import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Lock, Database, Mail, UserCheck, AlertTriangle } from 'lucide-react';

const PolicySection = ({ title, icon: Icon, children }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.6 }}
    className="mb-12 md:mb-16"
  >
    <div className="flex items-center gap-4 mb-6 pb-4 border-b border-white/5">
      <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl text-purple-400">
        <Icon size={24} strokeWidth={2} />
      </div>
      <h2 className="text-2xl md:text-3xl font-black italic uppercase tracking-tighter text-white">
        {title}
      </h2>
    </div>
    <div className="space-y-4 text-gray-400 text-sm md:text-base leading-relaxed">
      {children}
    </div>
  </motion.div>
);

const PrivacyPolicy = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-[#020202] text-white pt-32 pb-24 px-6 md:px-12 relative overflow-hidden font-outfit">
      
      {/* Background Decorators */}
      <div className="absolute top-0 left-1/4 w-[600px] h-[600px] bg-purple-600/10 blur-[150px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 right-1/4 w-[600px] h-[600px] bg-blue-600/10 blur-[150px] rounded-full pointer-events-none" />

      <div className="max-w-4xl mx-auto relative z-10">
        
        {/* Header */}
        <div className="text-center mb-20 space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md">
            <ShieldCheck size={14} className="text-purple-400" />
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white/70">Legal & Security</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-[1000] tracking-tighter uppercase leading-[0.85] italic">
            Privacy <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-white to-blue-500">Policy.</span>
          </h1>
          
          <p className="text-gray-500 text-sm md:text-lg font-medium tracking-tight max-w-2xl mx-auto">
            Effective Date: April 2026. This document governs the privacy protocols for The Net Rider LMS platform.
          </p>
        </div>

        {/* Content Box */}
        <div className="bg-[#0A0A0A] border border-white/5 rounded-[3rem] p-8 md:p-14 shadow-2xl relative">
          
          <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
             <Lock size={120} />
          </div>

          <div className="mb-12">
            <h3 className="text-xl font-bold text-white mb-4">Introduction</h3>
            <p className="text-gray-400 leading-relaxed">
              Welcome to <strong>The Net Rider</strong>, an AI-based Learning Management System developed as a Software House project. We respect your privacy and are deeply committed to protecting your personal data. This Privacy Policy details the types of information we collect, how we use it, and your rights concerning your personal data.
            </p>
          </div>

          <PolicySection title="1. Information We Collect" icon={Database}>
            <p>We strictly limit data collection to what is necessary for providing a seamless learning experience.</p>
            <ul className="list-disc pl-6 mt-4 space-y-2">
              <li><strong className="text-gray-200">Google OAuth Users:</strong> When you log in or register using Google, we collect your <strong>Name, Email Address</strong>, and <strong>Profile Picture</strong> directly from your Google Account. We do not have access to your Google password.</li>
              <li><strong className="text-gray-200">Manual Registration:</strong> If you choose to register manually, we require your Name, Email Address, and a secure password (stored encrypted utilizing strong cryptographic hashing).</li>
            </ul>
          </PolicySection>

          <PolicySection title="2. Purpose of Data Collection" icon={UserCheck}>
            <p>The information we collect is exclusively used to power the internal functionalities of the LMS:</p>
            <ul className="list-disc pl-6 mt-4 space-y-2">
              <li><strong>Authentication & Authorization:</strong> Creating and managing secure user profiles (Student/Instructor).</li>
              <li><strong>Academic Tracking:</strong> Recording course enrollments, progress markers, assignments, and issuing official digital certificates.</li>
              <li><strong>Communication:</strong> Dispatching essential account-related notifications, such as Password Reset OTPs and critical enrollment updates.</li>
            </ul>
          </PolicySection>

          <PolicySection title="3. Data Sharing & Third Parties" icon={AlertTriangle}>
            <p>
              Your trust is our priority. <strong className="text-white">We do NOT sell, lease, or monetize your personal data to any third-party advertisers or data brokers under any circumstances.</strong>
            </p>
            <p className="mt-4">
              Data is strictly confined to internal LMS operations. However, we may share minimal data with secure, trusted infrastructure partners strictly for functional purposes (such as sending automated emails via secure SMTP relays or processing transactions via secure payment gateways like Stripe).
            </p>
          </PolicySection>

          <PolicySection title="4. Cookies and Session Management" icon={Lock}>
            <p>
              The Net Rider platform relies on strictly essential cookies to maintain secure sessions. We utilize robust <strong>JSON Web Tokens (JWT)</strong> deposited in HTTP-only, secure cookies to recognize you across page loads and keep your dashboard authenticated. 
            </p>
            <p className="mt-4">
              We do not utilize invasive tracking cookies or analytical pixels without your explicit consent.
            </p>
          </PolicySection>

          <PolicySection title="5. Data Retention & User Rights" icon={Mail}>
            <p>
              Your data belongs to you. You maintain full rights to access, update, or permanently delete your information at any time.
            </p>
            <ul className="list-disc pl-6 mt-4 space-y-2">
              <li><strong>Account Deletion:</strong> You can request complete erasure of your account and associated learning data. Once verified, this action permanently purges your name, email, encrypt keys, and history from our active databases.</li>
            </ul>
          </PolicySection>

          {/* Contact Us Footer inside Box */}
          <div className="mt-16 pt-8 border-t border-white/5 text-center">
            <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-gray-500 mb-4">Questions regarding this policy?</h4>
            <a href="mailto:info@thenetrider.com" className="text-lg md:text-xl font-bold text-blue-400 hover:text-blue-300 transition-colors italic">
              info@thenetrider.com
            </a>
          </div>

        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
