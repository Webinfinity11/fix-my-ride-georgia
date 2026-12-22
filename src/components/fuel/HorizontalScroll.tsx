import { useEffect, useRef, useState, type HTMLAttributes } from 'react';

/** Edge fades and a scroll action appear only while more content is available. */
export default function HorizontalScroll({ children, className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  const ref = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let rafId = 0;
    const measure = () => {
      rafId = 0;
      const left = node.scrollLeft > 2;
      const right = node.scrollWidth - node.clientWidth - node.scrollLeft > 2;
      setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
    };
    const schedule = () => {
      if (!rafId) rafId = requestAnimationFrame(measure);
    };
    schedule();
    node.addEventListener('scroll', schedule, { passive: true });
    const observer = new ResizeObserver(schedule);
    observer.observe(node);
    const mutation = new MutationObserver(schedule);
    mutation.observe(node, { childList: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      node.removeEventListener('scroll', schedule);
      observer.disconnect();
      mutation.disconnect();
    };
  }, []);

  const mask =
    edges.left || edges.right
      ? `linear-gradient(to right, ${edges.left ? 'transparent, black 24px' : 'black'}, ${edges.right ? 'black calc(100% - 30px), transparent' : 'black'})`
      : undefined;

  return (
    <div className="relative min-w-0">
      <div
        {...props}
        ref={ref}
        tabIndex={props.tabIndex ?? 0}
        className={`overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${className}`}
        style={mask ? { ...props.style, maskImage: mask, WebkitMaskImage: mask } : props.style}
      >
        {children}
      </div>
      {edges.right && (
        <button
          type="button"
          aria-label="გადაასქროლეთ მარჯვნივ"
          onClick={() => ref.current?.scrollBy({ left: ref.current.clientWidth * 0.7, behavior: 'smooth' })}
          className="absolute right-0 top-1/2 -translate-y-1/2 rounded-full bg-background/95 text-primary border shadow-sm h-5 w-5 flex items-center justify-center text-sm focus-visible:ring-2 focus-visible:ring-primary"
        >
          ›
        </button>
      )}
    </div>
  );
}
