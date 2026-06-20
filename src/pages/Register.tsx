import { useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { GlassPanel } from '../components/ui/GlassPanel';
import { ArrowRight, Mail, Lock, User } from 'lucide-react';
import { api } from '../lib/api';
import toast from 'react-hot-toast';

const Register = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      await api.post('/auth/register', {
        full_name: fullName,
        email: email,
        password: password
      });
      
      toast.success('Account created successfully! Please log in.');
      navigate('/login');
    } catch (error: any) {
      toast.error(error.response?.data?.detail || 'Registration failed. Please try again.');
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
      <div className="absolute top-[20%] left-[20%] w-[400px] h-[400px] rounded-full bg-nexus-blue/10 blur-[120px] mix-blend-screen animate-pulse-slow pointer-events-none" />
      <div className="absolute bottom-[20%] right-[20%] w-[400px] h-[400px] rounded-full bg-nexus-purple/10 blur-[120px] mix-blend-screen animate-pulse-slow pointer-events-none" />
      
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
          
          <h2 className="text-3xl font-bold text-white text-center mb-2 tracking-tight">Create an account</h2>
          <p className="text-white/50 text-center mb-8">Join the next generation of collaboration.</p>

          <form onSubmit={handleRegister} className="space-y-5">
            <div className="space-y-1">
              <label className="text-sm font-medium text-white/70 ml-1">Full Name</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-white/40">
                  <User className="w-5 h-5" />
                </div>
                <input 
                  type="text" 
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-11 pr-4 text-white placeholder-white/20 focus:outline-none focus:ring-2 focus:ring-nexus-purple/50 focus:border-transparent transition-all"
                  placeholder="John Doe"
                />
              </div>
            </div>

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
              <label className="text-sm font-medium text-white/70 ml-1">Password</label>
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
                  placeholder="Create a password"
                />
              </div>
            </div>

            <Button 
              type="submit" 
              variant="primary" 
              className="w-full mt-2" 
              isLoading={isLoading}
            >
              Get Started <ArrowRight className="w-4 h-4 ml-1" />
            </Button>
          </form>

          <div className="mt-8 text-center text-sm text-white/50">
            Already have an account?{' '}
            <Link to="/login" className="text-nexus-neonBlue hover:text-white transition-colors font-medium">
              Log in instead
            </Link>
          </div>
        </GlassPanel>
      </motion.div>
    </motion.div>
  );
};

export default Register;
