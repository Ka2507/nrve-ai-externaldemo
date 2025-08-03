import { useState, useEffect, useRef, useCallback } from 'react';

interface AudioSyncState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  progress: number;
  bpm: number;
  beatPhase: number;
  audioLevel: number;
}

interface UseAudioSyncProps {
  audioSrc: string;
  onBeat?: (beatPhase: number) => void;
  onAudioLevelChange?: (level: number) => void;
}

export const useAudioSync = ({ 
  audioSrc, 
  onBeat, 
  onAudioLevelChange 
}: UseAudioSyncProps) => {
  const [state, setState] = useState<AudioSyncState>({
    isPlaying: false,
    currentTime: 0,
    duration: 0,
    progress: 0,
    bpm: 85, // Default BPM for R&B
    beatPhase: 0,
    audioLevel: 0,
  });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null);
  const beatTimerRef = useRef<number | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  // Initialize audio context and analyzer
  const initializeAudioContext = useCallback(() => {
    if (!audioRef.current) return;

    try {
      // Only create new context if one doesn't exist or is closed
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        analyserRef.current = audioContextRef.current.createAnalyser();
        analyserRef.current.fftSize = 256;
        analyserRef.current.smoothingTimeConstant = 0.8;

        sourceRef.current = audioContextRef.current.createMediaElementSource(audioRef.current);
        sourceRef.current.connect(analyserRef.current);
        analyserRef.current.connect(audioContextRef.current.destination);
      }
    } catch (error) {
      console.warn('Audio context not supported:', error);
    }
  }, []);

  // Analyze audio levels
  const analyzeAudio = useCallback(() => {
    if (!analyserRef.current) return;

    const bufferLength = analyserRef.current.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyserRef.current.getByteFrequencyData(dataArray);

    // Calculate average audio level
    const average = dataArray.reduce((sum, value) => sum + value, 0) / bufferLength;
    const normalizedLevel = average / 255;

    setState(prev => ({ ...prev, audioLevel: normalizedLevel }));
    onAudioLevelChange?.(normalizedLevel);
  }, [onAudioLevelChange]);

  // Start beat synchronization
  const startBeatSync = useCallback(() => {
    if (beatTimerRef.current) return;

    const beatInterval = (60 / state.bpm) * 1000; // Convert BPM to milliseconds
    
    beatTimerRef.current = window.setInterval(() => {
      setState(prev => {
        const newBeatPhase = (prev.beatPhase + 1) % 4;
        onBeat?.(newBeatPhase);
        return { ...prev, beatPhase: newBeatPhase };
      });
    }, beatInterval);
  }, [state.bpm, onBeat]);

  // Stop beat synchronization
  const stopBeatSync = useCallback(() => {
    if (beatTimerRef.current) {
      clearInterval(beatTimerRef.current);
      beatTimerRef.current = null;
    }
  }, []);

  // Play audio
  const play = useCallback(async () => {
    if (!audioRef.current) return;

    try {
      // Initialize audio context if needed
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        initializeAudioContext();
      }
      
      if (audioContextRef.current?.state === 'suspended') {
        await audioContextRef.current.resume();
      }
      await audioRef.current.play();
      setState(prev => ({ ...prev, isPlaying: true }));
      startBeatSync();
    } catch (error) {
      console.error('Failed to play audio:', error);
    }
  }, [startBeatSync, initializeAudioContext]);

  // Pause audio
  const pause = useCallback(() => {
    if (!audioRef.current) return;

    audioRef.current.pause();
    setState(prev => ({ ...prev, isPlaying: false }));
    stopBeatSync();
  }, [stopBeatSync]);

  // Restart audio
  const restart = useCallback(async () => {
    if (!audioRef.current) return;

    audioRef.current.currentTime = 0;
    await play();
  }, [play]);

  // Set BPM
  const setBPM = useCallback((bpm: number) => {
    setState(prev => ({ ...prev, bpm }));
    if (state.isPlaying) {
      stopBeatSync();
      startBeatSync();
    }
  }, [state.isPlaying, stopBeatSync, startBeatSync]);

  // Initialize audio element
  useEffect(() => {
    const audio = new Audio(audioSrc);
    audio.preload = 'metadata';
    audioRef.current = audio;

    const handleLoadedMetadata = () => {
      if (audio.duration) {
        setState(prev => ({ ...prev, duration: audio.duration }));
      }
    };

    const handleTimeUpdate = () => {
      const progress = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
      setState(prev => ({ 
        ...prev, 
        currentTime: audio.currentTime, 
        progress 
      }));
    };

    const handleEnded = () => {
      setState(prev => ({ ...prev, isPlaying: false }));
      stopBeatSync();
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    // Initialize audio context after user interaction
    const handleUserInteraction = () => {
      if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        initializeAudioContext();
      }
      document.removeEventListener('click', handleUserInteraction);
      document.removeEventListener('keydown', handleUserInteraction);
    };

    document.addEventListener('click', handleUserInteraction);
    document.addEventListener('keydown', handleUserInteraction);

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
      document.removeEventListener('click', handleUserInteraction);
      document.removeEventListener('keydown', handleUserInteraction);
    };
  }, [audioSrc, initializeAudioContext, stopBeatSync]);

  // Start audio analysis loop
  useEffect(() => {
    if (state.isPlaying && analyserRef.current) {
      const analyze = () => {
        analyzeAudio();
        animationFrameRef.current = requestAnimationFrame(analyze);
      };
      analyze();
    } else if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [state.isPlaying, analyzeAudio]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopBeatSync();
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        try {
          audioContextRef.current.close();
        } catch (error) {
          console.warn('AudioContext already closed:', error);
        }
      }
    };
  }, [stopBeatSync]);

  return {
    ...state,
    play,
    pause,
    restart,
    setBPM,
    audioRef,
  };
}; 