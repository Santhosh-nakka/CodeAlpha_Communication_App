import { useState, useEffect, useRef } from 'react';
import { Search, Send, Menu, Phone, Video } from 'lucide-react';
import { GlassPanel } from '../components/ui/GlassPanel';
import { Avatar } from '../components/ui/Avatar';
import { useSocket } from '../contexts/SocketContext';
import { useAuth } from '../contexts/AuthContext';
import { useWebRTC } from '../contexts/WebRTCContext';
import { api } from '../lib/api';

interface DMUser {
  id: number;
  full_name: string;
  is_online: boolean;
  unread: number;
  avatar_url?: string;
}

interface Message {
  id: number;
  content: string;
  sender_id: number;
  receiver_id: number;
  created_at: string;
  sender: {
    id: number;
    full_name: string;
  };
}

export const DirectMessages = () => {
  const [dms, setDms] = useState<DMUser[]>([]);
  const [activeDm, setActiveDm] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { socket } = useSocket();
  const { user } = useAuth();
  const { startCall } = useWebRTC();

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await api.get('/chat/users');
        const fetchedUsers = res.data.map((u: any) => ({ ...u, unread: 0 }));
        setDms(fetchedUsers);
        if (fetchedUsers.length > 0) {
          setActiveDm(fetchedUsers[0].id);
        }
      } catch (e) {
        console.error('Failed to fetch users', e);
      }
    };
    fetchUsers();
  }, []);

  useEffect(() => {
    const fetchMessages = async () => {
      if (!activeDm) return;
      setIsLoadingMessages(true);
      try {
        const res = await api.get(`/chat/dms/${activeDm}/messages`);
        setMessages(res.data);
        
        // Clear unread
        setDms(prev => prev.map(u => u.id === activeDm ? { ...u, unread: 0 } : u));
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      } catch (e) {
        console.error('Failed to fetch DM messages', e);
      } finally {
        setIsLoadingMessages(false);
      }
    };
    fetchMessages();
  }, [activeDm]);

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (msg: Message) => {
      if (
        (msg.sender_id === activeDm && msg.receiver_id === user?.id) ||
        (msg.sender_id === user?.id && msg.receiver_id === activeDm)
      ) {
        setMessages(prev => [...prev, msg]);
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
        socket.emit('message:read', { message_id: msg.id, other_user_id: activeDm });
      } else if (msg.receiver_id === user?.id) {
        setDms(prev => prev.map(u => u.id === msg.sender_id ? { ...u, unread: u.unread + 1 } : u));
      }
    };

    const handleTypingStatus = (data: any) => {
      if (data.user_id === activeDm) {
        setIsTyping(data.is_typing);
      }
    };

    const handlePresenceUpdate = (data: { user_id: number, is_online: boolean }) => {
      setDms(prev => prev.map(u => u.id === data.user_id ? { ...u, is_online: data.is_online } : u));
    };

    socket.on('message:new', handleNewMessage);
    socket.on('typing:status', handleTypingStatus);
    socket.on('presence:update', handlePresenceUpdate);

    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('typing:status', handleTypingStatus);
      socket.off('presence:update', handlePresenceUpdate);
    };
  }, [socket, activeDm, user?.id]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !socket) return;

    socket.emit('message:send', {
      receiver_id: activeDm,
      content: inputValue.trim()
    });
    socket.emit('typing:stop', { receiver_id: activeDm });
    setInputValue('');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
    if (socket) {
      if (e.target.value.length > 0) {
        socket.emit('typing:start', { receiver_id: activeDm });
      } else {
        socket.emit('typing:stop', { receiver_id: activeDm });
      }
    }
  };

  const activeUser = dms.find(d => d.id === activeDm);

  return (
    <div className="flex-1 flex h-full overflow-hidden relative">
      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* DM List Sidebar */}
      <GlassPanel className={`
        absolute md:relative z-50 h-full
        w-72 flex-shrink-0 border-r border-y-0 border-l-0 rounded-none border-white/5 bg-black/20 flex flex-col
        transition-transform duration-300 ease-in-out
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="p-4 border-b border-white/5">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
            <input 
              type="text" 
              placeholder="Find or start a conversation" 
              className="w-full bg-white/5 border border-white/10 rounded-md py-1.5 pl-9 pr-4 text-sm text-white placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-nexus-purple/50 transition-all"
            />
          </div>
        </div>
        
        <div className="flex-1 overflow-y-auto py-2">
          <div className="px-4 mb-2 mt-2">
            <span className="text-xs font-semibold text-white/40 uppercase tracking-wider">Direct Messages</span>
          </div>
          <div className="space-y-0.5 px-2">
            {dms.map(dm => (
              <button
                key={dm.id}
                onClick={() => {
                  setActiveDm(dm.id);
                  setIsMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between p-2 rounded-lg transition-all duration-200 ${
                  activeDm === dm.id ? 'bg-white/10' : 'hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Avatar name={dm.full_name} size="sm" isOnline={dm.is_online} />
                  <span className={`font-medium text-sm ${activeDm === dm.id ? 'text-white' : 'text-white/70'}`}>
                    {dm.full_name}
                  </span>
                </div>
                {dm.unread > 0 && (
                  <span className="bg-nexus-blue text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                    {dm.unread}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </GlassPanel>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-nexus-darker/50 h-[calc(100vh-4rem)]">
        <div className="h-16 flex items-center px-6 border-b border-white/5 bg-black/20 backdrop-blur-md gap-3 justify-between">
          <div className="flex items-center gap-3">
            <button 
              className="md:hidden text-white/50 hover:text-white"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>
            <Avatar name={activeUser?.full_name || 'User'} size="sm" isOnline={activeUser?.is_online} />
            <h3 className="font-semibold text-white">{activeUser?.full_name}</h3>
          </div>
          
          {activeUser && (
            <div className="flex items-center gap-3">
              <button 
                onClick={() => startCall(`dm_${activeDm}`, false)}
                className="p-2 text-white/50 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
                title="Start Voice Call"
              >
                <Phone className="w-5 h-5" />
              </button>
              <button 
                onClick={() => startCall(`dm_${activeDm}`, true)}
                className="p-2 text-white/50 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
                title="Start Video Call"
              >
                <Video className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>
        
        <div className="flex-1 overflow-y-auto p-6 flex flex-col space-y-6">
          {isLoadingMessages ? (
            <div className="flex-1 flex flex-col justify-end space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="flex gap-4 animate-pulse">
                  <div className="w-10 h-10 rounded-full bg-white/10" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-white/10 rounded w-24" />
                    <div className="h-4 bg-white/10 rounded w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
              <Avatar name={activeUser?.full_name || 'User'} size="lg" isOnline={activeUser?.is_online} />
              <div>
                <h2 className="text-2xl font-bold text-white mb-2">{activeUser?.full_name}</h2>
                <p className="text-white/50 max-w-md mx-auto">
                  This is the beginning of your direct message history with {activeUser?.full_name}.
                </p>
              </div>
            </div>
          ) : (
            <>
              {messages.map((msg, idx) => {
                const isMe = msg.sender_id === user?.id;
                const date = new Date(msg.created_at);
                return (
                  <div key={idx} className="flex gap-4">
                    <Avatar name={msg.sender?.full_name || 'User'} isOnline={true} />
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className={`font-medium ${isMe ? 'text-nexus-blue' : 'text-white'}`}>
                          {msg.sender?.full_name || 'User'}
                        </span>
                        <span className="text-xs text-white/40">
                          {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="text-white/80 mt-1">{msg.content}</p>
                    </div>
                  </div>
                );
              })}
            </>
          )}
          <div ref={messagesEndRef} />
        </div>

        {isTyping && (
          <div className="px-6 pb-2 text-xs text-white/50 italic animate-pulse">
            {activeUser?.full_name} is typing...
          </div>
        )}

        <div className="p-4 pt-0">
          <form onSubmit={handleSendMessage} className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 flex items-center gap-3">
            <input 
              type="text" 
              value={inputValue}
              onChange={handleInputChange}
              placeholder={`Message @${activeUser?.full_name || 'User'}`} 
              className="w-full bg-transparent border-none text-white focus:outline-none placeholder-white/30"
            />
            <button type="submit" disabled={!inputValue.trim()} className="text-nexus-blue disabled:opacity-50 hover:text-nexus-neonBlue transition-colors">
              <Send className="w-5 h-5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
