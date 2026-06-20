import React, { useEffect, useRef } from 'react';

interface VideoPlayerProps {
  stream: MediaStream | null;
  muted?: boolean;
  className?: string;
  isLocal?: boolean;
  name?: string;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ stream, muted = false, className = '', isLocal = false, name }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  if (!stream) {
    return (
      <div className={`bg-nexus-darker/80 flex items-center justify-center rounded-xl overflow-hidden relative ${className}`}>
         <div className="w-16 h-16 rounded-full bg-nexus-blue/20 flex items-center justify-center text-nexus-blue text-2xl font-bold uppercase backdrop-blur-md border border-white/10">
            {name ? name.charAt(0) : '?'}
         </div>
         {name && (
           <div className="absolute bottom-3 left-3 bg-black/60 px-2 py-1 rounded text-xs text-white backdrop-blur-md">
             {name} (Camera off)
           </div>
         )}
      </div>
    );
  }

  return (
    <div className={`relative rounded-xl overflow-hidden bg-black ${className}`}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={muted}
        className={`w-full h-full object-cover ${isLocal ? 'scale-x-[-1]' : ''}`}
      />
      {name && (
        <div className="absolute bottom-3 left-3 bg-black/60 px-2 py-1 rounded text-xs text-white backdrop-blur-md border border-white/10">
          {name}
        </div>
      )}
    </div>
  );
};
