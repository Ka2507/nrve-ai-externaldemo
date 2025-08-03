# Audio Integration for Rhyme Racer

## Overview
The Rhyme Racer game now includes full audio integration with the "Apocalypse" track, allowing players to hear the music while playing and synchronize their rhyming choices with the beat.

## Features Added

### 1. Audio Playback Controls
- **Play/Pause Button**: Start and stop the audio track
- **Restart Button**: Reset the audio to the beginning
- **Progress Bar**: Visual indicator of current playback position
- **Time Display**: Shows current time and total duration

### 2. Beat Synchronization
- **BPM Control**: Adjustable beats per minute (60-200 BPM)
- **Visual Beat Grid**: Four-pulse beat indicator that syncs with the audio
- **Audio Visualizer**: 16-bar frequency analyzer that responds to audio levels
- **Beat Phase Detection**: Tracks which beat of the 4-beat cycle is currently active

### 3. Audio Analysis
- **Real-time Audio Level Monitoring**: Analyzes audio frequency data
- **Beat Phase Callbacks**: Provides beat timing information for game mechanics
- **Audio Context Integration**: Uses Web Audio API for advanced audio processing

## Technical Implementation

### Audio Hook (`useAudioSync`)
The game uses a custom React hook that provides:
- Audio playback state management
- Beat synchronization based on BPM
- Real-time audio analysis
- Automatic cleanup and resource management

### Audio Controls
Located at the top center of the game screen, the audio controls include:
- Play/Pause toggle with visual feedback
- Restart functionality
- Progress tracking
- BPM adjustment controls

### Visual Feedback
- **Beat Grid**: Four pulsing circles that indicate the current beat
- **Audio Visualizer**: 16 vertical bars that respond to audio frequency
- **Active Beat Highlighting**: Visual emphasis on the current beat phase

## Usage

1. **Start the Game**: Navigate to the game screen
2. **Play Audio**: Click the play button to start the music
3. **Adjust BPM**: Use the +/- buttons to match the song's actual BPM
4. **Sync with Beat**: Watch the beat grid and visualizer to understand the rhythm
5. **Choose Rhymes**: Select rhyming words that match the beat timing

## Audio File
The game uses `apocalypse-1-original-lyrics-344749.mp3` located in the `frontend/public/` directory.

## Browser Compatibility
- Requires modern browsers with Web Audio API support
- Audio context initialization requires user interaction (click/keypress)
- Fallback behavior for unsupported browsers

## Future Enhancements
- Automatic BPM detection from audio analysis
- Multiple audio track support
- Advanced beat pattern recognition
- Audio effects and filters
- Volume control and equalizer 