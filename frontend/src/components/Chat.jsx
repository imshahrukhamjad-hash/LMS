import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { Send, User, MapPin, Phone, Home, Loader2, Navigation, Check, CheckCheck, Plus, Search, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useSocket } from '../context/SocketContext';

const Chat = ({ user }) => {
  const [conversations, setConversations] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showContacts, setShowContacts] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [contactSearch, setContactSearch] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    fetchConversations();
  }, []);

  useEffect(() => {
    if (selectedChat) {
      fetchMessages(selectedChat.user._id);
    }
  }, [selectedChat]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const { socket } = useSocket();

  useEffect(() => {
    if (!socket) return;
    
    const handleNewMessage = (message) => {
       fetchConversations(); // Update sidebar with new message and unread count
       
       // If currently chatting with the sender, fetch messages to mark as read and display
       if (selectedChat && selectedChat.user._id === message.sender) {
          fetchMessages(selectedChat.user._id);
       }
    };

    socket.on('new_message', handleNewMessage);

    return () => {
       socket.off('new_message', handleNewMessage);
    };
  }, [socket, selectedChat]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchConversations = async () => {
    try {
      const res = await axios.get('/chat/conversations');
      setConversations(res.data);
      setLoading(false);
    } catch (err) {
      console.error('Error fetching conversations:', err);
    }
  };

  const fetchContacts = async () => {
    try {
      const res = await axios.get('/chat/contacts');
      setContacts(res.data);
      setShowContacts(true);
    } catch (err) {
      console.error('Error fetching contacts:', err);
    }
  };

  const fetchMessages = async (userId) => {
    try {
      const res = await axios.get(`/chat/messages/${userId}`);
      setMessages(res.data);
    } catch (err) {
      console.error('Error fetching messages:', err);
    }
  };

  const handleSendMessage = async (e, customContent) => {
    if (e) e.preventDefault();
    const content = customContent || newMessage;
    if (!content.trim() || !selectedChat) return;

    setSending(true);
    try {
      const res = await axios.post('/chat/send', {
        receiverId: selectedChat.user._id,
        content
      });
      setMessages([...messages, res.data]);
      setNewMessage('');
      fetchConversations(); // Update last message in sidebar
    } catch (err) {
      console.error('Error sending message:', err);
    } finally {
      setSending(false);
    }
  };

  const startNewChat = (contact) => {
    // Check if conversation already exists
    const existing = conversations.find(c => c.user._id === contact._id);
    if (existing) {
      setSelectedChat(existing);
    } else {
      setSelectedChat({ user: contact, lastMessage: null, unreadCount: 0 });
      setMessages([]); // Clear messages for new chat
    }
    setShowContacts(false);
  };

  const shareLiveLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }

    setSending(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const mapsUrl = `https://www.google.com/maps?q=${latitude},${longitude}`;
        handleSendMessage(null, `📍 LIVE LOCATION:\nView on Google Maps: ${mapsUrl}\n(Lat: ${latitude.toFixed(6)}, Lng: ${longitude.toFixed(6)})`);
        setSending(false);
      },
      (error) => {
        console.error("Error getting location:", error);
        alert("Unable to retrieve your location. Please ensure location permissions are granted.");
        setSending(false);
      }
    );
  };

  const shareContact = () => {
    if (user?.phone) {
       handleSendMessage(null, `📞 MY CONTACT:\n${user.phone}`);
    } else {
       alert("Please update your phone number in Profile.");
    }
  };

  if (loading) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <Loader2 className="animate-spin text-purple-600" size={40} />
      </div>
    );
  }

  return (
    <div className="flex bg-white rounded-[3rem] shadow-xl border border-gray-100 overflow-hidden h-[75vh]">
      {/* --- SIDEBAR: CONVERSATIONS --- */}
      <div className="w-1/3 border-r border-gray-100 flex flex-col bg-gray-50/50 relative">
        <div className="p-8 border-b border-gray-100 bg-white flex items-center justify-between">
          <div>
            <h3 className="text-xl font-black italic uppercase tracking-tighter text-gray-900">Conversations</h3>
            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mt-1">Chat system active</p>
          </div>
          <button 
            onClick={fetchContacts}
            className="p-3 bg-purple-600 text-white rounded-2xl hover:bg-purple-700 transition-all shadow-lg hover:rotate-90 duration-500"
            title="Start New Chat"
          >
            <Plus size={18} />
          </button>
        </div>

        {/* --- CONTACTS MODAL OVERLAY IN SIDEBAR --- */}
        <AnimatePresence>
          {showContacts && (
            <motion.div 
              initial={{ opacity: 0, x: -100 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -100 }}
              className="absolute inset-0 bg-white z-20 flex flex-col"
            >
              <div className="p-6 border-b border-gray-100 flex items-center justify-between">
                <h4 className="font-bold text-gray-900 uppercase text-xs tracking-widest">Select Contact</h4>
                <button onClick={() => setShowContacts(false)} className="text-gray-400 hover:text-red-500 transition-colors"><X size={18} /></button>
              </div>
              <div className="p-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
                  <input
                    type="text"
                    placeholder="Search by name..."
                    value={contactSearch}
                    onChange={(e) => setContactSearch(e.target.value)}
                    className="w-full bg-gray-50 border border-gray-100 rounded-xl py-2 pl-10 pr-4 text-xs font-medium focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>
              <div className="flex-1 overflow-y-auto">
                {contacts.filter(c => c.name.toLowerCase().includes(contactSearch.toLowerCase())).map((contact) => (
                  <button
                    key={contact._id}
                    onClick={() => startNewChat(contact)}
                    className="w-full p-6 flex items-center gap-4 hover:bg-purple-50 transition-colors border-b border-gray-50"
                  >
                    <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600 font-bold overflow-hidden">
                       {contact.profilePicture ? (
                          <img src={`http://localhost:5000/uploads/profiles/${contact.profilePicture}`} alt="p" className="w-full h-full object-cover" />
                       ) : contact.name.charAt(0)}
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-gray-900 text-sm">{contact.name}</p>
                      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{contact.role}</p>
                    </div>
                  </button>
                ))}
                {contacts.length === 0 && (
                   <div className="p-12 text-center text-gray-400">
                      <p className="text-xs font-bold uppercase tracking-widest">No available contacts found</p>
                      <p className="text-[9px] mt-2 italic">You can talk to people enrolled in your courses.</p>
                   </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {conversations.length === 0 ? (
            <div className="p-12 text-center text-gray-400">
               <User className="mx-auto opacity-20 mb-4" size={40} />
               <p className="text-xs font-bold uppercase tracking-widest">No existing chats</p>
               <button onClick={fetchContacts} className="mt-4 text-purple-600 font-black text-[10px] uppercase tracking-widest hover:underline decoration-2">Find Contacts →</button>
            </div>
          ) : (
            conversations.map((conv) => (
              <button
                key={conv.user._id}
                onClick={() => setSelectedChat(conv)}
                className={`w-full p-6 flex items-start gap-4 transition-all border-b border-gray-50 hover:bg-white relative ${selectedChat?.user._id === conv.user._id ? 'bg-white' : ''}`}
              >
                {selectedChat?.user._id === conv.user._id && (
                  <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-purple-600 rounded-r-full" />
                )}
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center text-gray-500 font-black text-lg shadow-inner shrink-0 overflow-hidden border border-white">
                  {conv.user.profilePicture ? (
                     <img src={`http://localhost:5000/uploads/profiles/${conv.user.profilePicture}`} alt="p" className="w-full h-full object-cover" />
                  ) : (
                    conv.user.name.charAt(0)
                  )}
                </div>
                <div className="flex-1 text-left overflow-hidden">
                  <div className="flex justify-between items-center mb-1">
                    <h4 className="font-bold text-gray-900 truncate">{conv.user.name}</h4>
                    {conv.unreadCount > 0 && (
                      <span className="bg-purple-600 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full min-w-[18px] text-center">{conv.unreadCount}</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 truncate font-medium italic">
                    {conv.lastMessage?.content || 'New conversation'}
                  </p>
                </div>
              </button>
            ))
          )}
        </div>
      </div>

      {/* --- MAIN CHAT WINDOW --- */}
      <div className="flex-1 flex flex-col bg-white">
        {selectedChat ? (
          <>
            {/* Header */}
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center text-purple-600 font-bold overflow-hidden shadow-inner">
                   {selectedChat.user.profilePicture ? (
                      <img src={`http://localhost:5000/uploads/profiles/${selectedChat.user.profilePicture}`} alt="p" className="w-full h-full object-cover" />
                   ) : (
                    selectedChat.user.name.charAt(0)
                   )}
                </div>
                <div>
                  <h4 className="font-black text-gray-900 leading-none">{selectedChat.user.name}</h4>
                  <span className="text-[10px] font-black uppercase text-purple-500 tracking-widest">{selectedChat.user.role}</span>
                </div>
              </div>
              <div className="flex gap-2">
                 <button className="p-3 text-gray-400 hover:text-purple-600 hover:bg-purple-50 rounded-xl transition-all"><Navigation size={18} /></button>
              </div>
            </div>

            {/* Messages Area */}
            <div className="flex-1 overflow-y-auto p-8 space-y-6 bg-gray-50/30 custom-scrollbar">
              {messages.length === 0 ? (
                 <div className="flex flex-col items-center justify-center h-full opacity-30 grayscale italic text-gray-500 text-sm font-medium">
                    No messages in this chat yet.
                 </div>
              ) : messages.map((msg) => {
                const isMine = msg.sender === user._id;
                return (
                  <div key={msg._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[70%] group`}>
                       <div className={`p-5 rounded-[2rem] text-sm font-medium shadow-sm relative ${
                         isMine 
                         ? 'bg-[#1c1d1f] text-white rounded-tr-none' 
                         : 'bg-white text-gray-800 border border-gray-100 rounded-tl-none'
                       }`}>
                         <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                         <div className={`flex items-center gap-1.5 mt-2 justify-end opacity-50 text-[9px] font-bold uppercase ${isMine ? 'text-gray-400' : 'text-gray-400'}`}>
                           {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                           {isMine && (msg.isRead ? <CheckCheck size={12} className="text-purple-400" /> : <Check size={12} />)}
                         </div>
                       </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Share Actions */}
            <div className="px-8 py-3 border-t border-gray-100 bg-gray-50 flex gap-3">
               <button onClick={shareLiveLocation} className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 hover:rotate-3 hover:border-purple-600 rounded-xl text-[10px] font-black uppercase tracking-widest text-gray-600 hover:text-purple-600 transition-all shadow-sm group/loc">
                 <Navigation size={12} className="group-hover/loc:animate-pulse" /> Share Live Location
               </button>
               <button onClick={shareContact} className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 hover:border-purple-500 rounded-xl text-[10px] font-black uppercase tracking-widest text-gray-600 hover:text-purple-600 transition-all shadow-sm">
                 <Phone size={12} /> Share Contact
               </button>
            </div>

            {/* Input Area */}
            <form onSubmit={handleSendMessage} className="p-6 bg-white border-t border-gray-100 flex gap-4">
              <input
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type your message here..."
                className="flex-1 bg-gray-50 border border-gray-100 rounded-2xl px-6 py-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-purple-500/10 focus:border-purple-500 transition-all"
              />
              <button
                type="submit"
                disabled={sending || !newMessage.trim()}
                className="bg-purple-600 hover:bg-purple-700 text-white p-4 px-6 rounded-2xl shadow-lg transition-all active:scale-95 disabled:opacity-50"
              >
                {sending ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center bg-gray-50/20">
             <div className="w-24 h-24 bg-purple-50 rounded-full flex items-center justify-center text-purple-200 mb-6">
                <Send size={48} />
             </div>
             <h3 className="text-2xl font-black italic uppercase tracking-tighter text-gray-900">Your Messages</h3>
             <p className="text-gray-400 max-w-sm mt-2 font-medium">Select a conversation or click the (+) button to search for Teachers/Students and start a chat.</p>
             <button onClick={fetchContacts} className="mt-8 bg-purple-600 text-white px-8 py-3 rounded-2xl font-black uppercase text-xs tracking-widest shadow-lg shadow-purple-100 hover:scale-105 active:scale-95 transition-all">Start New Conversation</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;
