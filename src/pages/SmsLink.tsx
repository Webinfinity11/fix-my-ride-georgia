import { useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { useNavigate, useParams } from "react-router-dom";
import { growthDb } from "@/lib/growthDb";

/** fixup.ge/s/<code>: the personal link of an SMS. Counts the opening, then moves on. */
const SmsLink = () => {
  const { code } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    // A slow or failed count must not leave the visitor on an empty page.
    const timer = setTimeout(() => { if (!cancelled) { cancelled = true; navigate("/", { replace: true }); } }, 6000);
    growthDb.rpc("record_sms_click", { p_code: code }).then(({ data }) => {
      if (cancelled) return;
      cancelled = true;
      const target = data as { path?: string; mechanic_id?: string | null } | null;
      // The owner opening their own page is not a profile view.
      if (target?.mechanic_id) sessionStorage.setItem(`mpv_${target.mechanic_id}`, "1");
      navigate(target?.path ?? "/", { replace: true });
    });
    return () => { cancelled = true; clearTimeout(timer); };
  }, [code, navigate]);

  return (
    <div role="status" className="flex min-h-[50vh] items-center justify-center">
      <Helmet><meta name="robots" content="noindex, nofollow" /></Helmet>
      <span className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" aria-hidden="true" />
      <span className="sr-only">იტვირთება...</span>
    </div>
  );
};

export default SmsLink;
