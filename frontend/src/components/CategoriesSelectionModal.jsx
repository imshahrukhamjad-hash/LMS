import React, { useState } from 'react';
import { Lock, Unlock, Zap, PlayCircle, Building2, Home, X, Shield, Crown } from 'lucide-react';
import axios from 'axios';

const PLANS = [
  { id: '3months', label: 'Basic — 3 Months', price: '$5.55', color: 'border-blue-400 bg-blue-50 text-blue-700' },
  { id: '6months', label: 'Pro — 6 Months',   price: '$11.10', color: 'border-purple-400 bg-purple-50 text-purple-700', popular: true },
  { id: '1year',   label: 'Elite — 1 Year',  price: '$22.20', color: 'border-yellow-400 bg-yellow-50 text-yellow-700' },
];

const CategoriesSelectionModal = ({ isOpen, onClose, onCategoryUnlocked, unlockedCategories = [], initialPlan = '6months' }) => {
  const [processingCategories, setProcessingCategories] = useState([]);
  const [isUnlockingAll, setIsUnlockingAll] = useState(false);
  const [error, setError] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(initialPlan);

  React.useEffect(() => {
    if (isOpen) {
      setSelectedPlan(initialPlan || '6months');
    }
  }, [isOpen, initialPlan]);
  // track how many categories have been unlocked during this modal session
  const [sessionUnlockedCount, setSessionUnlockedCount] = useState(0);


  const categories = [
    {
      id: 'LIVE VIRTUAL',
      name: 'LIVE VIRTUAL',
      label: 'Zoom Interactive',
      icon: <Zap size={36} className="text-blue-500" />,
      description: 'Connect live with your teacher through Zoom. Real-time Q&A and screen sharing sessions.',
      features: ['ZOOM INTEGRATION', 'LIVE INTERACTION', 'SESSION RECORDING'],
      color: 'from-blue-500 to-blue-600'
    },
    {
      id: 'OFFLINE',
      name: 'OFFLINE',
      label: 'Recorded Lectures',
      icon: <PlayCircle size={36} className="text-orange-500" />,
      description: 'Access recorded lectures uploaded by teachers through YouTube links anytime.',
      features: ['YOUTUBE PLAYER', '24/7 ACCESS', 'OFFLINE RESOURCES'],
      color: 'from-orange-500 to-orange-600'
    },
    {
      id: 'ON-CAMPUS',
      name: 'ON-CAMPUS',
      label: 'Physical Hub',
      icon: <Building2 size={36} className="text-purple-500" />,
      description: 'Visit the teacher\'s campus to join physical lab sessions and face-to-face coaching.',
      features: ['PHYSICAL LABS', 'DIRECT MENTORING', 'PEER LEARNING'],
      color: 'from-purple-500 to-purple-600'
    },
    {
      id: 'HOME TUITION',
      name: 'HOME TUITION',
      label: 'Personal Tutor',
      icon: <Home size={36} className="text-green-500" />,
      description: 'A professional teacher will visit your home and provide 1-on-1 personalized lectures.',
      features: ['PERSONAL FOCUS', 'HOME VISIT', 'CUSTOM SCHEDULE'],
      color: 'from-green-500 to-green-600'
    }
  ];

  const isUnlocked = (categoryName) => {
    try {
      if (!unlockedCategories) return false;
      if (!Array.isArray(unlockedCategories)) return false;
      if (unlockedCategories.length === 0) return false;
      const cat = unlockedCategories.find(c => c && c.name === categoryName);
      if (!cat) return false;
      // If the category exists but the license is expired, it's considered locked
      return new Date(cat.licenseExpiry).getTime() > Date.now();
    } catch (err) {
      console.error('Error checking if category is unlocked:', err);
      return false;
    }
  };

  const handleUnlockAll = async () => {
    const unlockedNames = unlockedCategories
      .filter(cat => new Date(cat.licenseExpiry).getTime() > Date.now())
      .map(cat => cat.name);
    const categoriesToUnlock = categories
      .map(cat => cat.name)
      .filter(name => !unlockedNames.includes(name));

    if (categoriesToUnlock.length === 0) {
      setError('All categories are already unlocked');
      return;
    }

    try {
      setIsUnlockingAll(true);
      setError(null);
      
      const response = await axios.post('/payment/create-unlock-all-checkout-session', {
        categories: categoriesToUnlock,
        planType: selectedPlan
      });

      if (response.data.url) {
        window.location.href = response.data.url;
      }
    } catch (err) {
      console.error('Failed to create unlock all checkout session:', err);
      const errorMsg = err.response?.data?.error || err.message || 'Failed to create payment session';
      setError(errorMsg);
      setIsUnlockingAll(false);
    }
  };

  const handleUnlock = async (categoryName) => {
    console.log('starting unlock for', categoryName, 'with plan', selectedPlan);
    
    try {
      setProcessingCategories(prev => [...prev, categoryName]);
      setError(null);

      const response = await axios.post('/payment/create-category-checkout-session', {
        categoryName,
        planType: selectedPlan
      });

      if (response.data.url) {
        window.location.href = response.data.url;
      }
    } catch (err) {
      console.error('Failed to create checkout session:', err);
      const errorMsg = err.response?.data?.error || err.message || 'Failed to create payment session';
      setError(errorMsg);
      setProcessingCategories(prev => prev.filter(name => name !== categoryName));
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed top-16 left-0 right-0 bottom-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[85vh] overflow-y-auto">
        {/* Header */}
        <div className="bg-[#1c1d1f] p-6 text-white sticky top-0 z-10 relative">
          <h2 className="text-2xl font-black italic uppercase tracking-tight">Select Your Category</h2>
          <p className="text-gray-400 text-xs mt-1 mb-4">Choose a license plan, then unlock your category to access dashboard features.</p>

          {/* Plan Selector */}
          <div className="flex gap-2 flex-wrap">
            {PLANS.map(plan => (
              <button
                key={plan.id}
                onClick={() => setSelectedPlan(plan.id)}
                className={`relative px-3 py-2 rounded-xl border-2 text-xs font-black uppercase tracking-wide transition-all ${
                  selectedPlan === plan.id
                    ? 'border-white bg-white text-gray-900 shadow-lg scale-105'
                    : 'border-white/20 bg-white/5 text-white/70 hover:border-white/40 hover:bg-white/10'
                }`}
              >
                {plan.popular && selectedPlan !== plan.id && (
                  <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-purple-500 text-white text-[7px] px-1.5 py-0.5 rounded-full whitespace-nowrap">POPULAR</span>
                )}
                {plan.label} · {plan.price}
              </button>
            ))}
          </div>
          <button
            onClick={onClose}
            className="absolute top-4 right-4 group w-10 h-10 flex items-center justify-center rounded-xl bg-white/10 backdrop-blur-sm border border-white/20 text-white/70 hover:text-white hover:bg-red-500/90 hover:border-red-400/50 hover:shadow-[0_0_20px_rgba(239,68,68,0.4)] transition-all duration-300 hover:scale-110 hover:rotate-90"
          >
            <X size={18} strokeWidth={2.5} />
          </button>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 m-4 rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* Categories Grid */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          {categories.map((category) => (
            <div key={category.id} className="bg-gray-50 border border-gray-200 rounded-xl overflow-hidden hover:shadow-lg transition-shadow duration-300">
              {/* Category Header with Icon */}
              <div className={`bg-gradient-to-r ${category.color} p-4 text-white flex flex-col items-center justify-center min-h-[100px]`}>
                {category.icon}
                <h3 className="text-sm font-bold mt-2 text-center text-white uppercase tracking-wide">{category.label}</h3>
              </div>

              {/* Content */}
              <div className="p-4">
                <p className="text-gray-700 text-xs mb-3">{category.description}</p>

                {/* Features List */}
                <div className="space-y-1 mb-4">
                  {category.features.map((feature, idx) => (
                    <div key={idx} className="flex items-center text-xs text-gray-600">
                      <div className="w-1.5 h-1.5 bg-purple-600 rounded-full mr-2"></div>
                      <span className="font-medium uppercase tracking-wide text-[10px]">{feature}</span>
                    </div>
                  ))}
                </div>

                {/* Unlock Button or Status */}
                {isUnlocked(category.name) ? (
                  <button
                    disabled
                    className="w-full py-2 rounded-lg bg-green-100 text-green-700 font-bold flex items-center justify-center space-x-1.5 cursor-default text-sm"
                  >
                    <Unlock size={16} />
                    <span>UNLOCKED</span>
                  </button>
                ) : (
                  <button
                    onClick={() => handleUnlock(category.name)}
                    disabled={processingCategories.includes(category.name) || isUnlockingAll}
                    className="w-full py-2 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold flex items-center justify-center space-x-1.5 transition-colors disabled:bg-gray-400 text-sm"
                  >
                    <Lock size={16} />
                    <span>{processingCategories.includes(category.name) ? 'UNLOCKING...' : `UNLOCK · ${PLANS.find(p => p.id === selectedPlan)?.price}`}</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="bg-gray-50 border-t border-gray-200 p-4 flex justify-between items-center">
          <div className="text-sm font-semibold text-gray-700">
            {(() => {
              const unlockedNames = unlockedCategories
                .filter(cat => new Date(cat.licenseExpiry).getTime() > Date.now())
                .map(cat => cat.name);
              const remainingCount = categories.filter(cat => !unlockedNames.includes(cat.name)).length;
              const planPrice = PLANS.find(p => p.id === selectedPlan);

              return remainingCount > 0 ? (
                <span className="text-purple-600 text-xs font-bold">
                  {remainingCount} remaining · {planPrice?.label} selected
                </span>
              ) : (
                <span className="text-green-600 font-bold text-xs">All categories unlocked! ✓</span>
              );
            })()}
          </div>
          <div className="flex gap-2">
            {(() => {
              const unlockedNames = unlockedCategories
                .filter(cat => new Date(cat.licenseExpiry).getTime() > Date.now())
                .map(cat => cat.name);
              const remainingCount = categories.filter(cat => !unlockedNames.includes(cat.name)).length;
              return remainingCount > 0 && (
                <button
                  onClick={handleUnlockAll}
                  disabled={processingCategories.length > 0 || isUnlockingAll}
                  className="px-6 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white font-bold transition-colors disabled:bg-gray-400 text-sm"
                >
                  {isUnlockingAll ? 'UNLOCKING ALL...' : 'Unlock All'}
                </button>
              );
            })()}
            <button
              onClick={onClose}
              className="px-6 py-2 rounded-lg bg-gray-300 hover:bg-gray-400 text-gray-800 font-bold transition-colors text-sm"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CategoriesSelectionModal;
