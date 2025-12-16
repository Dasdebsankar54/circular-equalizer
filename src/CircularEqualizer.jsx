import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2 } from 'lucide-react';

const CircularEqualizer = () => {
  const canvasRef = useRef(null);
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState('');
  const [volume, setVolume] = useState(0);
  
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const dataArrayRef = useRef(null);
  const sourceRef = useRef(null);
  const animationRef = useRef(null);

  const startAudio = async () => {
    try {
      setError('');
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false
        } 
      });

      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
      analyserRef.current = audioContextRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;
      analyserRef.current.smoothingTimeConstant = 0.8;

      sourceRef.current = audioContextRef.current.createMediaStreamSource(stream);
      sourceRef.current.connect(analyserRef.current);

      const bufferLength = analyserRef.current.frequencyBinCount;
      dataArrayRef.current = new Uint8Array(bufferLength);

      setIsListening(true);
      draw();
    } catch (err) {
      setError('Microphone access denied. Please allow microphone access.');
      console.error('Error accessing microphone:', err);
    }
  };

  const stopAudio = () => {
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    if (sourceRef.current) {
      sourceRef.current.disconnect();
    }
    if (audioContextRef.current) {
      audioContextRef.current.close();
    }
    setIsListening(false);
    setVolume(0);
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const centerX = width / 2;
    const centerY = height / 2;

    analyserRef.current.getByteFrequencyData(dataArrayRef.current);
    const avg = dataArrayRef.current.reduce((a, b) => a + b, 0) / dataArrayRef.current.length;
    setVolume(Math.round(avg / 255 * 100));

    ctx.fillStyle = 'rgba(10, 10, 30, 0.3)';
    ctx.fillRect(0, 0, width, height);

    const bars = 128;
    const radius = Math.min(width, height) / 3;
    
    for (let i = 0; i < bars; i++) {
      const dataIndex = Math.floor(i * dataArrayRef.current.length / bars);
      const value = dataArrayRef.current[dataIndex];
      const barHeight = (value / 255) * 150;
      const angle = (Math.PI * 2 * i) / bars;
      
      const x1 = centerX + Math.cos(angle) * radius;
      const y1 = centerY + Math.sin(angle) * radius;
      const x2 = centerX + Math.cos(angle) * (radius + barHeight);
      const y2 = centerY + Math.sin(angle) * (radius + barHeight);
      
      const hue = (i / bars) * 360;
      const lightness = 50 + (value / 255) * 30;
      ctx.strokeStyle = `hsl(${hue}, 100%, ${lightness}%)`;
      ctx.lineWidth = 3;
      
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(centerX, centerY, radius - 10, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(100, 200, 255, 0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();

    const pulseRadius = radius - 20 + (avg / 255) * 30;
    const gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, pulseRadius);
    gradient.addColorStop(0, `rgba(100, 200, 255, ${avg / 255 * 0.5})`);
    gradient.addColorStop(1, 'rgba(100, 200, 255, 0)');
    
    ctx.beginPath();
    ctx.arc(centerX, centerY, pulseRadius, 0, Math.PI * 2);
    ctx.fillStyle = gradient;
    ctx.fill();

    animationRef.current = requestAnimationFrame(draw);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    }
    return () => {
      stopAudio();
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex flex-col items-center justify-center p-8">
      <div className="w-full max-w-4xl">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">
            Circular Audio Equalizer
          </h1>
          <p className="text-gray-300">
            Real-time frequency visualization using Web Audio API
          </p>
        </div>

        <div className="bg-slate-800/50 backdrop-blur-lg rounded-2xl p-8 shadow-2xl border border-slate-700">
          <canvas
            ref={canvasRef}
            className="w-full h-96 rounded-lg bg-slate-950"
            style={{ imageRendering: 'crisp-edges' }}
          />

          <div className="mt-6 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={isListening ? stopAudio : startAudio}
                className={`flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all ${
                  isListening
                    ? 'bg-red-500 hover:bg-red-600 text-white'
                    : 'bg-blue-500 hover:bg-blue-600 text-white'
                }`}
              >
                {isListening ? (
                  <>
                    <MicOff size={20} />
                    Stop
                  </>
                ) : (
                  <>
                    <Mic size={20} />
                    Start
                  </>
                )}
              </button>

              {isListening && (
                <div className="flex items-center gap-2 text-green-400 animate-pulse">
                  <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                  <span className="font-medium">Listening...</span>
                </div>
              )}
            </div>

            {isListening && (
              <div className="flex items-center gap-3">
                <Volume2 className="text-blue-400" size={24} />
                <div className="w-32 h-2 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-green-500 via-yellow-500 to-red-500 transition-all duration-100"
                    style={{ width: `${volume}%` }}
                  ></div>
                </div>
                <span className="text-white font-mono w-12">{volume}%</span>
              </div>
            )}
          </div>

          {error && (
            <div className="mt-4 p-4 bg-red-500/20 border border-red-500 rounded-lg text-red-300">
              {error}
            </div>
          )}
        </div>

        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-800/30 backdrop-blur rounded-lg p-4 border border-slate-700">
            <h3 className="text-blue-400 font-semibold mb-2">FFT Size</h3>
            <p className="text-gray-300 text-sm">256 samples for frequency analysis</p>
          </div>
          <div className="bg-slate-800/30 backdrop-blur rounded-lg p-4 border border-slate-700">
            <h3 className="text-green-400 font-semibold mb-2">Frequency Bars</h3>
            <p className="text-gray-300 text-sm">128 bars in circular layout</p>
          </div>
          <div className="bg-slate-800/30 backdrop-blur rounded-lg p-4 border border-slate-700">
            <h3 className="text-purple-400 font-semibold mb-2">Frame Rate</h3>
            <p className="text-gray-300 text-sm">60 FPS using requestAnimationFrame</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CircularEqualizer;