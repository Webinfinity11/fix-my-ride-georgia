import { useEffect, type RefObject } from "react";

// Native lazy loading fetches most of a long horizontal strip on mobile.
// Keep its links and fixed image boxes in HTML. Load the next few columns
// before they scroll into view, even when a visitor jumps to the end.
export function useStripImages(track: RefObject<HTMLElement>, items: string) {
  useEffect(() => {
    const root = track.current;
    if (!root || window.__fixupPrerenderCapture) return;
    const pending = root.querySelectorAll<HTMLImageElement>("img[data-strip-src]:not([src])");
    if (!pending.length) return;
    const load = (image: HTMLImageElement) => { image.src = image.dataset.stripSrc!; };
    if (typeof IntersectionObserver === "undefined") {
      pending.forEach(load);
      return;
    }
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        load(entry.target as HTMLImageElement);
        observer.unobserve(entry.target);
      }
    }, { root, rootMargin: "0px 240px" });
    pending.forEach(image => observer.observe(image));
    return () => observer.disconnect();
  }, [track, items]);
}
