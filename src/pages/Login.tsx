import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { GlassPanel } from '../components/ui/GlassPanel';
import { ArrowRight, Mail, Lock } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import toast from 'react-hot-toast';

const Login = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      // FastAPI OAuth2PasswordRequestForm expects form data
      const formData = new FormData();
      formData.append('username', email);
      formData.append('password', password);
      
      await api.post('/auth/login', formData, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
      });
      
      const userResponse = await api.get('/auth/me');
      login(userResponse.data);
      toast.success('Successfully logged in!');
      navigate('/dashboard');
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Failed to login. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen flex items-center justify-center relative overflow-hidden px-4"
    >
      {/* Background Orbs */}
      <div className="absolute top-[10%] right-[10%] w-[300px] h-[300px] rounded-full bg-nexus-blue/20 blur-[100px] mix-blend-screen animate-pulse-slow pointer-events-none" />
      <div className="absolute bottom-[10%] left-[10%] w-[300px] h-[300px] rounded-full bg-nexus-purple/20 blur-[100px] mix-blend-screen animate-pulse-slow pointer-events-none" />
      
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] as const }}
        className="w-full max-w-md relative z-10"
      >
        <GlassPanel className="p-8 sm:p-10 border-t border-l border-white/10 bg-gradient-to-br from-white/5 to-black/20">
          <div className="flex justify-center mb-8">
             <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-nexus-blue to-nexus-purple flex items-center justify-center shadow-[0_0_20px_rgba(126,34,206,0.3)]">
                <span className="text-white font-bold text-2xl">N</span>
             </div>
          </div>
          
          <h2 className="text-3xl font-bold text-white text-center mb-2 tracking-tight">Welcome back</h2>
          <p className="text-white/50 text-center mb-8">Enter your details to access your account.</p>

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-1">
              <label className="text-sm font-medium text-white/70 ml-1">Email</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-white/40">
                  <Mail className="w-5 h-5" />
                </div>
                <input 
                  type="email" 
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-11 pr-4 text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-nexus-purple/50 focus:border-transparent transition-all"
                  placeholder="name@company.com"
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center ml-1">
                <label className="text-sm font-medium text-white/70">Password</label>
                <a href="#" className="text-xs text-nexus-blue hover:text-nexus-neonBlue transition-colors">Forgot password?</a>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-white/40">
                  <Lock className="w-5 h-5" />
                </div>
                <input 
                  type="password" 
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-11 pr-4 text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-nexus-purple/50 focus:border-transparent transition-all"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <Button 
              type="submit" 
              variant="primary" 
              className="w-full mt-2" 
              isLoading={isLoading}
            >
              Sign in <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </form>

          <div className="mt-8 text-center text-sm text-white/50">
            Don't have an account?{' '}
            <Link to="/register" className="text-nexus-neonPurple hover:text-white transition-colors font-medium">
              Create an account
            </Link>
          </div>
        </GlassPanel>
      </motion.div>
    </motion.div>
  );
};

export default Login;
