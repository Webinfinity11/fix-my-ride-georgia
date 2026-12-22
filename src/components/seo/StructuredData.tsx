import React from 'react';
import { Helmet } from 'react-helmet-async';

interface OrganizationSchemaProps {
  name?: string;
  url?: string;
  logo?: string;
  description?: string;
  contactPoint?: {
    telephone?: string;
    email?: string;
    contactType?: string;
  };
}

export const OrganizationSchema = ({
  name = "ავტოხელოსანი",
  url = "https://fixup.ge",
  logo = "https://fixup.ge/fixup-logo.jpg",
  description = "საქართველოს სანდო ავტოსერვისების პლატფორმა",
  contactPoint = { contactType: "customer service", telephone: "+995574047994", email: "info@fixup.ge" }
}: OrganizationSchemaProps) => {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name,
    alternateName: "FixUp.ge",
    url,
    logo,
    description,
    contactPoint: {
      "@type": "ContactPoint",
      ...contactPoint,
      areaServed: "GE",
      availableLanguage: "Georgian"
    },
    sameAs: [
      "https://apps.apple.com/ge/app/fixup-auto-services/id6757795136",
      "https://www.facebook.com/FixupGeorgia"
    ]
  };

  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify(schema)}
      </script>
    </Helmet>
  );
};

// WebSite schema (domain root) — enables Google Sitelinks Searchbox and
// declares the canonical site entity. Render once, on the homepage.
export const WebSiteSchema = ({ url = "https://fixup.ge", name = "FixUp — ავტოსერვისების პლატფორმა" }: { url?: string; name?: string }) => {
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name,
    url,
    inLanguage: "ka-GE",
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${url}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
  return (
    <Helmet>
      <script type="application/ld+json">{JSON.stringify(schema)}</script>
    </Helmet>
  );
};

// VideoObject schema — for service pages that have videos. Emits one
// VideoObject per video so Google understands the media.
export const VideoSchema = ({
  videos,
  name,
  description,
  thumbnailUrl,
  uploadDate,
}: {
  videos: string[];
  name: string;
  description?: string | null;
  thumbnailUrl?: string | null;
  uploadDate?: string | null;
}) => {
  const list = (videos || []).filter((v) => typeof v === "string" && v.startsWith("http"));
  if (list.length === 0) return null;
  const parsedDate = uploadDate ? new Date(uploadDate) : null;
  const isoUploadDate =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toISOString()
      : "2026-01-01T00:00:00.000Z";
  const resolvedThumb =
    thumbnailUrl && thumbnailUrl.startsWith("http")
      ? thumbnailUrl
      : "https://fixup.ge/fixup-logo.jpg";
  const objects = list.map((v, i) => ({
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: list.length > 1 ? `${name} — ვიდეო ${i + 1}` : name,
    description: (description && description.trim()) || name,
    thumbnailUrl: [resolvedThumb],
    contentUrl: v,
    uploadDate: isoUploadDate,
  }));
  return (
    <Helmet>
      <script type="application/ld+json">{JSON.stringify(objects.length === 1 ? objects[0] : objects)}</script>
    </Helmet>
  );
};

interface LocalBusinessSchemaProps {
  name: string;
  address: {
    streetAddress?: string;
    addressLocality: string;
    addressRegion?: string;
    postalCode?: string;
    addressCountry?: string;
  };
  telephone?: string;
  url?: string;
  priceRange?: string;
  rating?: {
    ratingValue: number;
    reviewCount: number;
  };
  geo?: {
    latitude: number;
    longitude: number;
  };
  openingHours?: string[];
}

export const LocalBusinessSchema = ({
  name,
  address,
  telephone,
  url,
  priceRange = "$$",
  rating,
  geo,
  openingHours
}: LocalBusinessSchemaProps) => {
  const schema = {
    "@context": "https://schema.org",
    "@type": "AutoRepair",
    "@id": url,
    name,
    address: {
      "@type": "PostalAddress",
      ...address,
      addressCountry: address.addressCountry || "GE"
    },
    telephone,
    url,
    priceRange,
    ...(geo && {
      geo: {
        "@type": "GeoCoordinates",
        latitude: geo.latitude,
        longitude: geo.longitude
      }
    }),
    ...(openingHours && { openingHours }),
    ...(rating && rating.reviewCount > 0 && rating.ratingValue > 0 && rating.ratingValue <= 5 && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: rating.ratingValue,
        reviewCount: rating.reviewCount,
        bestRating: 5,
        worstRating: 1
      }
    })
  };

  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify(schema)}
      </script>
    </Helmet>
  );
};

interface ServiceSchemaProps {
  name: string;
  description: string;
  provider: {
    name: string;
    telephone?: string;
    address?: any;
  };
  areaServed?: string;
  offers?: {
    price?: string | number;
    priceCurrency?: string;
    availability?: string;
  };
  aggregateRating?: {
    ratingValue: number;
    reviewCount: number;
  };
}

export const ServiceSchema = ({
  name,
  description,
  provider,
  areaServed,
  offers,
  aggregateRating
}: ServiceSchemaProps) => {
  // Validate price for Service schema
  const hasValidPrice = offers?.price && 
    typeof offers.price === 'number' && 
    offers.price > 0;

  const schema = {
    "@context": "https://schema.org",
    "@type": "Service",
    name,
    description,
    provider: {
      "@type": "Person",
      ...provider
    },
    ...(areaServed && {
      areaServed: {
        "@type": "City",
        name: areaServed
      }
    }),
    ...(hasValidPrice && offers && {
      offers: {
        "@type": "Offer",
        price: offers.price,
        priceCurrency: offers.priceCurrency || "GEL",
        availability: `https://schema.org/${offers.availability || "InStock"}`
      }
    }),
    // Ratings belong to the supported Product/LocalBusiness entity, not Service or Person.
  };

  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify(schema)}
      </script>
    </Helmet>
  );
};

// NEW: Product Schema for Services
interface ProductSchemaProps {
  name: string;
  description: string;
  image?: string[];
  brand?: string;
  offers: {
    price: string | number;
    priceCurrency?: string;
    availability?: string;
    seller?: {
      name: string;
      telephone?: string;
      address?: any;
    };
  };
  aggregateRating?: {
    ratingValue: number;
    reviewCount: number;
  };
  category?: string;
}

export const ProductSchema = ({
  name,
  description,
  image,
  brand = "ავტოხელოსანი",
  offers,
  aggregateRating,
  category
}: ProductSchemaProps) => {
  // Validate price - must be a valid number for Google
  const hasValidPrice = offers.price && 
    typeof offers.price === 'number' && 
    offers.price > 0;

  const hasValidRating = aggregateRating && 
    aggregateRating.reviewCount > 0 && 
    aggregateRating.ratingValue > 0;

  // Google requires at least one of: offers (with price), review, or aggregateRating
  // If none are valid, don't render Product schema at all
  if (!hasValidPrice && !hasValidRating) {
    return null;
  }

  // Generate priceValidUntil - end of next year
  const priceValidUntil = `${new Date().getFullYear() + 1}-12-31`;

  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description,
    ...(image && image.length > 0 && { image }),
    brand: {
      "@type": "Brand",
      name: brand
    },
    ...(hasValidPrice && {
      offers: {
        "@type": "Offer",
        price: offers.price,
        priceCurrency: offers.priceCurrency || "GEL",
        availability: `https://schema.org/${offers.availability || "InStock"}`,
        priceValidUntil,
        ...(offers.seller && {
          seller: {
            "@type": "Person",
            ...offers.seller
          }
        })
      }
    }),
    ...(hasValidRating && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: aggregateRating!.ratingValue,
        reviewCount: aggregateRating!.reviewCount,
        bestRating: 5,
        worstRating: 1
      }
    })
  };

  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify(schema)}
      </script>
    </Helmet>
  );
};

// NEW: Review Schema
interface ReviewSchemaProps {
  reviews: Array<{
    author: string;
    rating: number;
    reviewBody: string;
    datePublished: string;
  }>;
}

export const ReviewSchema = ({ reviews }: ReviewSchemaProps) => {
  const schemas = reviews.map(review => ({
    "@context": "https://schema.org",
    "@type": "Review",
    author: {
      "@type": "Person",
      name: review.author
    },
    reviewRating: {
      "@type": "Rating",
      ratingValue: review.rating,
      bestRating: 5,
      worstRating: 1
    },
    reviewBody: review.reviewBody,
    datePublished: review.datePublished
  }));

  return (
    <Helmet>
      {schemas.map((schema, index) => (
        <script key={index} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
};

// NEW: FAQ Schema
type FAQEntry = {
  question: string;
  answer: string;
};

interface FAQSchemaProps {
  faqs?: FAQEntry[];
  items?: FAQEntry[];
}

export const FAQSchema = ({ faqs, items }: FAQSchemaProps) => {
  const list = Array.isArray(faqs) ? faqs : Array.isArray(items) ? items : [];
  if (!list.length) return null;

  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: list.map(faq => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer
      }
    }))
  };

  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify(schema)}
      </script>
    </Helmet>
  );
};

// NEW: Person Schema
interface PersonSchemaProps {
  name: string;
  jobTitle?: string;
  url?: string;
  image?: string;
  telephone?: string;
  address?: {
    addressLocality: string;
    addressRegion?: string;
    addressCountry?: string;
  };
  worksFor?: {
    name: string;
    url: string;
  };
  aggregateRating?: {
    ratingValue: number;
    reviewCount: number;
  };
}

export const PersonSchema = ({
  name,
  jobTitle = "ავტოხელოსანი",
  url,
  image,
  telephone,
  address,
  worksFor = { name: "ავტოხელოსანი", url: "https://fixup.ge" },
  aggregateRating
}: PersonSchemaProps) => {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Person",
    name,
    jobTitle,
    ...(url && { url }),
    ...(image && { image }),
    ...(telephone && { telephone }),
    ...(address && {
      address: {
        "@type": "PostalAddress",
        ...address,
        addressCountry: address.addressCountry || "GE"
      }
    }),
    worksFor: {
      "@type": "Organization",
      ...worksFor
    },

  };

  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify(schema)}
      </script>
    </Helmet>
  );
};

// CollectionPage Schema - uses ItemList instead of Product to avoid Google validation errors
interface CollectionPageSchemaProps {
  name: string;
  description: string;
  numberOfItems: number;
  itemList: Array<{
    name: string;
    url: string;
    image?: string;
    price?: number;
  }>;
}

export const CollectionPageSchema = ({
  name,
  description,
  numberOfItems,
  itemList
}: CollectionPageSchemaProps) => {
  const schema = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    mainEntity: {
      "@type": "ItemList",
      numberOfItems,
      itemListElement: itemList.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        url: item.url,
        ...(item.image && { image: item.image })
      }))
    }
  };

  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify(schema)}
      </script>
    </Helmet>
  );
};

interface BreadcrumbSchemaProps {
  items: Array<{
    name: string;
    url: string;
  }>;
}

export const BreadcrumbSchema = ({ items }: BreadcrumbSchemaProps) => {
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: item.url
    }))
  };

  return (
    <Helmet>
      <script type="application/ld+json">
        {JSON.stringify(schema)}
      </script>
    </Helmet>
  );
};
