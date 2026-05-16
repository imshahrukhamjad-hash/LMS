import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Video, BookOpen, Calendar, Clock, CheckCircle, XCircle, ExternalLink, AlertCircle } from 'lucide-react';
import { useSocket } from '../../../context/SocketContext';

const StudentLiveClasses = ({ user }) => {
    const [liveClasses, setLiveClasses] = useState([]);
    const [loading, setLoading] = useState(true);
    const { socket } = useSocket();

    useEffect(() => {
        if (!socket) return;
        
        socket.on('live_class_scheduled', () => {
            console.log('Real-time: New live class scheduled, refreshing list...');
            fetchLiveClasses();
        });

        return () => {
            socket.off('live_class_scheduled');
        };
    }, [socket]);

    useEffect(() => {
        fetchLiveClasses();
    }, []);

    const fetchLiveClasses = async () => {
        try {
            setLoading(true);
            const res = await axios.get('/live-class/student');
            setLiveClasses(res.data);
        } catch (err) {
            console.error('Error fetching live classes:', err);
        } finally {
            setLoading(false);
        }
    };

    const handleJoinClass = (cls) => {
        // Open Zoom in new tab
        if (cls.joinUrl) {
            window.open(cls.joinUrl, '_blank', 'noopener noreferrer');
        }
    };

    const now = new Date();
    const upcoming = liveClasses.filter(c => new Date(c.scheduledAt) > now);
    const past = liveClasses.filter(c => new Date(c.scheduledAt) <= now);

    const ClassCard = ({ cls, isPast }) => {
        const scheduledDate = new Date(cls.scheduledAt);

        return (
            <div className={`bg-white rounded-2xl border border-gray-100 shadow-sm p-6 hover:shadow-md transition-all`}>
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="flex-1 space-y-3">
                        <div className="flex items-center gap-3 flex-wrap">
                            {!isPast && (
                                <span className="bg-purple-50 text-purple-600 text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full border border-purple-100">
                                    Upcoming
                                </span>
                            )}
                        </div>

                        <h3 className="text-xl font-black italic uppercase tracking-tighter text-gray-900">{cls.title}</h3>

                        {cls.description && (
                            <p className="text-sm text-gray-500 leading-relaxed">{cls.description}</p>
                        )}

                        <div className="flex flex-wrap items-center gap-5 text-sm text-gray-500">
                            <span className="flex items-center gap-2 font-bold">
                                <BookOpen size={14} className="text-purple-500" />
                                {cls.course?.title}
                            </span>
                            <span className="flex items-center gap-2 font-bold">
                                <Calendar size={14} className="text-blue-500" />
                                {scheduledDate.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}
                            </span>
                            <span className="flex items-center gap-2 font-bold">
                                <Clock size={14} className="text-green-500" />
                                {scheduledDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-col items-end gap-3">
                        <span className="text-xs font-black text-gray-300 uppercase tracking-widest">{cls.duration} min</span>

                        {cls.joinUrl && !isPast && (
                            <button
                                onClick={() => handleJoinClass(cls)}
                                className={`flex items-center gap-2 font-black uppercase tracking-widest text-xs px-5 py-3 rounded-xl transition-all bg-purple-600 hover:bg-purple-700 text-white shadow-lg shadow-purple-900/20 hover:-translate-y-0.5`}
                            >
                                <ExternalLink size={15} />
                                Join Class
                            </button>
                        )}

                        {!cls.joinUrl && !isPast && (
                            <span className="text-xs text-gray-400 italic">Zoom link pending</span>
                        )}

                        {isPast && (
                            <span className="text-xs font-bold text-gray-400 bg-gray-50 px-3 py-1 rounded-lg">Completed</span>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Header */}
            <div>
                <h2 className="text-4xl font-black italic uppercase tracking-tighter text-gray-900 leading-none">Live Classes</h2>
                <p className="text-gray-500 text-sm mt-3 font-bold uppercase tracking-widest flex items-center gap-2 px-1">
                    <span className="w-2 h-2 bg-purple-500 rounded-full animate-pulse"></span>
                    Join Zoom sessions for enrolled courses
                </p>
            </div>

            {loading ? (
                <div className="text-center py-20 text-gray-400 font-bold uppercase tracking-widest text-sm">Loading classes...</div>
            ) : liveClasses.length === 0 ? (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-20 flex flex-col items-center text-center opacity-40">
                    <Video size={64} strokeWidth={1} className="mb-4 text-gray-400" />
                    <h3 className="text-xl font-black italic uppercase tracking-tighter text-gray-600">No Live Classes Yet</h3>
                    <p className="text-sm text-gray-400 font-bold mt-2">Your teachers haven't scheduled any live classes for your enrolled courses.</p>
                </div>
            ) : (
                <>
                    {upcoming.length > 0 && (
                        <section className="space-y-4">
                            <h3 className="text-xs font-black uppercase tracking-[0.3em] text-gray-400 px-1">Upcoming Sessions · {upcoming.length}</h3>
                            {upcoming.map(cls => <ClassCard key={cls._id} cls={cls} isPast={false} />)}
                        </section>
                    )}

                    {past.length > 0 && (
                        <section className="space-y-4">
                            <h3 className="text-xs font-black uppercase tracking-[0.3em] text-gray-400 mt-4 px-1">Past Sessions · {past.length}</h3>
                            {past.map(cls => (
                                <div key={cls._id} className="opacity-60">
                                    <ClassCard cls={cls} isPast={true} />
                                </div>
                            ))}
                        </section>
                    )}
                </>
            )}
        </div>
    );
};

export default StudentLiveClasses;
