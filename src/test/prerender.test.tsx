// @vitest-environment node
import { describe, expect, it } from "vitest";
import fs from "fs";
import path from "path";
import { render, shellRouteMeta, renderShell, withBody } from "@/prerender/entry";
import { blogPosts } from "@/data/blogPosts";
import { segments } from "@/data/pricing";
import { getSegmentKey } from "@/data/segmentPages";

const sitemap = fs.readFileSync(path.resolve(__dirname, "../../public/sitemap.xml"), "utf8");
const sitemapShells = [...sitemap.matchAll(/<loc>https:\/\/www\.lacunadigital\.io(\/(?:services|blog)(?:\/[^<]*)?)<\/loc>/g)].map((m) => m[1]).sort();

const text = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
/** Text with tags removed and no separator, for copy that is split into per-word spans. */
const joined = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ");

const fixture = `<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Dave Kelly — Senior Product Designer</title>
    <meta name="description" content="Portfolio." />
    <script type="module" crossorigin src="/assets/index-abc.js"></script>
    <link rel="stylesheet" crossorigin href="/assets/index-abc.css">
</head>
  <body><div id="root"></div></body>
</html>`;

describe("prerendered route shells", () => {
  it("runs without a DOM, like the build", () => {
    expect(typeof window).toBe("undefined");
  });

  it("covers exactly the /services and /blog URLs in the sitemap", () => {
    expect(sitemapShells.length).toBe(47);
    expect(sitemapShells.filter((p) => p.startsWith("/services")).length).toBe(38);
    expect(sitemapShells.filter((p) => p.startsWith("/blog/")).length).toBe(blogPosts.length);
    expect(Object.keys(shellRouteMeta).sort()).toEqual(sitemapShells);
  });

  it("renders an industry page with its title", () => {
    const html = render("/services/kitchens-joinery");
    expect(html).toContain("<h1");
    expect(text(html)).toContain(segments[getSegmentKey("kitchens-joinery")].title);
    expect(html).not.toContain("<!--$!-->");
    expect(html).not.toContain('aria-busy="true"');
  });

  it("renders a blog post with its title", () => {
    const html = render(`/blog/${blogPosts[0].id}`);
    const flat = `${text(html)} ${joined(html)}`;
    expect(flat).toContain(blogPosts[0].title);
  });

  it("renders the services hero copy", () => {
    const html = render("/services");
    expect(html).toContain("A proper website,");
    expect(html).toContain("built to win you work.");
  });

  it.each(Object.keys(shellRouteMeta))("%s renders a heading and no abandoned boundary", (pathname) => {
    const html = render(pathname);
    expect(html).toContain("<h1");
    expect(html).not.toContain("<!--$!-->");
    expect(html).not.toContain('aria-busy="true"');
  });

  it("emits og:type from the route meta", () => {
    const post = `/blog/${blogPosts[0].id}`;
    expect(renderShell(fixture, post, shellRouteMeta[post])).toContain('<meta property="og:type" content="article" />');
    expect(renderShell(fixture, "/blog", shellRouteMeta["/blog"])).toContain('<meta property="og:type" content="website" />');
  });

  it("withBody puts the markup inside #root and keeps the head and bootstrap", () => {
    const shell = renderShell(fixture, "/services", shellRouteMeta["/services"]);
    const html = withBody(shell, "<main><h1>Hello</h1></main>");
    expect(html).toContain('<div id="root"><main><h1>Hello</h1></main></div>');
    expect(html).toContain('<script type="module" crossorigin src="/assets/index-abc.js"></script>');
    expect(html).toContain('<link rel="stylesheet" crossorigin href="/assets/index-abc.css">');
    expect(html).toContain("<title>Web Design for Irish Businesses | Lacuna Digital</title>");
    expect(html).toContain('name="viewport"');
    expect(html).toContain('<noscript><style>#root [style*="opacity"]{opacity:1!important}#root [style*="transform"]{transform:none!important}</style></noscript>');
    expect(html.indexOf("<noscript>")).toBeLessThan(html.indexOf("</head>"));
    expect(() => withBody("<html><head></head><body></body></html>", "x")).toThrow();
    expect(() => withBody(`<head></head>${'<div id="root"></div>'.repeat(2)}`, "x")).toThrow();
  });
});
