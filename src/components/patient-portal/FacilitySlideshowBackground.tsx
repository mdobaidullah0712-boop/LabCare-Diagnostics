import React, { useState, useEffect, useRef } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Play, 
  Pause, 
  Maximize2, 
  X, 
  Sparkles, 
  ShieldCheck, 
  Camera,
  CheckCircle2
} from 'lucide-react';
import { FACILITY_SLIDES, SlideItem } from '../../data/slidesData';

interface Props {
  children: React.ReactNode;
}

export const FacilitySlideshowBackground: React.FC<Props> = ({ children }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [galleryModalOpen, setGalleryModalOpen] = useState(false);
  const [modalIndex, setModalIndex] = useState(0);

  const SLIDE_DURATION = 5000; // 5 seconds view per slide
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Auto-switch slide every 5 seconds without tearing down interval on every slide transition
  useEffect(() => {
    if (!isPlaying) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % FACILITY_SLIDES.length);
    }, SLIDE_DURATION);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isPlaying]);

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % FACILITY_SLIDES.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + FACILITY_SLIDES.length) % FACILITY_SLIDES.length);
  };

  const currentSlide = FACILITY_SLIDES[currentIndex];

  return (
    <div className="relative overflow-hidden bg-slate-950 text-white min-h-[620px] flex flex-col justify-between">
      
      {/* BACKGROUND IMAGES (CROSS-FADE 5 SECONDS — renders only active & adjacent slides for smooth 60fps scrolling) */}
      <div className="absolute inset-0 z-0 pointer-events-none select-none overflow-hidden">
        {FACILITY_SLIDES.map((slide, idx) => {
          const isActive = idx === currentIndex;
          const total = FACILITY_SLIDES.length;
          const prevIdx = (currentIndex - 1 + total) % total;
          const nextIdx = (currentIndex + 1) % total;
          if (!isActive && idx !== prevIdx && idx !== nextIdx) {
            return null;
          }
          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                isActive ? 'opacity-100' : 'opacity-0'
              }`}
            >
              <img
                src={slide.image}
                alt={slide.title}
                className="w-full h-full object-cover object-center"
                decoding="async"
                loading={idx === 0 ? 'eager' : 'lazy'}
              />
            </div>
          );
        })}

        {/* Cinematic Gradient Overlays to guarantee text & card readability */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-slate-950/85" />
        <div className="absolute inset-0 bg-radial-gradient from-transparent via-slate-950/50 to-slate-950/90" />
      </div>

      {/* HERO MAIN CONTENT & SEARCH CARD INJECTED HERE */}
      <div className="relative z-10 flex-1 flex flex-col justify-center py-8 sm:py-12">
        {children}
      </div>

      {/* BOTTOM SLIDESHOW CONTROLS & 5-SECOND PROGRESS BARS */}
      <div className="relative z-10 pb-6 pt-2 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="bg-slate-900/85 backdrop-blur-md border border-slate-800 rounded-2xl p-3 sm:p-4 shadow-2xl flex flex-wrap items-center justify-between gap-4">
          
          {/* Left: Prev / Next Navigation & Play/Pause */}
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
              title="Previous photo"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              onClick={() => setIsPlaying(!isPlaying)}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition flex items-center gap-1 text-xs"
              title={isPlaying ? "Pause auto-switch (5s)" : "Resume auto-switch (5s)"}
            >
              {isPlaying ? (
                <>
                  <Pause className="w-3.5 h-3.5 text-teal-400" />
                  <span className="hidden sm:inline text-[11px] font-mono">Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="hidden sm:inline text-[11px] font-mono">Play</span>
                </>
              )}
            </button>

            <button
              onClick={handleNext}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
              title="Next photo"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Center: 7 Slide Indicator Progress Bars (5s interval visualizer) */}
          <div className="flex items-center gap-2 flex-1 max-w-md justify-center">
            {FACILITY_SLIDES.map((slide, idx) => {
              const isActive = idx === currentIndex;
              return (
                <button
                  key={slide.id}
                  onClick={() => setCurrentIndex(idx)}
                  className="flex-1 group py-1"
                  title={`${slide.id}. ${slide.title}`}
                >
                  <div className="relative h-1.5 rounded-full overflow-hidden bg-slate-700/80 transition-all duration-300 group-hover:h-2">
                    {isActive ? (
                      <div 
                        key={`${currentIndex}-${isPlaying}`}
                        className={`h-full bg-gradient-to-r from-blue-500 to-teal-400 rounded-full ${
                          isPlaying ? 'animate-progress-5s' : 'w-full'
                        }`}
                      />
                    ) : (
                      <div className="h-full bg-transparent group-hover:bg-slate-600 rounded-full" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Current Slide Details & Fullscreen trigger */}
          <div className="flex items-center gap-3">
            <div className="hidden lg:block text-right">
              <div className="text-[11px] font-bold text-slate-200">
                {currentSlide.title}
              </div>
              <div className="text-[10px] text-slate-400">
                Photo {currentIndex + 1} of 7 • Auto-rotates every 5s
              </div>
            </div>

            <button
              onClick={() => {
                setModalIndex(currentIndex);
                setGalleryModalOpen(true);
              }}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
              title="Open full-screen photo gallery"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>

        </div>
      </div>

      {/* FULLSCREEN PHOTO GALLERY MODAL (ALL 7 PHOTOS) */}
      {galleryModalOpen && (
        <div 
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex flex-col justify-between p-4 sm:p-6 animate-in fade-in duration-200"
          onClick={() => setGalleryModalOpen(false)}
        >
          {/* Gallery Header */}
          <div 
            className="flex items-center justify-between text-white border-b border-slate-800 pb-4 max-w-6xl mx-auto w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <span className="text-xs font-bold text-teal-400 uppercase tracking-wider block">
                LabCare Diagnostics & Research Centre
              </span>
              <h3 className="text-base sm:text-lg font-bold text-white">
                {FACILITY_SLIDES[modalIndex].title}
              </h3>
            </div>
            
            <button
              onClick={() => setGalleryModalOpen(false)}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Gallery Image Display */}
          <div 
            className="flex-1 flex items-center justify-center max-w-5xl mx-auto w-full my-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={FACILITY_SLIDES[modalIndex].image}
              alt={FACILITY_SLIDES[modalIndex].title}
              className="max-h-[65vh] w-auto max-w-full rounded-2xl shadow-2xl object-contain border border-slate-800"
            />

            {/* Left / Right arrows inside modal */}
            <button
              onClick={() => setModalIndex((prev) => (prev - 1 + FACILITY_SLIDES.length) % FACILITY_SLIDES.length)}
              className="absolute left-2 sm:left-4 p-3 rounded-full bg-slate-900/80 hover:bg-slate-800 text-white transition shadow-lg"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <button
              onClick={() => setModalIndex((prev) => (prev + 1) % FACILITY_SLIDES.length)}
              className="absolute right-2 sm:right-4 p-3 rounded-full bg-slate-900/80 hover:bg-slate-800 text-white transition shadow-lg"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>

          {/* Gallery Thumbnails Strip */}
          <div 
            className="max-w-4xl mx-auto w-full overflow-x-auto py-2 custom-scrollbar flex items-center justify-center gap-2 sm:gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            {FACILITY_SLIDES.map((slide, idx) => (
              <button
                key={slide.id}
                onClick={() => setModalIndex(idx)}
                className={`relative rounded-xl overflow-hidden shrink-0 transition-all border-2 ${
                  idx === modalIndex ? 'border-teal-400 scale-105 shadow-lg' : 'border-slate-800 opacity-60 hover:opacity-100'
                }`}
              >
                <img
                  src={slide.image}
                  alt={slide.title}
                  className="w-16 h-12 sm:w-20 sm:h-14 object-cover"
                />
                <span className="absolute bottom-0.5 right-1 text-[9px] font-bold text-white bg-black/60 px-1 rounded">
                  {idx + 1}
                </span>
              </button>
            ))}
          </div>

        </div>
      )}

    </div>
  );
};
