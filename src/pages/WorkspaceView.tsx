import { useState, useEffect, useRef } from 'react';
import { Hash, Plus, Settings, Users, Send, Menu, Phone, Video } from 'lucide-react';
import { GlassPanel } from '../components/ui/GlassPanel';
import { Avatar } from '../components/ui/Avatar';
import { useSocket } from '../contexts/SocketContext';
import { useAuth } from '../contexts/AuthContext';
import { useWebRTC } from '../contexts/WebRTCContext';
import { api } from '../lib/api';

interface Channel {
  id: number;
  name: string;
  type: string;
  unread: number;
}

interface Message {
  id: number;
  channel_id?: number;
  content: string;
  sender_id: number;
  created_at: string;
  sender: {
    id: number;
    full_name: string;
    avatar_url?: string;
  };
}

export const WorkspaceView = () => {
  const [channels, setChannels] = useState<Channel[]>([]);
  const [activeChannel, setActiveChannel] = useState<number | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState<Record<number, boolean>>({});
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { socket } = useSocket();
  const { user } = useAuth();
  const { startCall } = useWebRTC();

  // Fetch channels
  useEffect(() => {
    const fetchChannels = async () => {
      try {
        const res = await api.get('/chat/channels');
        const fetchedChannels = res.data.map((c: any) => ({ ...c, unread: 0 }));
        setChannels(fetchedChannels);
        if (fetchedChannels.length > 0) {
          setActiveChannel(fetchedChannels[0].id);
        }
      } catch (e) {
        console.error('Failed to fetch channels', e);
      }
    };
    fetchChannels();
  }, []);

  // Fetch messages
  useEffect(() => {
    const fetchMessages = async () => {
      if (!activeChannel) return;
      setIsLoadingMessages(true);
      try {
        const res = await api.get(`/chat/channels/${activeChannel}/messages`);
        setMessages(res.data);
        
        // Clear unread for active channel
        setChannels(prev => prev.map(c => c.id === activeChannel ? { ...c, unread: 0 } : c));
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
      } catch (e) {
        console.error('Failed to fetch messages', e);
      } finally {
        setIsLoadingMessages(false);
      }
    };
    fetchMessages();
  }, [activeChannel]);

  // Socket listeners
  useEffect(() => {
    if (!socket) return;

    socket.emit('channel:join', { channel_id: activeChannel });

    const handleNewMessage = (msg: Message) => {
      if (msg.channel_id === activeChannel) {
        setMessages(prev => [...prev, msg]);
        setTimeout(() => messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }), 100);
        
        // Notify backend we read it (if read receipts are needed)
        socket.emit('message:read', { message_id: msg.id, channel_id: activeChannel });
      } else if (msg.channel_id) {
        setChannels(prev => prev.map(c => c.id === msg.channel_id ? { ...c, unread: c.unread + 1 } : c));
      }
    };

    const handleTypingStatus = (data: any) => {
      if (data.channel_id === activeChannel) {
        setIsTyping(prev => ({ ...prev, [data.user_id]: data.is_typing }));
      }
    };

    socket.on('message:new', handleNewMessage);
    socket.on('typing:status', handleTypingStatus);

    return () => {
      socket.emit('channel:leave', { channel_id: activeChannel });
      socket.off('message:new', handleNewMessage);
      socket.off('typing:status', handleTypingStatus);
    };
  }, [socket, activeChannel]);

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || !socket) return;

    socket.emit('message:send', {
      channel_id: activeChannel,
      content: inputValue.trim()
    });
    socket.emit('typing:stop', { channel_id: activeChannel });
    setInputValue('');
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
    if (socket) {
      if (e.target.value.length > 0) {
        socket.emit('typing:start', { channel_id: activeChannel });
      } else {
        socket.emit('typing:stop', { channel_id: activeChannel });
      }
    }
  };

  const activeChannelName = channels.find(c => c.id === activeChannel)?.name || '';

  const typingUsers = Object.entries(isTyping).filter(([_, typing]) => typing).length;

  return (
    <div className="flex-1 flex h-full overflow-hidden relative">
      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Channels Sidebar */}
      <GlassPanel className={`
        absolute md:relative z-50 h-full
        w-64 flex-shrink-0 border-r border-y-0 border-l-0 rounded-none border-white/5 bg-black/20 flex flex-col
        transition-transform duration-300 ease-in-out
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/5 shadow-sm">
          <h2 className="font-bold text-white tracking-tight">Nexus HQ</h2>
          <button className="text-white/50 hover:text-white transition-colors">
            <Settings className="w-4 h-4" />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto py-4 px-2 space-y-6">
          <div>
            <div className="flex items-center justify-between px-2 mb-2">
              <span className="text-xs font-semibold text-white/40 uppercase tracking-wider">Text Channels</span>
              <button className="text-white/40 hover:text-white"><Plus className="w-3 h-3" /></button>
            </div>
            <div className="space-y-0.5">
              {channels.filter(c => c.type === 'text').map(channel => (
                <button
                  key={channel.id}
                  onClick={() => {
                    setActiveChannel(channel.id);
                    setIsMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2 py-1.5 rounded-md transition-colors ${
                    activeChannel === channel.id ? 'bg-white/10 text-white' : 'text-white/60 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Hash className="w-4 h-4 opacity-70" />
                    <span className="font-medium truncate">{channel.name}</span>
                  </div>
                  {channel.unread > 0 && (
                    <span className="bg-nexus-blue text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                      {channel.unread}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>
      </GlassPanel>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-nexus-darker/50 h-[calc(100vh-4rem)]">
        <div className="h-16 flex items-center justify-between px-6 border-b border-white/5 bg-black/20 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <button 
              className="md:hidden text-white/50 hover:text-white"
              onClick={() => setIsMobileMenuOpen(true)}
            >
              <Menu className="w-5 h-5" />
            </button>
            <Hash className="w-5 h-5 text-white/50 hidden md:block" />
            <h3 className="font-semibold text-white">{activeChannelName}</h3>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => activeChannel && startCall(`channel_${activeChannel}`, false)}
              className="p-2 text-white/50 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
              title="Start Voice Call"
            >
              <Phone className="w-5 h-5" />
            </button>
            <button 
              onClick={() => activeChannel && startCall(`channel_${activeChannel}`, true)}
              className="p-2 text-white/50 hover:text-white hover:bg-white/5 rounded-lg transition-colors"
              title="Start Video Call"
            >
              <Video className="w-5 h-5" />
            </button>
            <div className="w-px h-5 bg-white/10" />
            <Users className="w-5 h-5 text-white/50 hover:text-white cursor-pointer transition-colors" />
          </div>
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
            <div className="flex-1 flex flex-col items-center justify-center text-center">
              <Hash className="w-12 h-12 text-white/10 mb-4" />
              <h2 className="text-xl font-bold text-white mb-2">Welcome to #{activeChannelName}</h2>
              <p className="text-white/50">This is the start of the #{activeChannelName} channel.</p>
            </div>
          ) : (
            messages.map((msg, idx) => {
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
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {typingUsers > 0 && (
          <div className="px-6 pb-2 text-xs text-white/50 italic animate-pulse">
            {typingUsers === 1 ? 'Someone is typing...' : 'Multiple people are typing...'}
          </div>
        )}

        <div className="p-4 pt-0">
          <form onSubmit={handleSendMessage} className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 flex items-center gap-3">
            <input 
              type="text" 
              value={inputValue}
              onChange={handleInputChange}
              placeholder={`Message #${activeChannelName}`} 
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
