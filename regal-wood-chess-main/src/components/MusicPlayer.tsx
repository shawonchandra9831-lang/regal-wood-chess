import { useState, useEffect, useRef, useCallback } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { Button } from './ui/button';
import { useGameSettings } from '@/contexts/GameSettingsContext';

export const MusicPlayer = () => {
  const { settings } = useGameSettings();
  const [isPlaying, setIsPlaying] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const intervalRef = useRef<number | null>(null);
  const currentStepRef = useRef(0);
  const userPausedRef = useRef(false);

  const clearLoop = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const ensureAudioGraph = useCallback(() => {
    if (typeof window === 'undefined') return null;

    const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;

    if (!audioContextRef.current) {
      audioContextRef.current = new AudioContextClass();
    }

    if (!gainRef.current && audioContextRef.current) {
      const gainNode = audioContextRef.current.createGain();
      gainNode.gain.value = 0.08;
      gainNode.connect(audioContextRef.current.destination);
      gainRef.current = gainNode;
    }

    return audioContextRef.current;
  }, []);

  const playStep = useCallback(() => {
    const audioContext = ensureAudioGraph();
    const gainNode = gainRef.current;

    if (!audioContext || !gainNode) return;

    const now = audioContext.currentTime;
    const bassLine = [110, 123.47, 130.81, 146.83];
    const melody = [220, 261.63, 293.66, 329.63, 293.66, 261.63, 246.94, 196];
    const bassFreq = bassLine[currentStepRef.current % bassLine.length];
    const melodyFreq = melody[currentStepRef.current % melody.length];

    const bassOsc = audioContext.createOscillator();
    const bassGain = audioContext.createGain();
    bassOsc.type = 'triangle';
    bassOsc.frequency.value = bassFreq;
    bassGain.gain.setValueAtTime(0.0001, now);
    bassGain.gain.exponentialRampToValueAtTime(0.05, now + 0.03);
    bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8);
    bassOsc.connect(bassGain);
    bassGain.connect(gainNode);
    bassOsc.start(now);
    bassOsc.stop(now + 0.82);

    const leadOsc = audioContext.createOscillator();
    const leadGain = audioContext.createGain();
    leadOsc.type = 'sawtooth';
    leadOsc.frequency.value = melodyFreq;
    leadGain.gain.setValueAtTime(0.0001, now);
    leadGain.gain.exponentialRampToValueAtTime(0.028, now + 0.02);
    leadGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
    leadOsc.connect(leadGain);
    leadGain.connect(gainNode);
    leadOsc.start(now);
    leadOsc.stop(now + 0.38);

    currentStepRef.current += 1;
  }, [ensureAudioGraph]);

  const stopMusic = useCallback(async () => {
    clearLoop();

    if (audioContextRef.current && audioContextRef.current.state === 'running') {
      await audioContextRef.current.suspend();
    }

    setIsPlaying(false);
  }, [clearLoop]);

  const startMusic = useCallback(async () => {
    if (!settings.masterSound) return;

    const audioContext = ensureAudioGraph();
    if (!audioContext) return;

    await audioContext.resume();
    clearLoop();
    currentStepRef.current = 0;
    playStep();
    intervalRef.current = window.setInterval(playStep, 420);
    setIsPlaying(true);
  }, [settings.masterSound, ensureAudioGraph, clearLoop, playStep]);

  useEffect(() => {
    return () => {
      clearLoop();

      if (audioContextRef.current) {
        audioContextRef.current.close().catch(() => {});
        audioContextRef.current = null;
      }

      gainRef.current = null;
    };
  }, [clearLoop]);

  useEffect(() => {
    if (!settings.masterSound) {
      stopMusic();
      return;
    }

    if (!userPausedRef.current && !isPlaying) {
      const startOnFirstInteraction = () => {
        startMusic().catch(() => {});
        window.removeEventListener('pointerdown', startOnFirstInteraction);
      };

      window.addEventListener('pointerdown', startOnFirstInteraction, { once: true });

      return () => {
        window.removeEventListener('pointerdown', startOnFirstInteraction);
      };
    }
  }, [settings.masterSound, isPlaying, startMusic, stopMusic]);

  const toggleMusic = async () => {
    if (!settings.masterSound) return;

    if (isPlaying) {
      userPausedRef.current = true;
      await stopMusic();
    } else {
      userPausedRef.current = false;
      await startMusic();
    }
  };

  return (
    <Button
      variant="outline"
      size="icon"
      onClick={toggleMusic}
      className="bg-secondary/80 backdrop-blur-sm border-border hover:bg-secondary hover:border-primary/50"
      title={isPlaying ? 'Mute music' : settings.masterSound ? 'Play music' : 'Enable sound in settings to play music'}
    >
      {isPlaying ? (
        <Volume2 className="h-4 w-4" />
      ) : (
        <VolumeX className="h-4 w-4" />
      )}
    </Button>
  );
};
