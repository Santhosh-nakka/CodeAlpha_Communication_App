import { useCallback } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import Particles from 'react-tsparticles';
import type { Engine } from 'tsparticles-engine';
import { loadSlim } from 'tsparticles-slim';
import { Button } from '../components/ui/Button';
import { GlassPanel } from '../components/ui/GlassPanel';
import { Video, Shield, Zap, MessageSquare } from 'lucide-react';

const Landing = () => {
  const particlesInit = useCallback(async (engine: Engine) => {
    await loadSlim(engine);
  }, []);

  const pageVariants = {
    initial: { opacity: 0 },
    animate: { opacity: 1, transition: { duration: 0.6 } },
    exit: { opacity: 0, transition: { duration: 0.4 } }
  };

  const staggerContainer = {
    animate: {
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const fadeUp = {
    initial: { opacity: 0, y: 30 },
    animate: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const } }
  };

  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      className="relative min-h-screen overflow-hidden"
    >
      {/* Background Particles */}
      <Particles
        id="tsparticles"
        init={particlesInit}
        options={{
          fullScreen: { enable: false, zIndex: 0 },
          background: { color: { value: 'transparent' } },
          fpsLimit: 60,
          interactivity: {
            events: {
              onHover: { enable: true, mode: 'repulse' },
              resize: true,
            },
            modes: {
              repulse: { distance: 100, duration: 0.4 },
            },
          },
          particles: {
            color: { value: ['#3b82f6', '#7e22ce'] },
            links: {
              color: '#ffffff',
              distance: 150,
              enable: true,
              opacity: 0.1,
              width: 1,
            },
            move: {
              enable: true,
              outModes: { default: 'bounce' },
              random: false,
              speed: 1,
              straight: false,
            },
            number: { density: { enable: true, area: 800 }, value: 60 },
            opacity: { value: 0.3 },
            shape: { type: 'circle' },
            size: { value: { min: 1, max: 3 } },
          },
          detectRetina: true,
        }}
        className="absolute inset-0 z-0 pointer-events-auto"
      />

      {/* Animated Gradient Orbs */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-nexus-purple/20 blur-[120px] mix-blend-screen animate-pulse-slow z-0" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-nexus-blue/20 blur-[120px] mix-blend-screen animate-pulse-slow z-0" />

      {/* Navbar */}
      <nav className="relative z-10 w-full px-6 py-6 md:px-12 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-nexus-blue to-nexus-purple flex items-center justify-center">
            <span className="text-white font-bold text-lg">N</span>
          </div>
          <span className="text-white font-bold text-xl tracking-tight">NexusConnect</span>
        </div>
        <div className="flex items-center gap-4">
          <Link to="/login">
            <Button variant="ghost">Log In</Button>
          </Link>
          <Link to="/register">
            <Button variant="glass">Get Started</Button>
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative z-10 max-w-7xl mx-auto px-6 pt-20 pb-32 text-center md:pt-32">
        <motion.div variants={staggerContainer} initial="initial" animate="animate" className="max-w-4xl mx-auto space-y-8">
          <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-sm text-nexus-neonBlue">
            <span className="flex h-2 w-2 rounded-full bg-nexus-blue animate-pulse"></span>
            NexusConnect v1.0 is live
          </motion.div>
          
          <motion.h1 variants={fadeUp} className="text-5xl md:text-7xl font-extrabold tracking-tight text-white leading-tight">
            Communication for the <br />
            <span className="text-gradient">Next Generation</span>
          </motion.h1>
          
          <motion.p variants={fadeUp} className="text-xl text-white/60 max-w-2xl mx-auto leading-relaxed">
            Experience real-time collaboration with crystal clear video, instant messaging, and a premium UI designed for modern teams.
          </motion.p>
          
          <motion.div variants={fadeUp} className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8">
            <Link to="/register">
              <Button variant="primary" size="lg" className="w-full sm:w-auto">
                Start for free
              </Button>
            </Link>
            <Link to="/login">
              <Button variant="secondary" size="lg" className="w-full sm:w-auto group">
                View Demo
              </Button>
            </Link>
          </motion.div>
        </motion.div>

        {/* Feature Grid */}
        <motion.div 
          variants={staggerContainer}
          initial="initial"
          whileInView="animate"
          viewport={{ once: true, margin: "-100px" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mt-32 text-left"
        >
          <FeatureCard 
            icon={<Video className="w-6 h-6 text-nexus-blue" />}
            title="HD Video"
            description="Crystal clear 4k video conferencing with ultra-low latency."
          />
          <FeatureCard 
            icon={<MessageSquare className="w-6 h-6 text-nexus-purple" />}
            title="Real-time Chat"
            description="Instant messaging with rich media support and read receipts."
          />
          <FeatureCard 
            icon={<Shield className="w-6 h-6 text-nexus-neonBlue" />}
            title="Secure"
            description="End-to-end encryption to keep your communications private."
          />
          <FeatureCard 
            icon={<Zap className="w-6 h-6 text-nexus-neonPurple" />}
            title="Fast"
            description="Built on WebRTC and WebSockets for instantaneous delivery."
          />
        </motion.div>
      </main>
    </motion.div>
  );
};

const FeatureCard = ({ icon, title, description }: { icon: React.ReactNode, title: string, description: string }) => (
  <motion.div variants={{ initial: { opacity: 0, y: 20 }, animate: { opacity: 1, y: 0 } }}>
    <GlassPanel hoverEffect className="p-6 h-full border-t border-l border-white/5 bg-gradient-to-br from-white/5 to-transparent">
      <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center mb-4">
        {icon}
      </div>
      <h3 className="text-xl font-semibold text-white mb-2">{title}</h3>
      <p className="text-white/50 leading-relaxed">{description}</p>
    </GlassPanel>
  </motion.div>
);

export default Landing;
