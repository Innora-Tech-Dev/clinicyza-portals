import BlogEditor from "@/components/admin-portal/website-content/blogs/BlogEditor";

/** Blog post editor — rendered by app/(admin-portal)/admin/blogs/[id]/page.js */
export default function BlogPostEditor({ id }) {
  return <BlogEditor id={id} />;
}
