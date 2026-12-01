import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

/** Draw a long list in portions. `filters` changing starts from the top again. */
export function useShowMore<T>(list: T[] | undefined, filters: string, step = 30) {
  const [limit, setLimit] = useState(step);
  useEffect(() => setLimit(step), [filters, step]);
  const total = list?.length ?? 0;
  return {
    visible: list?.slice(0, limit),
    more: total > limit ? (
      <Button variant="outline" className="mt-3 w-full" onClick={() => setLimit(limit + step)}>
        მეტის ჩვენება ({total - limit})
      </Button>
    ) : null,
  };
}
