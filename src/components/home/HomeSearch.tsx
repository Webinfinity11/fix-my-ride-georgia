import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X } from "lucide-react";

/** The search field of the home page: it opens the catalogue with the typed words. */
export default function HomeSearch() {
  const navigate = useNavigate();
  const [term, setTerm] = useState("");

  return (
    <form
      role="search"
      className="relative"
      onSubmit={(event) => {
        event.preventDefault();
        const query = term.trim();
        navigate(query ? `/services?q=${encodeURIComponent(query)}` : "/services");
      }}
    >
      <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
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
