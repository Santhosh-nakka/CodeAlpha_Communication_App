import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useSocket } from './SocketContext';
import { useAuth } from './AuthContext';

interface WebRTCContextType {
  localStream: MediaStream | null;
  remoteStreams: Record<number, MediaStream>;
  isAudioMuted: boolean;
  isVideoMuted: boolean;
  activeCallId: string | null;
  startCall: (callId: string, withVideo?: boolean) => Promise<void>;
  joinCall: (callId: string, withVideo?: boolean) => Promise<void>;
  leaveCall: () => void;
  toggleAudio: () => void;
  toggleVideo: () => void;
}

const WebRTCContext = createContext<WebRTCContextType | undefined>(undefined);

export const WebRTCProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { socket } = useSocket();
  const { user } = useAuth();
  
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Record<number, MediaStream>>({});
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [activeCallId, setActiveCallId] = useState<string | null>(null);

  const peersRef = useRef<Record<number, RTCPeerConnection>>({});
  const localStreamRef = useRef<MediaStream | null>(null);

  const rtcConfig = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ]
  };

  useEffect(() => {
    if (!socket || !user) return;

    const handleUserJoined = async ({ user_id, sid }: { user_id: number; sid: string }) => {
      console.log('User joined call:', user_id);
      const peer = createPeer(user_id, sid, true);
      peersRef.current[user_id] = peer;
    };

    const handleUserLeft = ({ user_id }: { user_id: number }) => {
      console.log('User left call:', user_id);
      if (peersRef.current[user_id]) {
        peersRef.current[user_id].close();
        delete peersRef.current[user_id];
      }
      setRemoteStreams(prev => {
        const next = { ...prev };
        delete next[user_id];
        return next;
      });
    };

    const handleOffer = async (data: any) => {
      const { sender_user_id, sender_sid, offer } = data;
      let peer = peersRef.current[sender_user_id];
      if (!peer) {
        peer = createPeer(sender_user_id, sender_sid, false);
        peersRef.current[sender_user_id] = peer;
      }
      try {
        await peer.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        socket.emit('webrtc:answer', {
          target_sid: sender_sid,
          answer: peer.localDescription
        });
      } catch (err) {
        console.error('WebRTC Offer Error:', err);
      }
    };

    const handleAnswer = async (data: any) => {
      const { sender_user_id, answer } = data;
      const peer = peersRef.current[sender_user_id];
      if (peer) {
        try {
          await peer.setRemoteDescription(new RTCSessionDescription(answer));
        } catch (err) {
          console.error('WebRTC Answer Error:', err);
        }
      }
    };

    const handleIceCandidate = async (data: any) => {
      const { sender_user_id, candidate } = data;
      const peer = peersRef.current[sender_user_id];
      if (peer && candidate) {
        try {
          await peer.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.error('WebRTC ICE Candidate Error:', err);
        }
      }
    };

    socket.on('webrtc:user_joined', handleUserJoined);
    socket.on('webrtc:user_left', handleUserLeft);
    socket.on('webrtc:offer', handleOffer);
    socket.on('webrtc:answer', handleAnswer);
    socket.on('webrtc:ice_candidate', handleIceCandidate);

    return () => {
      socket.off('webrtc:user_joined', handleUserJoined);
      socket.off('webrtc:user_left', handleUserLeft);
      socket.off('webrtc:offer', handleOffer);
      socket.off('webrtc:answer', handleAnswer);
      socket.off('webrtc:ice_candidate', handleIceCandidate);
    };
  }, [socket, user]);

  const createPeer = (targetUserId: number, targetSid: string, initiator: boolean) => {
    const peer = new RTCPeerConnection(rtcConfig);

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => {
        if (localStreamRef.current) peer.addTrack(track, localStreamRef.current);
      });
    }

    peer.onicecandidate = (event) => {
      if (event.candidate && socket) {
        socket.emit('webrtc:ice_candidate', {
          target_sid: targetSid,
          candidate: event.candidate
        });
      }
    };

    peer.ontrack = (event) => {
      setRemoteStreams(prev => ({
        ...prev,
        [targetUserId]: event.streams[0]
      }));
    };

    if (initiator) {
      peer.createOffer().then(offer => {
        peer.setLocalDescription(offer);
        if (socket) {
          socket.emit('webrtc:offer', {
            target_sid: targetSid,
            offer: offer
          });
        }
      });
    }

    return peer;
  };

  const joinCall = async (callId: string, withVideo = true) => {
    // Exact root cause fix: We must set the activeCallId BEFORE awaiting getUserMedia. 
    // Otherwise, the CallOverlay does not render until the user clicks "Allow" on the browser prompt, 
    // which makes the UI appear frozen/unresponsive when the buttons are clicked.
    setActiveCallId(callId);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: withVideo ? { width: { ideal: 1280 }, height: { ideal: 720 } } : false
      });
      
      setLocalStream(stream);
      localStreamRef.current = stream;
      setIsVideoMuted(!withVideo);
      setIsAudioMuted(false);

      if (socket) {
        socket.emit('webrtc:join_call', { call_id: callId });
      }
    } catch (err) {
      console.error('Failed to get media devices:', err);
      alert('Could not access camera or microphone.');
      setActiveCallId(null); // Revert overlay if permission is explicitly denied
    }
  };

  const startCall = async (callId: string, withVideo = true) => {
    return joinCall(callId, withVideo);
  };

  const leaveCall = () => {
    if (socket && activeCallId) {
      socket.emit('webrtc:leave_call', { call_id: activeCallId });
    }

    Object.values(peersRef.current).forEach(peer => peer.close());
    peersRef.current = {};

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
    }
    
    setLocalStream(null);
    localStreamRef.current = null;
    setRemoteStreams({});
    setActiveCallId(null);
  };

  const toggleAudio = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsAudioMuted(!audioTrack.enabled);
      }
    }
  };

  const toggleVideo = () => {
    if (localStreamRef.current) {
      const videoTrack = localStreamRef.current.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        setIsVideoMuted(!videoTrack.enabled);
      }
    }
  };

  return (
    <WebRTCContext.Provider value={{
      localStream,
      remoteStreams,
      isAudioMuted,
      isVideoMuted,
      activeCallId,
      startCall,
      joinCall,
      leaveCall,
      toggleAudio,
      toggleVideo
    }}>
      {children}
    </WebRTCContext.Provider>
  );
};

export const useWebRTC = () => {
  const context = useContext(WebRTCContext);
  if (context === undefined) {
    throw new Error('useWebRTC must be used within a WebRTCProvider');
  }
  return context;
};
