import { useCallback, useEffect, useRef, useState } from 'react';
import { LOCAL_PLAYLIST } from '../data/playlist';
import { formatDuration } from '../utils/storage';

export function useAudioPlayer() {
  const audioRef = useRef(null);
  const activeIndexRef = useRef(0);

  const [tracks] = useState(LOCAL_PLAYLIST);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
  }, [activeIndex]);

  useEffect(() => {
    const audio = new Audio(LOCAL_PLAYLIST[0].src);
    audio.preload = 'metadata';
    audioRef.current = audio;

    let lastSec = -1;
    const onTimeUpdate = () => {
      const sec = Math.floor(audio.currentTime || 0);
      if (sec !== lastSec) {
        lastSec = sec;
        setCurrentTime(sec);
      }
    };
    const onLoadedMetadata = () => setDuration(audio.duration || 0);
    const onPlay = () => setIsPlaying(true);
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      const nextIdx = (activeIndexRef.current + 1) % LOCAL_PLAYLIST.length;
      activeIndexRef.current = nextIdx;
      setActiveIndex(nextIdx);
      audio.src = LOCAL_PLAYLIST[nextIdx].src;
      audio.play().catch(() => setIsPlaying(false));
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
    };
  }, []);

  const playAt = useCallback((index) => {
    const clamped = ((index % LOCAL_PLAYLIST.length) + LOCAL_PLAYLIST.length) % LOCAL_PLAYLIST.length;
    const audio = audioRef.current;
    const track = LOCAL_PLAYLIST[clamped];
    setActiveIndex(clamped);
    activeIndexRef.current = clamped;
    setCurrentTime(0);

    if (audio && track) {
      if (!audio.src.endsWith(track.src)) {
        audio.src = track.src;
      } else {
        audio.currentTime = 0;
      }
      audio.play().catch(() => setIsPlaying(false));
    }
  }, []);

  const focusTrack = useCallback((index) => {
    const clamped = ((index % LOCAL_PLAYLIST.length) + LOCAL_PLAYLIST.length) % LOCAL_PLAYLIST.length;
    setActiveIndex(clamped);
    activeIndexRef.current = clamped;
  }, []);

  const togglePlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      const track = LOCAL_PLAYLIST[activeIndexRef.current];
      if (track && !audio.src.endsWith(track.src)) {
        audio.src = track.src;
      }
      audio.play().catch(() => setIsPlaying(false));
    } else {
      audio.pause();
    }
  }, []);

  const nextTrack = useCallback(() => {
    playAt(activeIndexRef.current + 1);
  }, [playAt]);

  const prevTrack = useCallback(() => {
    playAt(activeIndexRef.current - 1);
  }, [playAt]);

  // Media Session API for lock-screen & keyboard controls
  useEffect(() => {
    if (!('mediaSession' in navigator)) return;
    const track = tracks[activeIndex];
    if (!track) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist,
        album: 'heyme'
      });
      navigator.mediaSession.setActionHandler('play', togglePlay);
      navigator.mediaSession.setActionHandler('pause', togglePlay);
      navigator.mediaSession.setActionHandler('nexttrack', nextTrack);
      navigator.mediaSession.setActionHandler('previoustrack', prevTrack);
    } catch {
      // Ignore unsupported MediaSession edge cases
    }
  }, [tracks, activeIndex, togglePlay, nextTrack, prevTrack]);

  return {
    tracks,
    activeIndex,
    setActiveIndex: focusTrack,
    activeTrack: tracks[activeIndex] || tracks[0],
    isPlaying,
    currentTime,
    duration,
    formattedTime: formatDuration(currentTime),
    formattedDuration: duration > 0 ? formatDuration(duration) : '--:--',
    playAt,
    togglePlay,
    nextTrack,
    prevTrack
  };
}
