import React, { useEffect, useState } from 'react';
import logoImg from '../../assets/logo.png';
import mantraAudio from '../../assets/audio/ganapati-mantra.mp3';
import { useI18n } from '../../context/I18nContext';

let mantraStarted = false;
let mantraFinished = false;
let activeAudio = null;

function startMantraOnce() {
  if (mantraStarted || mantraFinished) return Promise.resolve(true);
  if (!activeAudio) {
    activeAudio = new Audio(mantraAudio);
    activeAudio.loop = false;
    activeAudio.volume = 0.88;
    activeAudio.addEventListener('ended', () => {
      mantraFinished = true;
      activeAudio = null;
    });
  }
  return activeAudio.play().then(() => {
    mantraStarted = true;
    return true;
  });
}

export default function MantraSplash() {
  const { tr } = useI18n();
  const [phase, setPhase] = useState('showing'); // 'showing' | 'fading' | 'done'

  useEffect(() => {
    const tryPlay = () => {
      startMantraOnce()
        .then(() => {
          window.removeEventListener('pointerdown', tryPlay);
          window.removeEventListener('keydown', tryPlay);
          window.removeEventListener('touchstart', tryPlay);
        })
        .catch(() => {
          // Browser autoplay policy fallback: plays automatically on first interaction
        });
    };

    tryPlay();
    window.addEventListener('pointerdown', tryPlay, { passive: true });
    window.addEventListener('keydown', tryPlay, { passive: true });
    window.addEventListener('touchstart', tryPlay, { passive: true });

    const fadeTimer = setTimeout(() => setPhase('fading'), 1600);
    const doneTimer = setTimeout(() => setPhase('done'), 2300);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
      window.removeEventListener('pointerdown', tryPlay);
      window.removeEventListener('keydown', tryPlay);
      window.removeEventListener('touchstart', tryPlay);
    };
  }, []);

  if (phase === 'done') return null;

  const isFading = phase === 'fading';

  return (
    <div
      id="mantra-splash"
      className={`no-print pointer-events-none fixed inset-0 z-[100] flex items-center justify-center p-4 transition-all duration-700 ease-out ${
        isFading ? 'scale-105 opacity-0' : 'scale-100 opacity-100'
      }`}
      style={{
        background:
          'radial-gradient(circle at 50% 42%, rgba(212, 158, 42, 0.28) 0%, rgba(28, 21, 5, 0.90) 65%, rgba(16, 12, 3, 0.96) 100%)',
        backdropFilter: 'blur(16px)',
      }}
    >
      <div className="relative w-full max-w-sm rounded-3xl border border-amber-400/35 bg-[#231a07]/75 p-6 text-center shadow-[0_20px_60px_rgba(0,0,0,0.6)] ring-1 ring-amber-300/20 backdrop-blur-2xl sm:p-8">
        <div className="relative mx-auto mb-4 flex h-20 w-20 items-center justify-center">
          <span className="absolute inset-0 animate-ping rounded-full bg-amber-400/20" style={{ animationDuration: '2s' }} />
          <span className="absolute inset-1 rounded-full border border-amber-300/40 bg-amber-500/10" />
          <img
            src={logoImg}
            alt="Jyotish Logo"
            className="relative h-14 w-14 rounded-2xl shadow-[0_0_25px_rgba(234,179,8,0.45)]"
          />
        </div>

        <div className="mb-1 text-2xl font-bold tracking-wide text-amber-300 sm:text-3xl">
          ॐ {tr('ওঁ গণপতয়ে নমঃ')}
        </div>
        <p className="text-xs font-medium text-amber-100/80 sm:text-sm">
          {tr('জ্যোতিষ — বৈদিক কুণ্ডলী ও ভবিষ্যৎফল')}
        </p>
      </div>
    </div>
  );
}
