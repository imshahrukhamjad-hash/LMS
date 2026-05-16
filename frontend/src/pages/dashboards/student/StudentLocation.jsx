import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { MapPin, Save, Navigation, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import LocationPicker from '../../../components/LocationPicker';

const StudentLocation = ({ user }) => {
    const [location, setLocation] = useState(user?.location || { address: '', coordinates: { lat: 24.8607, lng: 67.0011 } });
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');

    // Fetch saved location from backend on mount so it's always up-to-date
    useEffect(() => {
        axios.get('/user/profile')
            .then(res => {
                if (res.data?.location?.address) {
                    setLocation(res.data.location);
                }
            })
            .catch(err => console.error('Error fetching saved location:', err));
    }, []);

    const handleLocationSelect = (data) => {
        setLocation({
            address: data.address,
            coordinates: { lat: data.lat, lng: data.lng }
        });
    };

    const handleSave = async () => {
        setLoading(true);
        setMessage('');
        try {
            await axios.post('/user/update-location', {
                address: location.address,
                lat: location.coordinates.lat,
                lng: location.coordinates.lng
            });
            setMessage('Location saved successfully! Your teacher can now see your location for coordination.');
            setTimeout(() => setMessage(''), 3000);
        } catch (err) {
            console.error('Error saving location:', err);
            setMessage('Error saving location. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-8 pb-12">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-4xl font-black italic uppercase tracking-tighter text-gray-900">My Location</h2>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Set your coordinates for Home Tuition coordination</p>
                </div>
                <div className="bg-purple-600/10 px-4 py-2 rounded-2xl border border-purple-600/20">
                    <span className="text-purple-600 font-black text-sm uppercase italic">Home Tuition Mode</span>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm overflow-hidden p-8">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-3 bg-purple-100 text-purple-600 rounded-2xl">
                                <Navigation size={20} />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900">Select on Map</h3>
                        </div>
                        
                        <LocationPicker 
                            onLocationSelect={handleLocationSelect} 
                            initialLocation={location.coordinates} 
                        />

                        <div className="mt-8 flex justify-end">
                            <button
                                onClick={handleSave}
                                disabled={loading || !location.address}
                                className="bg-purple-600 hover:bg-purple-700 text-white px-10 py-4 rounded-2xl font-black uppercase italic text-xs tracking-widest transition-all shadow-lg shadow-purple-200 flex items-center gap-3 disabled:opacity-50 disabled:grayscale"
                            >
                                {loading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                                {loading ? 'Saving...' : 'Save Location'}
                            </button>
                        </div>

                        {message && (
                            <motion.div 
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className={`mt-4 p-4 rounded-xl text-center text-sm font-bold ${message.includes('Error') ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}
                            >
                                {message}
                            </motion.div>
                        )}
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="bg-[#1c1d1f] rounded-[2.5rem] p-8 text-white relative overflow-hidden">
                        <div className="relative z-10">
                            <h4 className="text-lg font-black italic uppercase tracking-tight mb-4 text-purple-400">Why this matters?</h4>
                            <p className="text-sm text-gray-400 leading-relaxed mb-6 font-medium">
                                For Home Tuition, teachers need your precise location to plan their commute and ensure they can reach you on time.
                            </p>
                            <div className="space-y-4">
                                <div className="flex gap-4 items-start">
                                    <div className="p-2 bg-white/5 rounded-xl border border-white/10 text-purple-400 mt-1">
                                        <MapPin size={16} />
                                    </div>
                                    <div>
                                        <p className="text-xs font-black uppercase tracking-widest text-white">Privacy First</p>
                                        <p className="text-[10px] text-gray-500 font-bold uppercase mt-0.5">Only your enrolled teachers see this.</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-purple-600/20 blur-[80px] rounded-full" />
                    </div>

                    <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-sm p-8">
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 mb-2 ml-1">Current Address</p>
                        <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                             <p className="text-sm text-gray-700 font-black italic leading-snug">
                                {location.address || 'No address selected yet'}
                             </p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default StudentLocation;
