import { getOptimizedImageUrl } from "@/utils/imageCompression";
import { useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Calendar, Clock, Eye, Facebook, Twitter, Linkedin, Copy } from 'lucide-react';
import { useBlogPost, useBlogPosts, useIncrementBlogView } from '@/hooks/useBlogPosts';
import { calculateReadTime, formatDate } from '@/utils/blogHelpers';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { BlogCard } from '@/components/blog/BlogCard';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import Layout from '@/components/layout/Layout';
import { sanitizeHtml } from '@/lib/sanitize';
import { RelatedServices } from '@/components/seo/InternalLinkWidgets';
import FixupConciergeCard from '@/components/services/FixupConciergeCard';
import { autoLinkContent } from '@/utils/autoLinkContent';
import { useLinkableTerms } from '@/hooks/useLinkableTerms';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';

export default function BlogPost() {
  const { slug } = useParams<{ slug: string }>();
  const { data: post, isLoading } = useBlogPost(slug!);
  const { data: relatedPosts } = useBlogPosts('published');
  const { data: linkableTerms } = useLinkableTerms();
  const incrementView = useIncrementBlogView();

  useEffect(() => {
    if (post?.id) {
      incrementView.mutate(post.id);
    }
  }, [post?.id]);

  const handleShare = (platform: string) => {
    const url = window.location.href;
    const title = post?.title || '';
    
    let shareUrl = '';
    switch (platform) {
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
        break;
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(title)}`;
        break;
      case 'linkedin':
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
        break;
      case 'copy':
        navigator.clipboard.writeText(url);
        toast.success('ბმული დაკოპირდა');
        return;
    }
    
    if (shareUrl) {
      window.open(shareUrl, '_blank', 'width=600,height=400');
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8 md:py-12 max-w-4xl">
          <Skeleton className="h-8 w-2/3 mb-4" />
          <Skeleton className="h-4 w-1/3 mb-8" />
          <Skeleton className="aspect-[16/9] w-full mb-8" />
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </Layout>
    );
  }

  if (!post) {
    return (
      <Layout>
        <Helmet>
          <title>სტატია ვერ მოიძებნა | FixUp</title>
          <meta name="robots" content="noindex, nofollow" />
        </Helmet>
        <div className="container mx-auto px-4 py-8 md:py-12 text-center">
          <div role="alert" className="text-2xl font-bold mb-4">სტატია ვერ მოიძებნა</div>
          <Link to="/blog">
            <Button>დაბრუნება ბლოგზე</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  const readTime = calculateReadTime(post.content);
  // Recent posts excluding the current one — broader than author-only so the widget
  // actually has content to show when authors are spread across the small post pool.
  const related = relatedPosts?.filter(p => p.id !== post.id).slice(0, 3) || [];

  const absoluteImage = post.featured_image
    ? post.featured_image.startsWith('/')
      ? `https://fixup.ge${post.featured_image}`
      : post.featured_image
    : undefined;

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt || post.meta_description,
    image: absoluteImage,
    author: {
      '@type': 'Person',
      name: `${post.profiles?.first_name} ${post.profiles?.last_name}`,
    },
    publisher: {
      '@type': 'Organization',
      name: 'FixUp',
      logo: {
        '@type': 'ImageObject',
        url: 'https://fixup.ge/fixup-logo.jpg',
      },
    },
    datePublished: post.published_at || post.created_at,
    dateModified: post.updated_at || post.published_at || post.created_at,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `https://fixup.ge/blog/${post.slug}`,
    },
    wordCount: post.content?.split(/\s+/).length || 0,
    inLanguage: 'ka-GE',
    articleSection: 'Auto',
    keywords: post.meta_keywords || 'ავტო, ავტოსერვისი, საქართველო',
  };

  const breadcrumbStructured = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'მთავარი', item: 'https://fixup.ge/' },
      { '@type': 'ListItem', position: 2, name: 'ბლოგი', item: 'https://fixup.ge/blog' },
      { '@type': 'ListItem', position: 3, name: post.title, item: `https://fixup.ge/blog/${post.slug}` },
    ],
  };

  return (
    <Layout>
      <Helmet>
        <title>{post.meta_title || post.title} | FixUp ბლოგი</title>
        <meta name="description" content={post.meta_description || post.excerpt || ''} />
        {post.meta_keywords && <meta name="keywords" content={post.meta_keywords} />}
        <link rel="canonical" href={`https://fixup.ge/blog/${post.slug}`} />
        
        <meta property="og:title" content={post.title} />
        <meta property="og:description" content={post.excerpt || post.meta_description || ''} />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={`https://fixup.ge/blog/${post.slug}`} />
        {absoluteImage && <meta property="og:image" content={absoluteImage} />}
        
        <meta property="article:published_time" content={post.published_at || post.created_at} />
        <meta property="article:modified_time" content={post.updated_at} />
        <meta property="article:author" content={`${post.profiles?.first_name} ${post.profiles?.last_name}`} />
        
        <script type="application/ld+json">
          {JSON.stringify(structuredData)}
        </script>
        <script type="application/ld+json">
          {JSON.stringify(breadcrumbStructured)}
        </script>
      </Helmet>

      <article className="container mx-auto px-4 py-8 md:py-12 max-w-4xl">
        {/* Breadcrumb */}
        <Breadcrumb className="mb-6">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="/">მთავარი</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="/blog">ბლოგი</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>{post.title}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        {/* Title */}
        <h1 className="text-4xl md:text-5xl font-bold mb-6">{post.title}</h1>

        {/* Meta */}
        <div className="flex flex-wrap items-center gap-4 text-muted-foreground mb-8">
          {post.profiles && (
            <div className="flex items-center gap-2">
              {post.profiles.avatar_url && (
                <img
                  src={post.profiles.avatar_url}
                  alt={`${post.profiles.first_name} ${post.profiles.last_name}`}
                  className="h-10 w-10 rounded-full object-cover"
                />
              )}
              <span className="font-medium text-foreground">
                {post.profiles.first_name} {post.profiles.last_name}
              </span>
            </div>
          )}
          <div className="flex items-center gap-1">
            <Calendar className="h-4 w-4" />
            {formatDate(post.published_at || post.created_at)}
          </div>
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            {readTime} წთ
          </div>
          <div className="flex items-center gap-1">
            <Eye className="h-4 w-4" />
            {post.view_count} ნახვა
          </div>
        </div>

        {/* Featured Image */}
        {post.featured_image && (
          <div className="mb-8 rounded-xl overflow-hidden">
            <img
              src={getOptimizedImageUrl(post.featured_image, 1400, 900, 75)}
              alt={post.title}
              width={1200}
              height={675}
              loading="eager"
              {...({ fetchpriority: "high" } as Record<string, string>)}
              className="w-full h-auto"
            />
          </div>
        )}

        {/* Content (auto-linked to category pages, then sanitized to prevent XSS) */}
        <div
          className="prose prose-lg max-w-none mb-12"
          dangerouslySetInnerHTML={{
            __html: sanitizeHtml(autoLinkContent(post.content, linkableTerms || [])),
          }}
        />


        <Separator className="my-8" />

        {/* Share Buttons */}
        <div className="flex items-center gap-4 mb-12">
          <span className="font-medium">გაზიარება:</span>
          <Button variant="outline" size="icon" onClick={() => handleShare('facebook')}>
            <Facebook className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={() => handleShare('twitter')}>
            <Twitter className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={() => handleShare('linkedin')}>
            <Linkedin className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon" onClick={() => handleShare('copy')}>
            <Copy className="h-4 w-4" />
          </Button>
        </div>

        {/* Related Posts */}
        {related.length > 0 && (
          <>
            <Separator className="my-12" />
            <h2 className="text-2xl font-bold mb-6">სხვა სტატიები</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((relatedPost) => (
                <BlogCard key={relatedPost.id} post={relatedPost} />
              ))}
            </div>
          </>
        )}

        <div className="my-10">
          <FixupConciergeCard topic="შესაბამისი ავტოხელოსნის შერჩევა" variant="assist" />
        </div>

        {/* Related Services — internal link bridge from blog → commercial pages */}
        <RelatedServices limit={6} />
      </article>
    </Layout>
  );
}
