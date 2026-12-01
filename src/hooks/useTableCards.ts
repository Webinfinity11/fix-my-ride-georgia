import { useEffect } from "react";

/**
 * On phones the admin tables are shown as cards (see index.css). Each cell needs
 * its column's name for that, so copy the headings onto the cells.
 */
export function useTableCards(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    const label = () => {
      // role="grid" is the calendar, which has to stay a table.
      document.querySelectorAll<HTMLTableElement>('table:not([role="grid"])').forEach((table) => {
        const heads = [...table.querySelectorAll("thead th")].map((th) => th.textContent?.trim() ?? "");
        if (!heads.length) return;
        table.dataset.cards = "";
        table.querySelectorAll("tbody tr").forEach((row) => {
          [...row.children].forEach((cell, i) => {
            const name = (cell as HTMLTableCellElement).colSpan > 1 ? "" : heads[i] ?? "";
            if (cell.getAttribute("data-label") !== name) cell.setAttribute("data-label", name);
          });
        });
      });
    };
    label();
    // Rows arrive with the data and with every filter change; dialogs live in body.
    const observer = new MutationObserver(label);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    return () => observer.disconnect();
  }, [enabled]);
}
