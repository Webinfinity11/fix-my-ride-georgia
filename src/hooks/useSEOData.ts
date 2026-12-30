import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface SEOMetadata {
  id: string;
  page_type: string;
  page_id: string;
  meta_title?: string;
  meta_description?: string;
  meta_keywords?: string;
  h1_title?: string;
  h2_description?: string;
}

export const useSEOData = (pageType: string, pageId: string) => {
  const [seoData, setSeoData] = useState<SEOMetadata | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(Boolean(pageType && pageId));
    const fetchSEOData = async () => {
      if (!pageType || !pageId) {
        setLoading(false);
        return;
      }

      try {
        const { data, error } = await supabase
          .from('seo_metadata')
          .select('*')
          .eq('page_type', pageType)
          .eq('page_id', pageId)
          .abortSignal(controller.signal)
          .maybeSingle();

        if (error) {
          throw error;
        }

        if (!controller.signal.aborted) setSeoData(data);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error('Error fetching SEO data:', error);
        setSeoData(null);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    void fetchSEOData();
    return () => controller.abort();
  }, [pageType, pageId]);

  const current = seoData?.page_type === pageType && seoData.page_id === pageId;
  return { seoData: current ? seoData : null, loading };
};
