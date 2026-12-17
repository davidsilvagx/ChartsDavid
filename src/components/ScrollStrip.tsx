import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * Faixa horizontal limpa: deslize com o dedo no celular e setas discretas no desktop
 * somente quando há conteúdo além da área visível — evita pílulas soltas quebrando em várias linhas.
 */
export function ScrollStrip({
  children,
  className = '',
  trackClassName = '',
  ariaLabel,
  role,
  initialAlign = 'start',
}: {
  children: ReactNode;
  className?: string;
  trackClassName?: string;
  ariaLabel?: string;
  role?: 'tablist' | 'group' | 'navigation' | 'region' | 'list';
  initialAlign?: 'start' | 'end';
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const alignedRef = useRef(false);
  const [canLeft, setCanLeft] = useState(false);
  const [canRight, setCanRight] = useState(false);

  const syncEdges = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const maxScroll = el.scrollWidth - el.clientWidth;
    setCanLeft(el.scrollLeft > 4);
    setCanRight(maxScroll - el.scrollLeft > 4);
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    if (initialAlign === 'end' && !alignedRef.current && el.scrollWidth > el.clientWidth) {
      el.scrollLeft = el.scrollWidth - el.clientWidth;
      alignedRef.current = true;
    }
    syncEdges();
    const onScroll = () => syncEdges();
    el.addEventListener('scroll', onScroll, { passive: true });
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => syncEdges());
      ro.observe(el);
      if (el.firstElementChild) ro.observe(el.firstElementChild);
    }
    window.addEventListener('resize', syncEdges, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', syncEdges);
      ro?.disconnect();
    };
  }, [syncEdges, children]);

  const scrollByDir = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const amount = Math.max(180, Math.round(el.clientWidth * 0.68));
    el.scrollBy({ left: dir * amount, behavior: 'smooth' });
  };

  return (
    <div className={`scroll-strip ${canLeft ? 'has-left' : ''} ${canRight ? 'has-right' : ''} ${className}`}>
      {canLeft && (
        <button
          type="button"
          className="scroll-strip-arrow left"
          aria-label="Rolar opções para a esquerda"
          onClick={() => scrollByDir(-1)}
        >
          <ChevronLeft size={16} />
        </button>
      )}
      <div
        ref={trackRef}
        className={`scroll-strip-track ${trackClassName}`}
        role={role}
        aria-label={ariaLabel}
      >
        {children}
      </div>
      {canRight && (
        <button
          type="button"
          className="scroll-strip-arrow right"
          aria-label="Rolar opções para a direita"
          onClick={() => scrollByDir(1)}
        >
          <ChevronRight size={16} />
        </button>
      )}
    </div>
  );
}
