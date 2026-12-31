import { useLayoutEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X } from "lucide-react";

/** The search field of the home page: it opens the catalogue with the typed words. */
export default function HomeSearch() {
  const navigate = useNavigate();
  const input = useRef<HTMLInputElement>(null);
  // In a slow first load the visitor can already be typing in the static form.
  const [draft] = useState(() => {
    const field = document.querySelector<HTMLInputElement>('form[data-home-search] input[name="q"]');
    return field && { text: field.value, focused: field === document.activeElement,
      start: field.selectionStart, end: field.selectionEnd };
  });
  const [term, setTerm] = useState(draft?.text ?? "");
  useLayoutEffect(() => {
    if (!draft?.focused || !input.current) return;
    input.current.focus({ preventScroll: true });
    input.current.setSelectionRange(draft.start, draft.end);
  }, [draft]);

  return (
    <form
      role="search"
      data-home-search=""
      action="/services"
      method="get"
      className="relative"
      onSubmit={(event) => {
        event.preventDefault();
        const query = term.trim();
        navigate(query ? `/services?q=${encodeURIComponent(query)}` : "/services");
      }}
    >
      <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={input}
        name="q"
        type="search"
        enterKeyHint="search"
        aria-label="სერვისის ძიება"
        placeholder="სახელი, ტელეფონი, №"
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        className="h-11 w-full rounded-xl border border-primary/20 bg-background pl-10 pr-24 text-base text-ink-900 placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:text-sm [&::-webkit-search-cancel-button]:hidden"
      />
      {term && (
        <button type="button" onClick={() => setTerm("")} aria-label="ძიების გასუფთავება"
          className="absolute inset-y-0 right-[4.75rem] my-auto flex h-7 w-7 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
      )}
      <button type="submit" className="absolute right-1.5 top-1/2 h-8 -translate-y-1/2 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground hover:bg-primary/90">ძებნა</button>
    </form>
  );
}
