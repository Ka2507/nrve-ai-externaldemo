import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import styled from 'styled-components';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { useAudioSync } from '../hooks/useAudioSync';

const GameContainer = styled.div`
  width: 100vw;
  height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #8B5CF6 0%, #A855F7 50%, #C084FC 100%);
  position: relative;
  overflow: hidden;
`;

const ProgressContainer = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 4px;
  background: rgba(255, 255, 255, 0.2);
`;

const ProgressBar = styled.div<{ progress: number }>`
  height: 100%;
  background: linear-gradient(90deg, #4CAF50, #2196F3);
  width: ${props => props.progress}%;
  transition: width 0.3s ease;
`;

const ScoreDisplay = styled.div`
  position: absolute;
  top: 20px;
  right: 20px;
  background: rgba(0, 0, 0, 0.3);
  padding: 12px 16px;
  border-radius: 8px;
  color: white;
  font-weight: 600;
  backdrop-filter: blur(10px);
`;

const AudioControls = styled.div`
  position: absolute;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 12px;
  align-items: center;
  background: rgba(0, 0, 0, 0.3);
  padding: 12px 16px;
  border-radius: 8px;
  backdrop-filter: blur(10px);
  z-index: 20;
  flex-wrap: wrap;
  max-width: 90vw;
`;

const BPMControl = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  color: white;
  font-size: 0.8rem;
`;

const BPMButton = styled.button`
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 4px;
  padding: 4px 8px;
  color: white;
  font-size: 0.8rem;
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:hover {
    background: rgba(255, 255, 255, 0.2);
  }
`;

const AudioButton = styled.button<{ isPlaying?: boolean }>`
  background: ${props => props.isPlaying ? 'rgba(76, 175, 80, 0.3)' : 'rgba(255, 255, 255, 0.1)'};
  border: 2px solid ${props => props.isPlaying ? '#4CAF50' : 'rgba(255, 255, 255, 0.3)'};
  border-radius: 8px;
  padding: 8px 12px;
  color: white;
  font-size: 0.9rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
  
  &:hover {
    background: rgba(255, 255, 255, 0.2);
    border-color: rgba(255, 255, 255, 0.5);
  }
  
  &:active {
    transform: scale(0.95);
  }
`;

const AudioProgress = styled.div`
  width: 120px;
  height: 4px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 2px;
  overflow: hidden;
`;

const AudioProgressBar = styled.div<{ progress: number }>`
  height: 100%;
  background: linear-gradient(90deg, #4CAF50, #2196F3);
  width: ${props => props.progress}%;
  transition: width 0.1s ease;
`;

const AudioVisualizer = styled.div`
  position: absolute;
  bottom: 10%;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 2px;
  height: 40px;
  align-items: flex-end;
  z-index: 15;
`;

const AudioBar = styled.div<{ height: number; isActive: boolean }>`
  width: 4px;
  height: ${props => Math.max(4, props.height * 40)}px;
  background: ${props => props.isActive ? '#fff' : 'rgba(255, 255, 255, 0.3)'};
  border-radius: 2px;
  transition: all 0.1s ease;
  box-shadow: ${props => props.isActive ? '0 0 8px rgba(255, 255, 255, 0.6)' : 'none'};
`;

const BeatIndicator = styled.div<{ isBeatTime: boolean }>`
  position: absolute;
  top: 15%;
  right: 20px;
  width: 120px;
  height: 120px;
  border: 3px solid ${props => props.isBeatTime ? '#4CAF50' : 'rgba(255, 255, 255, 0.2)'};
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 0.9rem;
  font-weight: 600;
  text-align: center;
  transition: all 0.2s ease;
  background: ${props => props.isBeatTime ? 'rgba(76, 175, 80, 0.1)' : 'rgba(255, 255, 255, 0.05)'};
  box-shadow: ${props => props.isBeatTime ? '0 0 20px rgba(76, 175, 80, 0.5)' : 'none'};
  z-index: 5;
  backdrop-filter: blur(10px);
  
  @media (max-width: 480px) {
    width: 100px;
    height: 100px;
    font-size: 0.8rem;
    top: 10%;
    right: 15px;
  }
`;

const LyricContainer = styled.div`
  text-align: center;
  margin-bottom: 2rem;
  padding: 0 1rem;
  max-width: 500px;
`;

const LyricText = styled(motion.div)`
  font-size: 1.5rem;
  font-weight: 600;
  color: white;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.3);
  line-height: 1.4;
  margin-bottom: 1rem;
  
  @media (max-width: 480px) {
    font-size: 1.3rem;
  }
`;

const WordOptions = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  max-width: 300px;
  margin: 0 auto;
`;

const WordOption = styled(motion.button)<{ isCorrect?: boolean; isIncorrect?: boolean }>`
  background: ${props => {
    if (props.isCorrect) return 'rgba(76, 175, 80, 0.3)';
    if (props.isIncorrect) return 'rgba(244, 67, 54, 0.3)';
    return 'rgba(255, 255, 255, 0.1)';
  }};
  border: 2px solid ${props => {
    if (props.isCorrect) return '#4CAF50';
    if (props.isIncorrect) return '#F44336';
    return 'rgba(255, 255, 255, 0.3)';
  }};
  border-radius: 12px;
  padding: 16px 20px;
  color: white;
  font-size: 1.1rem;
  font-weight: 500;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s ease;
  backdrop-filter: blur(10px);
  min-height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  
  &:hover {
    background: rgba(255, 255, 255, 0.2);
    border-color: rgba(255, 255, 255, 0.5);
    transform: translateY(-2px);
  }
  
  &:active {
    transform: translateY(0);
    background: rgba(255, 255, 255, 0.3);
  }
  
  @media (max-width: 480px) {
    font-size: 1rem;
    padding: 14px 16px;
    min-height: 50px;
  }
`;

const BeatGrid = styled.div`
  position: absolute;
  bottom: 20%;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  gap: 8px;
  z-index: 10;
`;

const BeatPulse = styled.div<{ active: boolean }>`
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: ${props => props.active ? '#fff' : 'rgba(255, 255, 255, 0.3)'};
  box-shadow: ${props => props.active ? '0 0 20px rgba(255, 255, 255, 0.8)' : 'none'};
  transform: ${props => props.active ? 'scale(1.5)' : 'scale(1)'};
  transition: all 0.1s ease;
`;

const Feedback = styled(motion.div)<{ type: string }>`
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 2rem;
  font-weight: 700;
  color: ${props => {
    switch (props.type) {
      case 'perfect': return '#4CAF50';
      case 'good': return '#2196F3';
      case 'warning': return '#FF9800';
      case 'poor': return '#F44336';
      default: return 'white';
    }
  }};
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
  z-index: 100;
  pointer-events: none;
  
  @media (max-width: 480px) {
    font-size: 1.5rem;
  }
`;

const Timer = styled.div`
  position: absolute;
  top: 20px;
  left: 20px;
  background: rgba(0, 0, 0, 0.3);
  padding: 12px 16px;
  border-radius: 8px;
  color: white;
  font-weight: 600;
  backdrop-filter: blur(10px);
`;

interface GameScreenProps {
  gameState: any;
  setGameState: (state: any) => void;
  onEndGame: (metrics: any) => void;
}

interface LyricData {
  lyric_id: string;
  lyric_text: string;
  options: string[];
  correct_rhyme: string;
  beat_timing: number;
  session_id: string;
  startTime?: number;
  duration?: number;
}

const GameScreen: React.FC<GameScreenProps> = ({ gameState, setGameState, onEndGame }) => {
  const [currentLyric, setCurrentLyric] = useState<LyricData | null>(null);
  const [selectedWord, setSelectedWord] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string>('');
  const [feedbackType, setFeedbackType] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState(90);
  const [gameProgress, setGameProgress] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [choices, setChoices] = useState<any[]>([]);
  
  const navigate = useNavigate();
  const gameTimerRef = useRef<NodeJS.Timeout | null>(null);
  const sessionIdRef = useRef<string>('');
  
  // Audio synchronization hook
  const {
    isPlaying: isAudioPlaying,
    currentTime: audioCurrentTime,
    duration: audioDuration,
    progress: audioProgress,
    bpm,
    beatPhase: activeBeat,
    audioLevel,
    play: playAudio,
    pause: pauseAudio,
    restart: restartAudio,
    setBPM,
  } = useAudioSync({
    audioSrc: '/desires-rnb-type-beat-277125.mp3',
    onBeat: (beatPhase) => {
      // Beat callback can be used for additional effects
    },
    onAudioLevelChange: (level) => {
      // Audio level callback can be used for visual effects
    },
  });

  // Initialize game
  useEffect(() => {
    startNewGame();
    return () => {
      if (gameTimerRef.current) clearInterval(gameTimerRef.current);
    };
  }, []);

  // Auto-load lyrics based on audio timing (but only if no lyric is currently displayed)
  useEffect(() => {
    if (isAudioPlaying && audioCurrentTime > 0 && !currentLyric) {
      // Add a small delay to make the transition feel more natural
      const timer = setTimeout(() => {
        loadNextLyric();
      }, 1000);
      
      return () => clearTimeout(timer);
    }
  }, [audioCurrentTime, isAudioPlaying, currentLyric]);

  const formatTime = (time: number) => {
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // Determine if it's the right time to click based on beat timing
  const isBeatTime = () => {
    if (!currentLyric) return false;
    
    // Check if we're on the main beat (beat 1 of 4)
    const isMainBeat = activeBeat === 0;
    
    // Check if we're within the lyric's timing window
    const timeInLyric = audioCurrentTime - (currentLyric.startTime || 0);
    const isInTimingWindow = timeInLyric >= 0 && timeInLyric <= (currentLyric.duration || 4);
    
    return isMainBeat && isInTimingWindow;
  };

  const startNewGame = async () => {
    try {
      setIsLoading(true);
      const response = await axios.post('/game/start', {
        player_name: gameState.playerName,
        difficulty: 'medium'
      });
      
      const gameData = response.data;
      sessionIdRef.current = gameData.session_id;
      setCurrentLyric(gameData);
      
      // Start game timer
      gameTimerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            endGame();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      
    } catch (error) {
      console.error('Failed to start game:', error);
      // Fallback to demo mode
      loadNextLyric();
    } finally {
      setIsLoading(false);
    }
  };

  const handleWordSelection = async (word: string) => {
    if (!currentLyric || selectedWord) return;
    
    setSelectedWord(word);
    const tapTimestamp = Date.now();
    const beatTimestamp = Date.now() + (activeBeat * 150); // Approximate beat timing
    
    try {
      const response = await axios.post('/game/choice', {
        session_id: sessionIdRef.current,
        lyric_id: currentLyric.lyric_id,
        chosen_word: word,
        tap_timestamp: tapTimestamp,
        beat_timestamp: beatTimestamp
      });
      
      const { feedback: feedbackData, metrics, speed_boost } = response.data;
      
      // Store choice data
      const choiceData = {
        lyric_id: currentLyric.lyric_id,
        chosen_word: word,
        tap_timestamp: tapTimestamp,
        beat_timestamp: beatTimestamp,
        ...metrics
      };
      setChoices(prev => [...prev, choiceData]);
      
      // Update score
      const scoreIncrease = Math.round(metrics.rhyme_accuracy * 100 + metrics.beat_accuracy * 50);
      setGameState((prev: any) => ({
        ...prev,
        currentScore: prev.currentScore + scoreIncrease
      }));
      
      // Show feedback
      setFeedback(feedbackData.message);
      setFeedbackType(feedbackData.color);
      
      // Update progress
      setGameProgress(prev => Math.min(prev + 8.33, 100)); // 12 lyrics total
      
      // Clear feedback after delay and load next lyric
      setTimeout(() => {
        setFeedback('');
        setSelectedWord(null);
        // Add a small delay before loading next lyric to give user time to see the result
        setTimeout(() => {
          loadNextLyric();
        }, 500);
      }, 1500);
      
    } catch (error) {
      console.error('Failed to submit choice:', error);
      // Fallback for demo mode
      const isCorrect = word === currentLyric.correct_rhyme;
      setFeedback(isCorrect ? 'Perfect!' : 'Try again!');
      setFeedbackType(isCorrect ? 'perfect' : 'poor');
      
      if (isCorrect) {
        setGameState((prev: any) => ({
          ...prev,
          currentScore: prev.currentScore + 100
        }));
      }
      
      setGameProgress(prev => Math.min(prev + 8.33, 100));
      
      setTimeout(() => {
        setFeedback('');
        setSelectedWord(null);
        // Add a small delay before loading next lyric
        setTimeout(() => {
          loadNextLyric();
        }, 500);
      }, 1500);
    }
  };

  const loadNextLyric = async () => {
    try {
      // R&B style lyrics timed to the beat
      const lyrics = [
        {
          lyric_id: 'lyric_1',
          lyric_text: "My heart beats like a rhythm of ___",
          options: ["love", "dove", "above"],
          correct_rhyme: "love",
          beat_timing: 1.0,
          session_id: sessionIdRef.current,
          startTime: 0, // Start immediately
          duration: 4 // 4 seconds to respond
        },
        {
          lyric_id: 'lyric_2',
          lyric_text: "Your touch feels like heaven's ___",
          options: ["glow", "flow", "show"],
          correct_rhyme: "glow",
          beat_timing: 1.2,
          session_id: sessionIdRef.current,
          startTime: 8, // Start at 8 seconds
          duration: 4
        },
        {
          lyric_id: 'lyric_3',
          lyric_text: "I'm falling deeper into your ___",
          options: ["eyes", "lies", "skies"],
          correct_rhyme: "eyes",
          beat_timing: 0.8,
          session_id: sessionIdRef.current,
          startTime: 16, // Start at 16 seconds
          duration: 4
        },
        {
          lyric_id: 'lyric_4',
          lyric_text: "The night is calling with sweet ___",
          options: ["desire", "fire", "higher"],
          correct_rhyme: "desire",
          beat_timing: 1.1,
          session_id: sessionIdRef.current,
          startTime: 24, // Start at 24 seconds
          duration: 4
        },
        {
          lyric_id: 'lyric_5',
          lyric_text: "Your love is all I ever ___",
          options: ["wanted", "needed", "dreamed"],
          correct_rhyme: "wanted",
          beat_timing: 0.9,
          session_id: sessionIdRef.current,
          startTime: 32, // Start at 32 seconds
          duration: 4
        },
        {
          lyric_id: 'lyric_6',
          lyric_text: "Together we'll reach for the ___",
          options: ["stars", "cars", "bars"],
          correct_rhyme: "stars",
          beat_timing: 1.0,
          session_id: sessionIdRef.current,
          startTime: 40, // Start at 40 seconds
          duration: 4
        },
        {
          lyric_id: 'lyric_7',
          lyric_text: "Your voice is like a melody of ___",
          options: ["gold", "soul", "whole"],
          correct_rhyme: "gold",
          beat_timing: 1.2,
          session_id: sessionIdRef.current,
          startTime: 48, // Start at 48 seconds
          duration: 4
        },
        {
          lyric_id: 'lyric_8',
          lyric_text: "I'll hold you close and never ___",
          options: ["let go", "forget", "regret"],
          correct_rhyme: "let go",
          beat_timing: 0.8,
          session_id: sessionIdRef.current,
          startTime: 56, // Start at 56 seconds
          duration: 4
        }
      ];
      
      // Find the appropriate lyric based on current audio time
      const currentTime = audioCurrentTime;
      const availableLyrics = lyrics.filter(lyric => 
        currentTime >= lyric.startTime && 
        currentTime < lyric.startTime + lyric.duration
      );
      
      if (availableLyrics.length > 0) {
        setCurrentLyric(availableLyrics[0]);
      } else {
        // If no lyric is scheduled for current time, pick a random one
        const nextLyricIndex = Math.floor(Math.random() * lyrics.length);
        setCurrentLyric(lyrics[nextLyricIndex]);
      }
      
    } catch (error) {
      console.error('Failed to load next lyric:', error);
    }
  };

  const endGame = async () => {
    if (gameTimerRef.current) clearInterval(gameTimerRef.current);
    
    // Pause audio when game ends
    pauseAudio();
    
    try {
      // Calculate final metrics
      const finalMetrics = {
        rhyme_accuracy_score: choices.reduce((sum, choice) => sum + choice.rhyme_accuracy, 0) / Math.max(choices.length, 1),
        beat_sync_accuracy: choices.reduce((sum, choice) => sum + choice.beat_accuracy, 0) / Math.max(choices.length, 1),
        tone_match_score: choices.reduce((sum, choice) => sum + choice.tone_score, 0) / Math.max(choices.length, 1),
        reaction_speed_avg: choices.reduce((sum, choice) => sum + choice.timing_offset, 0) / Math.max(choices.length, 1)
      };
      
      await axios.post('/game/end', {
        session_id: sessionIdRef.current,
        total_score: gameState.currentScore,
        final_metrics: finalMetrics
      });
      
      onEndGame(finalMetrics);
      navigate('/game-over');
      
    } catch (error) {
      console.error('Failed to end game:', error);
      navigate('/game-over');
    }
  };

  if (isLoading) {
    return (
      <GameContainer>
        <div style={{ color: 'white', fontSize: '1.5rem' }}>
          Loading game...
        </div>
      </GameContainer>
    );
  }

  return (
    <GameContainer>

      
      <ProgressContainer>
        <ProgressBar progress={gameProgress} />
      </ProgressContainer>
      
      <Timer>{timeLeft}s</Timer>
      <ScoreDisplay>Score: {gameState.currentScore}</ScoreDisplay>
      
      <AudioControls>
        <AudioButton onClick={isAudioPlaying ? pauseAudio : playAudio} isPlaying={isAudioPlaying}>
          {isAudioPlaying ? '⏸️ Pause' : '▶️ Play'}
        </AudioButton>
        <AudioButton onClick={restartAudio}>
          🔄 Restart
        </AudioButton>
        <AudioProgress>
          <AudioProgressBar progress={audioProgress} />
        </AudioProgress>
        <span style={{ color: 'white', fontSize: '0.8rem' }}>
          {formatTime(audioCurrentTime)} / {formatTime(audioDuration)}
        </span>
        <BPMControl>
          <span>BPM:</span>
          <BPMButton onClick={() => setBPM(Math.max(70, bpm - 5))}>-</BPMButton>
          <span>{bpm}</span>
          <BPMButton onClick={() => setBPM(Math.min(120, bpm + 5))}>+</BPMButton>
        </BPMControl>
      </AudioControls>
      
      <BeatIndicator isBeatTime={isBeatTime()}>
        {isBeatTime() ? 'CLICK NOW!' : 'Wait for the beat...'}
      </BeatIndicator>
      
      {currentLyric ? (
        <LyricContainer>
          <LyricText
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            {currentLyric.lyric_text}
          </LyricText>
          
          <WordOptions>
            {currentLyric.options.map((option, index) => (
              <WordOption
                key={index}
                onClick={() => handleWordSelection(option)}
                disabled={selectedWord !== null}
                isCorrect={selectedWord === option && option === currentLyric.correct_rhyme}
                isIncorrect={selectedWord === option && option !== currentLyric.correct_rhyme}
                whileHover={{ scale: selectedWord ? 1 : 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                {option}
              </WordOption>
            ))}
          </WordOptions>
        </LyricContainer>
      ) : (
        <LyricContainer>
          <LyricText
            style={{ 
              color: 'rgba(255, 255, 255, 0.7)', 
              fontSize: '1.2rem',
              fontStyle: 'italic'
            }}
          >
            {isAudioPlaying ? 'Waiting for next lyric...' : 'Start the music to begin!'}
          </LyricText>
        </LyricContainer>
      )}
      
      <BeatGrid>
        {[0, 1, 2, 3].map((beat) => (
          <BeatPulse key={beat} active={beat === activeBeat} />
        ))}
      </BeatGrid>
      
      <AudioVisualizer>
        {Array.from({ length: 16 }, (_, i) => {
          const baseLevel = audioLevel;
          const variation = Math.sin(Date.now() * 0.01 + i * 0.5) * 0.3;
          const barHeight = Math.max(0.1, Math.min(1, baseLevel + variation));
          const isActive = i === activeBeat * 4 || i === (activeBeat * 4 + 1);
          
          return (
            <AudioBar
              key={i}
              height={barHeight}
              isActive={isActive}
            />
          );
        })}
      </AudioVisualizer>
      
      <AnimatePresence>
        {feedback && (
          <Feedback
            type={feedbackType}
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={{ duration: 0.3 }}
          >
            {feedback}
          </Feedback>
        )}
      </AnimatePresence>
    </GameContainer>
  );
};

export default GameScreen; 