// Blog head metadata shared by the pages (via <SEO>) and the prerendered route shells, so the two cannot drift.
import { blogPosts, type BlogPost } from "@/data/blogPosts";
import type { RouteMeta } from "@/data/routeMeta";
import { fitDescription } from "@/lib/seoDescription";

const SITE = "https://www.lacunadigital.io";

export const blogIndexMeta: RouteMeta = {
  title: "Blog",
  description: "Writing by Dave Kelly on product design, fluid interfaces, design systems, AI-assisted design workflows and how the role of the designer is changing in 2026 and 2027.",
};

export function blogPostMeta(post: BlogPost): RouteMeta {
  return {
    title: post.title,
    description: fitDescription(post.excerpt, "Written by Dave Kelly, senior product designer in Dublin."),
    image: `${SITE}${post.image}`,
    type: "article",
    jsonLd: {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.excerpt,
      image: `${SITE}${post.image}`,
      datePublished: post.dateISO,
      dateModified: post.dateISO,
      author: { "@type": "Person", name: "Dave Kelly" },
      publisher: {
        "@type": "Organization",
        name: "Lacuna Digital",
        logo: { "@type": "ImageObject", url: `${SITE}/favicon.png` },
      },
      mainEntityOfPage: `${SITE}/blog/${post.id}`,
      ...(post.audio
        ? {
            audio: {
              "@type": "AudioObject",
              name: `${post.title} (audio version)`,
              contentUrl: `${SITE}${post.audio.src}`,
              encodingFormat: post.audio.mimeType ?? "audio/mpeg",
              duration: `PT${Math.floor(post.audio.durationSeconds / 60)}M${post.audio.durationSeconds % 60}S`,
            },
          }
        : {}),
    },
  };
}

/** Every indexable /blog URL (mirrors public/sitemap.xml). */
export const blogRouteMeta: Record<string, RouteMeta> = {
  "/blog": blogIndexMeta,
  ...Object.fromEntries(blogPosts.map((post) => [`/blog/${post.id}`, blogPostMeta(post)])),
};
