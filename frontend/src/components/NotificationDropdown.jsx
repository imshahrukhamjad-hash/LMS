import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Bell, Check, X, Info, AlertCircle, CheckCircle } from 'lucide-react';
import { useSocket } from '../context/SocketContext';

const NotificationDropdown = ({ onNavigate }) => {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const { socket } = useSocket();

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    if (!socket) return;

    socket.on('new_notification', () => {
      console.log('Real-time: New notification received, refreshing list...');
      fetchNotifications();
    });

    return () => {
      socket.off('new_notification');
    };
  }, [socket]);

  const fetchNotifications = async () => {
    try {
      const res = await axios.get('/notification/my');
      setNotifications(res.data);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const markAsRead = async (id) => {
    try {
      await axios.put(`/notification/read/${id}`);
      setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n));
    } catch (err) {
      console.error('Error marking as read:', err);
    }
  };

  const markAllAsRead = async () => {
    try {
      await axios.put('/notification/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (err) {
      console.error('Error formatting notifications:', err);
    }
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)} 
        className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-600 hover:bg-gray-200 transition-colors relative"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold flex items-center justify-center border-2 border-white shadow-sm animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed sm:absolute left-1/2 sm:left-auto sm:right-0 -translate-x-1/2 sm:translate-x-0 top-24 sm:top-12 mt-1 w-[calc(100vw-2rem)] sm:w-[400px] bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden flex flex-col z-[100] animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
            <h3 className="text-sm font-bold text-gray-900 tracking-tight">Notifications</h3>
            {unreadCount > 0 && (
              <button 
                onClick={markAllAsRead} 
                className="text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center gap-1"
              >
                <Check size={14} /> Mark all read
              </button>
            )}
          </div>
          
          <div className="max-h-[400px] overflow-y-auto custom-scrollbar bg-white">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-400">
                 <Bell size={24} className="mx-auto mb-2 opacity-50" />
                 <p className="text-xs font-semibold uppercase tracking-widest">No notifications</p>
              </div>
            ) : (
              <ul className="divide-y divide-gray-50">
                {notifications.map(notif => (
                  <li 
                    key={notif._id} 
                    className={`p-4 transition-colors hover:bg-gray-50 flex gap-3 cursor-pointer ${notif.isRead ? 'opacity-75' : 'bg-blue-50/30'}`}
                    onClick={() => {
                      if (!notif.isRead) markAsRead(notif._id);
                      if (notif.title.includes('Live Class') && onNavigate) {
                        onNavigate('Live Classes');
                        setIsOpen(false);
                      }
                    }}
                  >
                    <div className="flex-shrink-0 mt-1">
                      {notif.type === 'success' ? <CheckCircle size={16} className="text-emerald-500" /> :
                       notif.type === 'warning' ? <AlertCircle size={16} className="text-amber-500" /> :
                       <Info size={16} className="text-blue-500" />}
                    </div>
                    <div>
                      <h4 className={`text-sm tracking-tight ${notif.isRead ? 'font-semibold text-gray-700' : 'font-bold text-gray-900'}`}>{notif.title}</h4>
                      <p className="text-xs text-gray-500 mt-1 line-clamp-2">{notif.message}</p>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mt-2">
                        {new Date(notif.createdAt).toLocaleDateString()} at {new Date(notif.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </p>
                    </div>
                    {!notif.isRead && (
                       <div className="w-2 h-2 rounded-full bg-blue-500 ml-auto flex-shrink-0 mt-2 shadow-sm shadow-blue-200" />
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;
