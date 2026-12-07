/** Simple on-page SEO checklist (Admin p.38 "SEO Score"). Each check is worth its weight; total 100. */
export function seoChecks(post) {
  const title = post.seo?.metaTitle || post.title || "";
  const description = post.seo?.metaDescription || post.excerpt || "";
  const text = (post.content || "").replace(/<[^>]+>/g, " ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return [
    { label: "Meta title 30–60 characters", ok: title.length >= 30 && title.length <= 60, weight: 20 },
    { label: "Meta description 110–160 characters", ok: description.length >= 110 && description.length <= 160, weight: 20 },
    { label: "At least 300 words", ok: words >= 300, weight: 15 },
    { label: "Uses section headings (H2)", ok: /<h2/.test(post.content || ""), weight: 10 },
    { label: "Cover image with alt text", ok: Boolean(post.coverId && post.coverAlt), weight: 10 },
    { label: "Short, readable URL", ok: (post.slug || "").length > 0 && (post.slug || "").length <= 60, weight: 10 },
    { label: "Medically reviewed", ok: Boolean(post.reviewer?.name), weight: 15 },
  ];
}

export const seoScore = (post) => seoChecks(post).reduce((sum, c) => sum + (c.ok ? c.weight : 0), 0);
