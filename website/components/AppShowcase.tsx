import { useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/dist/ScrollTrigger';
import { SHOWCASE } from '../lib/site';

gsap.registerPlugin(ScrollTrigger);
// Only loaded when the showcase is a Lottie file.
const Lottie = dynamic(() => import('lottie-react').then((m) => m.Lottie), { ssr: false });

// A phone that plays the Jitter animation (or shows a screenshot until it's ready).
export default function AppShowcase() {
  const phone = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = phone.current;
    if (!el) return;
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference) and (min-width: 860px)', () => {
      gsap.fromTo(
        el,
        { y: 60, rotate: 3 },
        { y: -60, rotate: -2, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } }
      );
    });
    return () => mm.revert();
  }, []);

  return (
    <div className="phone" ref={phone}>
      <div className="phone-screen">
        {SHOWCASE.type === 'image' && <img src={SHOWCASE.src} alt={SHOWCASE.alt} />}
        {SHOWCASE.type === 'video' && (
          <video src={SHOWCASE.src} poster={SHOWCASE.poster} autoPlay muted loop playsInline aria-label="Rotara app walkthrough" />
        )}
        {SHOWCASE.type === 'lottie' && <Lottie src={SHOWCASE.src} autoplay loop />}
      </div>
    </div>
  );
}
