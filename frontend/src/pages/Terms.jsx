import React, { useEffect } from 'react';
import { motion } from 'framer-motion';
import { Scale, Users, CreditCard, ShieldAlert, FileSignature, CheckCircle2 } from 'lucide-react';

const TermSection = ({ title, icon: Icon, children }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.6 }}
    className="mb-12 md:mb-16"
  >
    <div className="flex items-center gap-4 mb-6 pb-4 border-b border-white/5">
      <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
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

const TermsPage = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="min-h-screen bg-[#020202] text-white pt-32 pb-24 px-6 md:px-12 relative overflow-hidden font-outfit">
      
      {/* Background Decorators */}
      <div className="absolute top-0 right-1/4 w-[600px] h-[600px] bg-blue-600/10 blur-[150px] rounded-full pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-[600px] h-[600px] bg-purple-600/10 blur-[150px] rounded-full pointer-events-none" />

      <div className="max-w-4xl mx-auto relative z-10">
        
        {/* Header */}
        <div className="text-center mb-20 space-y-6">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md">
            <Scale size={14} className="text-blue-400" />
            <span className="text-[10px] font-black uppercase tracking-[0.4em] text-white/70">Legal Agreements</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-[1000] tracking-tighter uppercase leading-[0.85] italic">
            Terms & <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-white to-purple-500">Conditions.</span>
          </h1>
          
          <p className="text-gray-500 text-sm md:text-lg font-medium tracking-tight max-w-2xl mx-auto">
            Effective Date: April 2026. Please read these terms carefully before accessing The Net Rider platform.
          </p>
        </div>

        {/* Content Box */}
        <div className="bg-[#0A0A0A] border border-white/5 rounded-[3rem] p-8 md:p-14 shadow-2xl relative">
          
          <div className="absolute top-0 right-0 p-8 opacity-[0.03] pointer-events-none text-white">
             <FileSignature size={200} />
          </div>

          <div className="mb-12">
            <h3 className="text-xl font-bold text-white mb-4">Introduction</h3>
            <p className="text-gray-400 leading-relaxed">
              These Terms and Conditions constitute a legally binding agreement made between you, whether personally or on behalf of an entity ("you"), and <strong>The Net Rider LMS</strong> ("we", "us", or "our"), concerning your access to and use of our Learning Management System ecosystem. By interacting with the platform as a student, instructor, or visitor, you agree to comply with these obligations.
            </p>
          </div>

          <TermSection title="1. Account Definitions & Obligations" icon={Users}>
            <p>Our platform handles distinct user roles, each carrying unique responsibilities:</p>
            <ul className="list-disc pl-6 mt-4 space-y-2">
              <li><strong className="text-white">Students:</strong> Granted an exclusive, non-transferable license to view purchased course content. Sharing account credentials, ripping video streams, or distributing copyrighted materials is strictly prohibited and results in immediate permanent bans.</li>
              <li><strong className="text-white">Instructors:</strong> Subject to a formal approval process. Instructors must maintain active licenses (via category subscriptions) to deploy and monetize courses. Instructors must ensure their content is original, high-quality, and professionally recorded.</li>
            </ul>
          </TermSection>

          <TermSection title="2. Payments, Revenue, and Licenses" icon={CreditCard}>
            <p>We process all financial transactions securely through Stripe. By initiating transactions, you agree to our financial policies:</p>
            <ul className="list-disc pl-6 mt-4 space-y-2">
              <li><strong className="text-white">Instructor Revenue Sharing:</strong> The Net Rider operates on a transparent <strong>60/40 revenue split</strong>. Instructors retain 60% of all generated sales, while 40% goes toward platform maintenance, global marketing, and server distribution.</li>
              <li><strong className="text-white">Instructor Subscriptions:</strong> To maintain an active instructor dashboard, teachers must hold an active license within their specific category (e.g., Live Virtual, Offline, On-Campus). Licenses must be renewed prior to their expiration date to avoid dashboard restrictions.</li>
              <li><strong className="text-white">Purchases & Refunds:</strong> Students who purchase course access receive instant activation. Due to the digital nature of our content, refunds are generally not accommodated unless technical malfunctions permanently prevent access.</li>
            </ul>
          </TermSection>

          <TermSection title="3. Content Ownership & Intellectual Property" icon={CheckCircle2}>
            <p>
              The Net Rider respects intellectual property. <strong className="text-white">Instructors retain 100% ownership</strong> of the videos, assignments, and digital resources they upload. 
            </p>
            <p className="mt-4">
              By uploading content, you grant The Net Rider a global, non-exclusive, royalty-free license to host, distribute, market, and monetize your content strictly on the platform. Instructors can remove their courses by issuing a standard take-down notice, allowing active students to complete their grace period.
            </p>
          </TermSection>

          <TermSection title="4. Moderation & Platform Integrity" icon={ShieldAlert}>
            <p>
              To protect the learning ecosystem, we utilize a <strong>V2 Moderation Engine</strong> and enforce strict quality standards:
            </p>
            <ul className="list-disc pl-6 mt-4 space-y-2">
              <li>Students hold the ability to accurately review and report poor-quality content or professional misconduct.</li>
              <li>If an Instructor accumulates a high discrepancy/violation rate (e.g., severe student reports), their dashboard is <strong>automatically locked</strong> to preserve platform integrity.</li>
              <li>Instructors may submit formal appeals to our Administration. Re-activation is strictly at the Administration's discretion based on compliance resolution.</li>
            </ul>
          </TermSection>

          {/* Contact Us Footer inside Box */}
          <div className="mt-16 pt-8 border-t border-white/5 text-center">
            <h4 className="text-[11px] font-black uppercase tracking-[0.3em] text-gray-500 mb-4">Need Legal clarification?</h4>
            <a href="mailto:info@thenetrider.com" className="text-lg md:text-xl font-bold text-purple-400 hover:text-purple-300 transition-colors italic">
              legal@thenetrider.com
            </a>
          </div>

        </div>
      </div>
    </div>
  );
};

export default TermsPage;
