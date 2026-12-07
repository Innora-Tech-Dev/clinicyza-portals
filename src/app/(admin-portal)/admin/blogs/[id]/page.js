import BlogPostEditor from "@/pages-files/admin-portal/BlogPostEditor";

export const metadata = { title: "Edit post" };

// /admin/blogs/{id} — blog post editor (Admin p.38)
export default async function BlogPostEditorPage({ params }) {
  return <BlogPostEditor id={(await params).id} />;
}
