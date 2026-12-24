import { useEffect, useState } from 'react';

interface SplashScreenProps {
  onDone: () => void;
}

export function SplashScreen({ onDone }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setExiting(true), 680);
    const doneTimer = window.setTimeout(() => onDone(), 980);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onDone]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-black text-white ${
        exiting ? 'splash-fade' : ''
      }`}
      role="presentation"
      onClick={onDone}
    >
      <div className="splash-mark flex flex-col items-center gap-5">
        <div className="relative h-24 w-24 overflow-hidden rounded-[26px] border border-white/10 shadow-2xl shadow-[#2E9BFF]/15">
          <img
            src="/src/assets/images/zixu_app_icon_1797954019441.jpg"
            alt="ZIXU CALLATOR icon"
            className="h-full w-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="flex flex-col items-center gap-1.5 text-center">
          <h1 className="text-xl font-semibold tracking-[0.18em] text-[#F4F7FB]">
            ZIXU CALLATOR
          </h1>
          <p className="text-xs tracking-[0.08em] text-[#94A3B8]">
            Scientific Precision
          </p>
        </div>
      </div>
    </div>
  );
}
