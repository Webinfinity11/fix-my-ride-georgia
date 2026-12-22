import { useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import { detectLangFromPathname, getHreflangAlternates } from '@/i18n/translations';

interface SEOHeadProps {
  title: string;
  description: string;
  keywords?: string;
  image?: string;
  url?: string;
  type?: 'website' | 'article' | 'profile';
  structuredData?: object;
  canonical?: string;
  noindex?: boolean;
}

const SEOHead = ({
  title,
  description,
  keywords,
  image,
  url,
  type = 'website',
  structuredData,
  canonical,
  noindex = false,
}: SEOHeadProps) => {
  const baseUrl = 'https://fixup.ge';
  const defaultImage = `${baseUrl}/fixup-og-image.jpg`;

  const getCanonicalUrl = () => {
    if (canonical) return canonical;
    if (url) return url.startsWith('http') ? url : `${baseUrl}${url}`;
    if (typeof window !== 'undefined') {
      return `${baseUrl}${window.location.pathname}`;
    }
    return baseUrl;
  };

  const canonicalUrl = getCanonicalUrl();
  const pageUrl = url || canonicalUrl;

  let pathname = '/';
  try {
    pathname = new URL(canonicalUrl).pathname;
  } catch {
    pathname = '/';
  }
  const lang = detectLangFromPathname(pathname);
  const ogLocale = lang === 'en' ? 'en_US' : lang === 'ru' ? 'ru_RU' : 'ka_GE';
  const siteSuffix = lang === 'ka' ? 'ავტოხელოსანი' : 'FixUp.ge';
  const fullTitle = /ავტოხელოსან|fixup/i.test(title) ? title : `${title} | ${siteSuffix}`;
  const imageUrl = image || defaultImage;
  const alts = getHreflangAlternates(canonicalUrl);

  // Remove any static pre-hydration canonical/hreflang/og:url tags that lack
  // react-helmet-async's data-rh attribute so <head> never holds duplicates.
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const stale = document.head.querySelectorAll(
      'link[rel="canonical"]:not([data-rh]), link[rel="alternate"][hreflang]:not([data-rh]), meta[property="og:url"]:not([data-rh])',
    );
    stale.forEach((el) => el.remove());
  }, [canonicalUrl]);

  return (
    <Helmet htmlAttributes={{ lang }}>
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      {keywords && <meta name="keywords" content={keywords} />}
      <meta
        name="robots"
        content={
          noindex
            ? 'noindex, follow'
            : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
        }
      />
      <meta name="author" content={siteSuffix} />
      <meta name="language" content={lang} />

      <link rel="canonical" href={canonicalUrl} />

      {/* Bidirectional hreflang for ka-ge, en, ru and x-default */}
      <link rel="alternate" hrefLang="ka-ge" href={alts.ka} />
      {alts.en && <link rel="alternate" hrefLang="en" href={alts.en} />}
      {alts.ru && <link rel="alternate" hrefLang="ru" href={alts.ru} />}
      <link rel="alternate" hrefLang="x-default" href={alts.ka} />

      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={type} />
      <meta property="og:url" content={pageUrl} />
      <meta property="og:image" content={imageUrl} />
      <meta property="og:image:alt" content={title} />
      <meta property="og:site_name" content={siteSuffix} />
      <meta property="og:locale" content={ogLocale} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={imageUrl} />
      <meta name="twitter:image:alt" content={title} />

      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <meta name="theme-color" content="#000000" />
      <meta httpEquiv="Content-Type" content="text/html; charset=utf-8" />

      {structuredData && <script type="application/ld+json">{JSON.stringify(structuredData)}</script>}
    </Helmet>
  );
};

export default SEOHead;
