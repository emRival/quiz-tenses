// File: src/App.jsx
import React, { useState, useEffect, useRef } from 'react';
import { quizData, levelLabels } from './data'; // <-- IMPORT DATA DARI FILE TERPISAH
import { Volume2, VolumeX, ArrowRight, RotateCcw, Eye, Play } from 'lucide-react';

// --- FUNGSI PENGACAK (FISHER-YATES SHUFFLE) ---
const shuffleArray = (array) => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// --- AUDIO ENGINE ---
class SoundEngine {
  constructor() {
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.muted = false;
  }
  resume() { if (this.ctx.state === 'suspended') this.ctx.resume(); }
  toggleMute() { this.muted = !this.muted; return this.muted; }
  playTone(frequency, type, duration, vol = 0.1) {
    if (this.muted) return;
    this.resume();
    const oscillator = this.ctx.createOscillator();
    const gainNode = this.ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gainNode.gain.setValueAtTime(vol, this.ctx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
    oscillator.connect(gainNode);
    gainNode.connect(this.ctx.destination);
    oscillator.start();
    oscillator.stop(this.ctx.currentTime + duration);
  }
  click() { this.playTone(600, 'square', 0.05, 0.05); }
}

export default function App() {
  const [gameState, setGameState] = useState('start');
  const [level, setLevel] = useState('easy');
  const [shuffledQuestions, setShuffledQuestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const soundEngine = useRef(null);

  useEffect(() => {
    soundEngine.current = new SoundEngine();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
  }, []);

  const speakText = (text) => {
    if (isMuted || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.70;

    const voices = window.speechSynthesis.getVoices();
    let maleVoice = voices.find(v => v.lang.startsWith('en') && /(male|david|daniel|guy|james|matthew|brian)/i.test(v.name));
    if (!maleVoice) maleVoice = voices.find(v => v.lang.startsWith('en') && !/(female|zira|samantha|victoria|siri|karen)/i.test(v.name));
    if (maleVoice) utterance.voice = maleVoice;

    window.speechSynthesis.speak(utterance);
  };

  const initGame = (selectedLvl) => {
    soundEngine.current.resume();
    soundEngine.current.click();

    // Memanggil quizData dari data.js
    const randomizedQuestions = shuffleArray(quizData[selectedLvl]);

    setLevel(selectedLvl);
    setShuffledQuestions(randomizedQuestions);
    setGameState('playing');
    setCurrentIdx(0);
    setIsRevealed(false);
  };

  const toggleMute = () => {
    const muted = soundEngine.current.toggleMute();
    setIsMuted(muted);
    if (muted) window.speechSynthesis.cancel();
    else soundEngine.current.click();
  };

  const handleReveal = () => {
    soundEngine.current.click();
    setIsRevealed(true);
  };

  const handleNext = () => {
    soundEngine.current.click();
    window.speechSynthesis.cancel();
    if (currentIdx < shuffledQuestions.length - 1) {
      setCurrentIdx(prev => prev + 1);
      setIsRevealed(false);
    } else {
      setGameState('result');
    }
  };

  // --- RENDERERS ---
  const renderStart = () => (
    <div className="flex flex-col items-center justify-start h-full text-center space-y-6 animate-fade-in w-full max-w-4xl mx-auto overflow-y-auto pb-12 pt-8 px-4">
      <div className="shrink-0">
        <h1 className="text-4xl md:text-6xl font-black tracking-tighter uppercase border-b-8 border-black pb-2 mb-2">
          Tense<br />Transform
        </h1>
        <p className="text-lg md:text-xl font-medium tracking-widest text-gray-600 uppercase">Flashcard Mode</p>
      </div>
      <p className="max-w-xl text-gray-500 mb-2 shrink-0">Pilih mode/level untuk memulai sesi. Soal akan diacak otomatis.</p>

      <div className="w-full space-y-8 text-left">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border-4 border-black p-4 bg-gray-50">
            <h3 className="text-xl font-black uppercase mb-4 text-center border-b-2 border-gray-300 pb-2">Level Dasar</h3>
            <button onClick={() => initGame('easy')} className="w-full group px-4 py-6 border-4 border-black flex flex-col items-center gap-1 hover:bg-black hover:text-white transition-colors active:scale-95 bg-white">
              <span className="text-2xl font-black uppercase">EASY</span>
              <span className="text-xs font-bold text-gray-500 group-hover:text-gray-300">(Present ↔ Past)</span>
            </button>
          </div>
          <div className="border-4 border-black p-4 bg-gray-50">
            <h3 className="text-xl font-black uppercase mb-4 text-center border-b-2 border-gray-300 pb-2">Level Campuran Lanjutan</h3>
            <button onClick={() => initGame('hard')} className="w-full group px-4 py-6 border-4 border-black flex flex-col items-center gap-1 hover:bg-black hover:text-white transition-colors active:scale-95 bg-white">
              <span className="text-2xl font-black uppercase">HARD</span>
              <span className="text-xs font-bold text-gray-500 group-hover:text-gray-300">(Mix 6 Tenses)</span>
            </button>
          </div>
        </div>

        <div className="border-4 border-black p-6 bg-gray-50">
          <h3 className="text-2xl font-black uppercase mb-6 text-center border-b-2 border-gray-300 pb-2">MEDIUM (Pilih Mode Spesifik)</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <button onClick={() => initGame('medium_1')} className="group px-4 py-6 border-4 border-black flex flex-col items-center justify-center gap-1 hover:bg-black hover:text-white transition-colors active:scale-95 bg-white text-center">
              <span className="text-xl font-black uppercase">MODE 1</span>
              <span className="text-sm font-bold text-gray-500 group-hover:text-gray-300">Present ↔ Future</span>
            </button>
            <button onClick={() => initGame('medium_2')} className="group px-4 py-6 border-4 border-black flex flex-col items-center justify-center gap-1 hover:bg-black hover:text-white transition-colors active:scale-95 bg-white text-center">
              <span className="text-xl font-black uppercase">MODE 2</span>
              <span className="text-sm font-bold text-gray-500 group-hover:text-gray-300">Past ↔ Future</span>
            </button>
            <button onClick={() => initGame('medium_3')} className="group px-4 py-6 border-4 border-black flex flex-col items-center justify-center gap-1 hover:bg-black hover:text-white transition-colors active:scale-95 bg-white text-center">
              <span className="text-xl font-black uppercase">MODE 3</span>
              <span className="text-sm font-bold text-gray-500 group-hover:text-gray-300">Present ↔ Pres. Cont.</span>
            </button>
            <button onClick={() => initGame('medium_4')} className="group px-4 py-6 border-4 border-black flex flex-col items-center justify-center gap-1 hover:bg-black hover:text-white transition-colors active:scale-95 bg-white text-center">
              <span className="text-xl font-black uppercase">MODE 4</span>
              <span className="text-sm font-bold text-gray-500 group-hover:text-gray-300">Present ↔ Past Cont.</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderPlaying = () => {
    const q = shuffledQuestions[currentIdx];
    if (!q) return null;

    return (
      <div className="flex flex-col h-full max-w-4xl w-full mx-auto animate-fade-in relative pt-4">
        <div className="flex justify-between items-center mb-8 pb-4 border-b-2 border-black">
          <div className="font-bold tracking-widest text-lg md:text-xl uppercase">LEVEL: {levelLabels[level]}</div>
          <div className="font-bold tracking-widest text-lg md:text-xl shrink-0 ml-4">SOAL {currentIdx + 1}/{shuffledQuestions.length}</div>
        </div>

        <div className="flex-grow flex flex-col justify-center mb-8">
          <div className="bg-black text-white px-6 py-2 self-start font-bold uppercase tracking-widest text-lg mb-8 shadow-[4px_4px_0_0_rgba(0,0,0,0.2)]">
            {q.instruction}
          </div>

          <div className="flex items-start justify-between gap-6 mb-12">
            <h2 className="text-4xl md:text-5xl font-black leading-tight text-gray-900">"{q.base}"</h2>
            <button onClick={() => speakText(q.base)} className="p-4 border-4 border-black hover:bg-black hover:text-white transition-colors flex-shrink-0 rounded-xl">
              <Volume2 size={32} />
            </button>
          </div>

          {!isRevealed ? (
            <div className="flex justify-center mt-8">
              <button onClick={handleReveal} className="group relative px-12 py-6 bg-black text-white text-2xl font-bold uppercase tracking-widest overflow-hidden transition-transform active:scale-95 flex items-center gap-4 rounded-xl shadow-[6px_6px_0_0_rgba(0,0,0,0.3)] hover:shadow-none hover:translate-x-[6px] hover:translate-y-[6px]">
                <Eye size={32} /> Tampilkan Jawaban
              </button>
            </div>
          ) : (
            <div className="animate-slide-up bg-gray-50 border-4 border-black p-8 rounded-xl shadow-[8px_8px_0_0_rgba(0,0,0,1)]">
              <div className="text-sm font-bold uppercase tracking-widest text-gray-500 mb-4 border-b-2 border-gray-200 pb-2">Jawaban Benar:</div>
              <div className="flex items-start justify-between gap-4 mb-6">
                <h3 className="text-3xl md:text-4xl font-black capitalize text-black">"{q.answers[0]}."</h3>
                <button onClick={() => speakText(q.answers[0])} className="p-3 border-2 border-black hover:bg-black hover:text-white transition-colors flex-shrink-0 rounded-xl">
                  <Volume2 size={24} />
                </button>
              </div>
              <div className="bg-white p-6 border-l-8 border-black text-xl text-gray-700 shadow-inner">
                <span className="font-bold">💡 Tips:</span> {q.hint}
              </div>
              <div className="mt-10 flex justify-end">
                <button onClick={handleNext} className="px-8 py-4 bg-black text-white font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-gray-800 transition-colors active:scale-95 text-xl rounded-xl">
                  {currentIdx < shuffledQuestions.length - 1 ? 'Selanjutnya' : 'Selesai'} <ArrowRight size={24} />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderResult = () => (
    <div className="flex flex-col items-center justify-center h-full text-center animate-fade-in space-y-8">
      <div>
        <h2 className="text-3xl font-bold uppercase tracking-widest text-gray-500 mb-2">Sesi Latihan</h2>
        <h1 className="text-5xl md:text-7xl font-black uppercase border-y-8 border-black py-4 px-4">{levelLabels[level]} SELESAI</h1>
      </div>
      <p className="text-xl md:text-2xl max-w-md">Kerja bagus! Sesi tanya jawab lisan tentang perubahan tenses telah berakhir.</p>
      <button onClick={() => setGameState('start')} className="mt-8 px-8 py-4 border-4 border-black font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-black hover:text-white transition-colors active:scale-95 rounded-xl">
        <RotateCcw size={20} /> Kembali ke Menu Level
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-white text-black font-sans selection:bg-black selection:text-white p-4 md:p-8 flex flex-col">
      <div className="flex justify-end mb-4 relative z-10">
        <button onClick={toggleMute} className="p-3 border-2 border-transparent hover:border-black transition-colors rounded-full">
          {isMuted ? <VolumeX size={24} /> : <Volume2 size={24} />}
        </button>
      </div>
      <div className="flex-grow flex items-center justify-center">
        {gameState === 'start' && renderStart()}
        {gameState === 'playing' && renderPlaying()}
        {gameState === 'result' && renderResult()}
      </div>
    </div>
  );
}