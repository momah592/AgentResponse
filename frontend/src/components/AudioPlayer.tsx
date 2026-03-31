import { useRef, useState, useCallback } from 'react';

interface AudioPlayerProps {
  src: string;
  label?: string;
}

export function AudioPlayer({ src, label }: AudioPlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const isSeeking = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const handleTimeUpdate = () => {
    if (audioRef.current && !isSeeking.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (audioRef.current) setDuration(audioRef.current.duration);
  };

  const commitSeek = useCallback((value: number) => {
    if (audioRef.current) {
      audioRef.current.currentTime = value;
    }
    setCurrentTime(value);
    isSeeking.current = false;
  }, []);

  const formatTime = (seconds: number) =>
    `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 space-y-2">
      {label && (
        <p className="text-sm font-medium text-gray-700">🎙️ {label}</p>
      )}

      <div className="flex items-center gap-3">
        <button
          onClick={togglePlay}
          className="text-2xl leading-none focus:outline-none"
        >
          {isPlaying ? '⏸️' : '▶️'}
        </button>

        <div className="flex-1 flex items-center gap-2">
          <span className="text-xs text-gray-500 w-10 text-right">{formatTime(currentTime)}</span>
          <input
            type="range"
            min={0}
            max={duration || 0}
            step={0.1}
            value={currentTime}
            onPointerDown={() => { isSeeking.current = true; }}
            onInput={(e) => {
              const time = Number((e.target as HTMLInputElement).value);
              setCurrentTime(time);
            }}
            onPointerUp={(e) => {
              commitSeek(Number((e.target as HTMLInputElement).value));
            }}
            onChange={() => {}}
            className="flex-1 accent-brand-blue"
          />
          <span className="text-xs text-gray-500 w-10">{formatTime(duration)}</span>
        </div>
      </div>

      <audio
        ref={audioRef}
        src={src}
        preload="auto"
        onTimeUpdate={handleTimeUpdate}
        onLoadedMetadata={handleLoadedMetadata}
        onEnded={() => setIsPlaying(false)}
      />
    </div>
  );
}