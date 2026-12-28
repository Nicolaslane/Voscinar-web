"use client";

import { useRef, useState } from "react";

/** Video na celú plochu: hrá samo, bez zvuku, dokola; sklenené tlačidlo zapne zvuk. */
export function VideoBublina({ src, poster }: { src: string; poster?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [zvuk, setZvuk] = useState(false);
  const prepni = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = zvuk;
    if (!zvuk) v.play().catch(() => {});
    setZvuk(!zvuk);
  };
  return (
    <>
      <video ref={ref} src={src} poster={poster} autoPlay muted loop playsInline preload="auto" className="absolute inset-0 h-full w-full object-cover object-[42%_50%]" />
      <button
        type="button"
        onClick={prepni}
        aria-label={zvuk ? "Vypnúť zvuk" : "Zapnúť zvuk"}
        className="group sklo sklo-tlacidlo absolute bottom-5 right-4 z-10 grid h-11 w-11 place-items-center rounded-full sm:bottom-7 sm:right-7"
      >
        <span className="ikona grid place-items-center">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
            <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="white" />
            {zvuk ? (
              <>
                <path d="M15.5 9a4 4 0 0 1 0 6" />
                <path d="M18 6.5a7.5 7.5 0 0 1 0 11" />
              </>
            ) : (
              <path d="m16 9.5 5 5m0-5-5 5" />
            )}
          </svg>
        </span>
      </button>
    </>
  );
}
