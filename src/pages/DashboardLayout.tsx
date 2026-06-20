import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { GlassPanel } from '../components/ui/GlassPanel';
import { Avatar } from '../components/ui/Avatar';
import { 
  Home, Hash, MessageSquare, 
  Settings, Menu, LogOut, X
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const DashboardLayout = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { logout, user } = useAuth();

  const menuItems = [
    { icon: Home, label: 'Overview', path: '/dashboard', active: location.pathname === '/dashboard' },
    { icon: MessageSquare, label: 'Direct Messages', path: '/dashboard/dms', active: location.pathname.includes('/dms'), unread: 2 },
    { icon: Hash, label: 'Nexus HQ', path: '/dashboard/workspace/1', active: location.pathname.includes('/workspace'), unread: 5 },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="h-full flex flex-col">
      <div className="h-16 flex items-center justify-between px-6 border-b border-white/5 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-nexus-blue to-nexus-purple flex items-center justify-center shadow-[0_0_15px_rgba(59,130,246,0.3)]">
            <span className="text-white font-bold">N</span>
          </div>
          <span className="text-white font-bold tracking-tight">NexusConnect</span>
        </div>
        <button className="md:hidden text-white/50 hover:text-white" onClick={() => setIsSidebarOpen(false)}>
          <X className="w-5 h-5" />
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto py-6 px-4 space-y-1">
        <div className="mb-6 px-2 text-xs font-semibold text-white/30 uppercase tracking-wider">
          Main Menu
        </div>
        {menuItems.map((item, idx) => (
          <button
            key={idx}
            onClick={() => {
              navigate(item.path);
              setIsSidebarOpen(false);
            }}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all duration-200 relative ${
              item.active 
                ? 'bg-nexus-blue/10 text-nexus-blue' 
                : 'text-white/60 hover:bg-white/5 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <item.icon className={`w-5 h-5 ${item.active ? 'text-nexus-blue' : ''}`} />
              <span className="font-medium">{item.label}</span>
            </div>
            {item.unread && (
              <span className="bg-nexus-purple text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                {item.unread}
              </span>
            )}
            {item.active && (
              <motion.div layoutId="activeTab" className="absolute left-0 top-1 bottom-1 w-1 bg-nexus-blue rounded-r-full" />
            )}
          </button>
        ))}
      </div>

      <div className="p-4 border-t border-white/5 shrink-0">
        <div className="flex items-center gap-3 px-3 py-3 mb-2 rounded-xl bg-white/5">
          <Avatar name={user?.full_name || 'User'} isOnline={true} size="sm" />
          <div className="flex-1 min-w-0 text-left">
            <p className="text-sm font-medium text-white truncate">{user?.full_name}</p>
            <p className="text-xs text-white/50 truncate">Online</p>
          </div>
        </div>
        <button className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-white/60 hover:bg-white/5 hover:text-white transition-all duration-200">
          <Settings className="w-5 h-5" />
          <span className="font-medium">Settings</span>
        </button>
        <button 
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-red-400/60 hover:bg-red-500/10 hover:text-red-400 transition-all duration-200 mt-1"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-medium">Log out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="h-screen bg-nexus-darker flex overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="flex-shrink-0 z-20 hidden md:block w-[280px]">
        <GlassPanel className="h-full rounded-none border-r border-y-0 border-l-0 border-white/5 bg-nexus-darker/80 backdrop-blur-2xl">
          <SidebarContent />
        </GlassPanel>
      </aside>

      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 z-40 md:hidden backdrop-blur-sm"
              onClick={() => setIsSidebarOpen(false)}
            />
            <motion.aside
              initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
              transition={{ type: 'spring', bounce: 0, duration: 0.3 }}
              className="fixed inset-y-0 left-0 w-[280px] z-50 md:hidden"
            >
              <GlassPanel className="h-full rounded-none border-r border-white/5 bg-nexus-darker/95 backdrop-blur-3xl">
                <SidebarContent />
              </GlassPanel>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10 overflow-hidden">
        <header className="md:hidden h-16 flex items-center justify-between px-6 border-b border-white/5 bg-nexus-darker/50 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 -ml-2 rounded-lg text-white/60 hover:text-white hover:bg-white/5 transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg font-semibold text-white">NexusConnect</h1>
          </div>
          <Avatar name={user?.full_name || 'User'} isOnline={true} size="sm" />
        </header>

        <main className="flex-1 overflow-hidden relative">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
