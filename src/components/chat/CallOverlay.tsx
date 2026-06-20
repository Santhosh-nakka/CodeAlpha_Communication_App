import React from 'react';
import { Mic, MicOff, Video, VideoOff, PhoneOff, UserPlus, MonitorUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useWebRTC } from '../../contexts/WebRTCContext';
import { VideoPlayer } from './VideoPlayer';

export const CallOverlay: React.FC = () => {
  const { 
    activeCallId, 
    localStream, 
    remoteStreams, 
    isAudioMuted, 
    isVideoMuted, 
    leaveCall, 
    toggleAudio, 
    toggleVideo 
  } = useWebRTC();

  if (!activeCallId) return null;

  const remoteUsers = Object.entries(remoteStreams);
  const totalParticipants = remoteUsers.length + 1;

  // Determine grid layout based on participants
  let gridCols = "grid-cols-1";
  if (totalParticipants === 2) gridCols = "grid-cols-2";
  else if (totalParticipants === 3 || totalParticipants === 4) gridCols = "grid-cols-2 md:grid-cols-2";
  else if (totalParticipants >= 5) gridCols = "grid-cols-2 md:grid-cols-3";

  return (
    <AnimatePresence>
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="fixed inset-0 z-[100] bg-nexus-darker flex flex-col overflow-hidden backdrop-blur-3xl"
      >
        {/* Header */}
        <div className="h-16 flex items-center justify-between px-6 bg-black/40 border-b border-white/5 backdrop-blur-xl shrink-0 z-10">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-nexus-green animate-pulse" />
              <span className="font-semibold text-white tracking-wide">Secure Call</span>
            </div>
            <div className="h-4 w-px bg-white/20" />
            <span className="text-white/50 text-sm font-medium">{totalParticipants} Participant{totalParticipants !== 1 && 's'}</span>
          </div>
          <div className="flex items-center gap-2">
             <button className="p-2 text-white/50 hover:text-white transition-colors hover:bg-white/5 rounded-lg">
                <UserPlus className="w-5 h-5" />
             </button>
          </div>
        </div>

        {/* Video Grid */}
        <div className="flex-1 p-6 relative flex items-center justify-center overflow-hidden">
           <div className={`grid ${gridCols} gap-4 w-full h-full max-w-7xl max-h-[85vh]`}>
              
              {/* Local Video */}
              <motion.div layout className="relative w-full h-full min-h-[200px] rounded-2xl overflow-hidden shadow-2xl border border-white/10 group bg-black/50">
                 <VideoPlayer stream={localStream} muted={true} isLocal={true} name="You" className="w-full h-full" />
                 {isAudioMuted && (
                   <div className="absolute top-4 right-4 bg-red-500/80 p-1.5 rounded-md backdrop-blur-md">
                     <MicOff className="w-4 h-4 text-white" />
                   </div>
                 )}
              </motion.div>

              {/* Remote Videos */}
              {remoteUsers.map(([userId, stream]) => (
                <motion.div key={userId} layout className="relative w-full h-full min-h-[200px] rounded-2xl overflow-hidden shadow-2xl border border-white/10 bg-black/50">
                   <VideoPlayer stream={stream} name={`User ${userId}`} className="w-full h-full" />
                </motion.div>
              ))}

           </div>
        </div>

        {/* Control Dock */}
        <div className="pb-8 pt-4 px-6 flex justify-center shrink-0 z-10">
          <div className="flex items-center gap-4 bg-black/60 p-3 rounded-2xl backdrop-blur-2xl border border-white/10 shadow-2xl">
            
            <button 
              onClick={toggleAudio}
              className={`p-4 rounded-xl transition-all duration-300 ${isAudioMuted ? 'bg-red-500/20 text-red-500 hover:bg-red-500/30' : 'bg-white/10 text-white hover:bg-white/20'}`}
            >
              {isAudioMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
            </button>
            
            <button 
              onClick={toggleVideo}
              className={`p-4 rounded-xl transition-all duration-300 ${isVideoMuted ? 'bg-red-500/20 text-red-500 hover:bg-red-500/30' : 'bg-white/10 text-white hover:bg-white/20'}`}
            >
              {isVideoMuted ? <VideoOff className="w-6 h-6" /> : <Video className="w-6 h-6" />}
            </button>

            <div className="w-px h-8 bg-white/10 mx-2" />

            <button 
              className="p-4 rounded-xl bg-white/10 text-white hover:bg-white/20 transition-all duration-300"
              title="Share Screen (Coming Soon)"
            >
              <MonitorUp className="w-6 h-6" />
            </button>

            <button 
              onClick={leaveCall}
              className="p-4 rounded-xl bg-red-500 hover:bg-red-600 text-white shadow-lg shadow-red-500/20 transition-all duration-300 ml-4 group"
            >
              <PhoneOff className="w-6 h-6 group-hover:scale-110 transition-transform" />
            </button>
            
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};
