
import { ServiceType } from "@/hooks/useServices";
import { supabase } from '@/integrations/supabase/client';
import { createSlug, createCategorySlug, createMechanicSlug } from './slugUtils';
import { SITE_STATS } from '@/config/siteStats';

// Generate meta tags for SEO
export const generateMetaTags = (
  title: string,
  description: string,
  keywords?: string,
  image?: string,
  url?: string,
  type?: 'website' | 'article' | 'profile'
) => {
  const baseUrl = 'https://fixup.ge';
  const fullTitle = `${title} | ავტოხელოსანი`;
  const imageUrl = image || `${baseUrl}/fixup-og-image.jpg`;
  const pageUrl = url || baseUrl;

  return {
    title: fullTitle,
    description,
    keywords,
    image: imageUrl,
    url: pageUrl,
    type: type || 'website'
  };
};

// Generate structured data for different types
export const generateStructuredData = (type: string, data: any) => {
  const baseStructuredData = {
    "@context": "https://schema.org",
    "@type": type,
    ...data
  };

  switch (type) {
    case 'Organization':
      return {
        ...baseStructuredData,
        name: 'ავტოხელოსანი',
        url: "https://fixup.ge",
        logo: "https://fixup.ge/fixup-logo.jpg",
        description: 'საქართველოს სანდო ავტოსერვისების პლატფორმა',
        address: {
          "@type": "PostalAddress",
          addressCountry: "GE",
          addressLocality: "Tbilisi"
        },
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "customer service",
          telephone: "+995574047994",
          email: "info@fixup.ge",
          availableLanguage: "Georgian"
        },
        sameAs: [
          "https://www.facebook.com/FixupGeorgia",
          "https://apps.apple.com/ge/app/fixup-auto-services/id6757795136"
        ]
      };

    case 'LocalBusiness':
      return {
        ...baseStructuredData,
        "@type": "AutomotiveRepairShop",
        url: "https://fixup.ge",
        logo: "https://fixup.ge/fixup-logo.jpg",
        address: data.address ? {
          "@type": "PostalAddress",
          addressCountry: "GE",
          addressLocality: data.address.city,
          addressRegion: data.address.district,
          streetAddress: data.address.street
        } : undefined,
        geo: data.geo ? {
          "@type": "GeoCoordinates",
          latitude: data.geo.latitude,
          longitude: data.geo.longitude
        } : undefined,
        openingHours: data.openingHours || ["Mo-Fr 09:00-18:00", "Sa 09:00-16:00"],
        priceRange: data.priceRange || "$$",
        telephone: data.telephone,
        aggregateRating: data.aggregateRating ? {
          "@type": "AggregateRating",
          ratingValue: data.aggregateRating.ratingValue,
          reviewCount: data.aggregateRating.reviewCount,
          bestRating: 5,
          worstRating: 1
        } : undefined
      };

    case 'Service':
      return {
        ...baseStructuredData,
        category: data.category || "Automotive Service",
        areaServed: {
          "@type": "City",
          name: data.areaServed || "Tbilisi"
        },
        provider: data.provider ? {
          "@type": "Person",
          name: data.provider.name,
          telephone: data.provider.telephone,
          address: data.provider.address ? {
            "@type": "PostalAddress",
            addressCountry: "GE",
            addressLocality: data.provider.address.city,
            addressRegion: data.provider.address.district,
            streetAddress: data.provider.address.street
          } : undefined
        } : undefined,
        offers: data.offers ? {
          "@type": "Offer",
          price: data.offers.price || "Price on request",
          priceCurrency: "GEL",
          availability: "https://schema.org/InStock"
        } : undefined,
        aggregateRating: data.aggregateRating ? {
          "@type": "AggregateRating",
          ratingValue: data.aggregateRating.ratingValue,
          reviewCount: data.aggregateRating.reviewCount,
          bestRating: 5,
          worstRating: 1
        } : undefined
      };

    case 'Person':
      return {
        ...baseStructuredData,
        url: data.url || "https://fixup.ge",
        image: data.image || "https://fixup.ge/fixup-logo.jpg",
        jobTitle: data.jobTitle || "Automotive Mechanic",
        worksFor: {
          "@type": "Organization", 
          name: "ავტოხელოსანი",
          url: "https://fixup.ge"
        },
        address: data.address ? {
          "@type": "PostalAddress",
          addressCountry: "GE",
          addressLocality: data.address.city,
          addressRegion: data.address.district
        } : undefined,
        makesOffer: data.makesOffer ? data.makesOffer.map((offer: any) => ({
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            name: offer.name,
            description: offer.description
          },
          price: offer.price,
          priceCurrency: "GEL"
        })) : undefined,
        aggregateRating: data.aggregateRating ? {
          "@type": "AggregateRating",
          ratingValue: data.aggregateRating.ratingValue,
          reviewCount: data.aggregateRating.reviewCount,
          bestRating: 5,
          worstRating: 1
        } : undefined
      };

    default:
      return baseStructuredData;
  }
};

// Generate breadcrumb structured data
export const generateBreadcrumbStructuredData = (breadcrumbs: Array<{name: string, url: string}>) => {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbs.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url
    }))
  };
};

// Generate FAQ structured data
export const generateFAQStructuredData = (faqs: Array<{question: string, answer: string}>) => {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(faq => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer
      }
    }))
  };
};

// Add new utility functions for enhanced SEO

// Generate Product structured data for services
export const generateProductStructuredData = (service: any) => {
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": service.name,
    "description": service.description || `${service.name} - ავტოსერვისი`,
    "category": "Automotive Service",
    "brand": {
      "@type": "Brand",
      "name": "ავტოხელოსანი"
    },
    "offers": {
      "@type": "Offer",
      "price": service.price_from || "შეთანხმებით",
      "priceCurrency": "GEL",
      "availability": "https://schema.org/InStock",
      "seller": {
        "@type": "Person",
        "name": service.mechanic?.name || "ხელოსანი"
      }
    },
    "aggregateRating": service.rating ? {
      "@type": "AggregateRating",
      "ratingValue": service.rating,
      "reviewCount": service.review_count || 0,
      "bestRating": 5,
      "worstRating": 1
    } : undefined,
    "provider": {
      "@type": "Organization",
      "name": "ავტოხელოსანი",
      "url": "https://fixup.ge"
    }
  };
};

// Generate SEO-optimized titles
export const generateSEOTitle = (pageType: string, data: any, customTitle?: string) => {
  if (customTitle) return customTitle;

  switch (pageType) {
    case 'service':
      return `${data.name} - ${data.city || 'საქართველო'} | ${data.mechanic?.name || 'ხელოსანი'} | ავტოხელოსანი`;
    case 'mechanic': {
      // Only add rating when a real numeric rating exists (no "null/5").
      const ratingPart = data.rating ? ` | რეიტინგი ${data.rating}/5` : '';
      return `${data.name} - ხელოსანი ${data.city || 'საქართველო'}-ში${ratingPart} | ავტოხელოსანი`;
    }
    case 'category':
      return `${data.name} - ავტოსერვისები საქართველოში | ავტოხელოსანი`;
    case 'services':
      return `ავტოსერვისები - იპოვეთ საუკეთესო ხელოსანი | ავტოხელოსანი`;
    case 'vacancies':
      return `სამუშაო ვაკანსიები - ავტოსერვისი | ავტოხელოსანი`;
    case 'leasing':
      return `ავტოლიზინგი - მიიღეთ მანქანა მოქნილი გადახდის პირობებით | ავტოხელოსანი`;
    case 'dealers':
      return `ავტოდილერები - ოფიციალური დილერები საქართველოში | ავტოხელოსანი`;
    case 'insurance':
      return `ავტოდაზღვევა - დააზღვიეთ თქვენი მანქანა საუკეთესო პირობებით | ავტოხელოსანი`;
    case 'home':
      return `ავტოხელოსანი და ავტოსერვისები საქართველოში — ხელოსნები, საწვავის ფასები, EV რუკა | FixUp.ge`;
    default:
      return `${data.title || 'ავტოხელოსანი'} | საქართველოს ავტოსერვისების პლატფორმა`;
  }
};

// Smart text truncation for Georgian language
const smartTruncate = (text: string, maxLength: number): string => {
  if (!text) return '';
  if (text.length <= maxLength) return text;
  
  // Find the last space before maxLength to avoid cutting words
  const truncated = text.substring(0, maxLength);
  const lastSpace = truncated.lastIndexOf(' ');
  
  if (lastSpace > maxLength * 0.8) {
    return truncated.substring(0, lastSpace).trim();
  }
  
  return truncated.trim();
};

// Generate category-specific keywords
const getCategoryKeywords = (categoryName?: string): string => {
  const categoryMap: { [key: string]: string } = {
    'ავტოდიაგნოსტიკა': 'ავტოდიაგნოსტიკა, ელექტროდიაგნოსტიკა',
    'ძრავის რემონტი': 'ძრავის რემონტი, მოტორის რემონტი',
    'ფრენების რემონტი': 'ფრენების რემონტი, სამუხრუჭე სისტემა',
    'კვება': 'საწვავის სისტემა, ინჟექტორი',
    'ელექტრო': 'ელექტრო სისტემა, ავტოელექტრიკი',
    'რუბანვა': 'ავტორუბანვა, მანქანის რუბანვა'
  };
  
  return categoryMap[categoryName || ''] || '';
};

// Generate price range text
const getPriceText = (priceFrom?: number, priceTo?: number): string => {
  if (!priceFrom && !priceTo) return '';
  
  if (priceFrom && priceTo && priceFrom !== priceTo) {
    return ` ფასი: ${priceFrom}-${priceTo}₾.`;
  } else if (priceFrom) {
    return ` ფასი: ${priceFrom}₾-დან.`;
  }
  
  return '';
};

// Generate SEO-optimized descriptions
export const generateSEODescription = (pageType: string, data: any, customDescription?: string) => {
  if (customDescription) return customDescription;

  switch (pageType) {
    case 'service': {
      const serviceName = data.name || 'ავტოსერვისი';
      const city = data.city || 'საქართველო';
      const district = data.district ? `, ${data.district} რაიონი` : '';
      const mechanicName = data.mechanic?.name || data.profiles?.full_name || 'დადასტურებული ხელოსანი';
      const rating = data.rating ? ` შეფასება: ${data.rating}/5.` : '';
      const categoryKeywords = getCategoryKeywords(data.category_name);
      const priceText = getPriceText(data.price_from, data.price_to);
      const mobileService = data.on_site_service ? ' მობილური სერვისი.' : '';
      
      // Calculate available space for description
      const baseText = `${serviceName} - ${city}${district}-ში. ხელოსანი: ${mechanicName}.${rating}${priceText}${mobileService}`;
      const availableSpace = 155 - baseText.length; // Target 155 characters total
      
      let description = '';
      if (data.description && availableSpace > 20) {
        description = ' ' + smartTruncate(data.description, availableSpace - 5);
      } else if (categoryKeywords && availableSpace > 15) {
        description = ' ' + smartTruncate(categoryKeywords, availableSpace - 5);
      } else if (availableSpace > 15) {
        description = ' ხარისხიანი მომსახურება';
      }
      
      return `${baseText}${description}`;
    }
    
    case 'mechanic': {
      // Build only from data that actually exists — no "null/5 (undefined შეფასება)".
      const rt = data.rating && data.review_count
        ? `რეიტინგი: ${data.rating}/5 (${data.review_count} შეფასება). `
        : '';
      const sp = data.specialization ? `სპეციალიზაცია: ${data.specialization}. ` : '';
      return `${data.name} - გამოცდილი ხელოსანი ${data.city || 'საქართველო'}-ში. ${rt}${sp}დაუკავშირდით ახლავე!`;
    }
    case 'category':
      return `${data.name} - იპოვეთ საუკეთესო ხელოსნები ${data.name}-ის სფეროში საქართველოში. ხარისხიანი სერვისი, მიმდინარე ფასები, დადასტურებული ხელოსნები.`;
    case 'services':
      return `იპოვეთ საუკეთესო ავტოსერვისები საქართველოში. ${SITE_STATS.mechanicsLabel} ხელოსანი, ${SITE_STATS.servicesLabel} სერვისი. მოძებნეთ და დაუკავშირდით ახლავე!`;
    case 'vacancies':
      return `იპოვეთ სამუშაო ავტოსერვისის სფეროში. ხელოსნები ეძებენ კვალიფიციურ თანამშრომლებს. მიმდინარე ვაკანსიები საქართველოს მასშტაბით.`;
    case 'leasing':
      return `ავტომობილის ლიზინგი საქართველოში. მოქნილი გადახდის გრაფიკი, სწრაფი დამტკიცება, მინიმალური დოკუმენტაცია. დატოვეთ განაცხადი ახლავე!`;
    case 'dealers':
      return `ოფიციალური ავტოდილერები საქართველოში. ახალი და მეორადი ავტომობილები. ფართო არჩევანი, უსაფრთხო გარიგება, კონკურენტული ფასები.`;
    case 'insurance':
      return `ავტომობილის დაზღვევა საქართველოში. სრული და ნაწილობრივი დაზღვევა, ოპტიმალური ფასები, სწრაფი რეგისტრაცია. წამყვანი სადაზღვევო კომპანიები.`;
    case 'home':
      return `იპოვეთ ვერიფიცირებული ავტოხელოსანი და ავტოსერვისი თბილისში, ბათუმში, ქუთაისსა და რუსთავში. ფასების შედარება, საწვავის ფასები დღეს, ელექტრო დამტენების რუკა და ნაწილების შეკვეთა FixUp.ge-ზე.`;
    default:
      return `ავტოხელოსანი - საქართველოს ავტოსერვისების პლატფორმა. იპოვეთ საუკეთესო ხელოსანი თქვენი მანქანისთვის.`;
  }
};

// Generate canonical URL
export const generateCanonicalURL = (pageType: string, data: any) => {
  const baseUrl = 'https://fixup.ge';
  
  switch (pageType) {
    case 'service':
      return `${baseUrl}/service/${data.id}-${data.slug || createSlug(data.name)}`;
    case 'mechanic':
      // createMechanicSlug ALREADY prefixes the display id ("238-g-wraps").
      // Do NOT prepend the id again (that produced /mechanic/238-238-g-wraps).
      return `${baseUrl}/mechanic/${createMechanicSlug(data.display_id, data.first_name, data.last_name)}`;
    case 'category':
      return `${baseUrl}/category/${data.slug || createCategorySlug(data.name)}`;
    case 'services':
      return `${baseUrl}/services`;
    case 'vacancies':
      return `${baseUrl}/vacancies`;
    case 'leasing':
      return `${baseUrl}/leasing`;
    case 'dealers':
      return `${baseUrl}/dealers`;
    case 'insurance':
      return `${baseUrl}/insurance`;
    case 'home':
      return baseUrl;
    default:
      return baseUrl;
  }
};

