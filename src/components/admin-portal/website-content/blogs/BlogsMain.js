"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { App } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { dateTime, timeAgo } from "@/lib/format";
import { createPost, listPosts } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import SearchField from "@/ui-components/inputs/SearchField";
import SelectField from "@/ui-components/inputs/SelectField";
import Tabs from "@/ui-components/navigation/Tabs";
import DataTable from "@/ui-components/table/DataTable";
import ContentStatus from "../contentStatus";
import styles from "../websiteContent.module.css";

const TABS = [
  { key: "", label: "All" },
  { key: "published", label: "Published" },
  { key: "scheduled", label: "Scheduled" },
  { key: "draft", label: "Drafts" },
  { key: "archived", label: "Archived" },
];

/** Admin › Website content › Blogs — table of posts (spec M3). */
export default function BlogsMain() {
  return (
    <PermissionGate permission="website_content">
      <Blogs />
    </PermissionGate>
  );
}

function Blogs() {
  const router = useRouter();
  const { message } = App.useApp();
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState(null);
  const [search, setSearch] = useState("");
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [creating, setCreating] = useState(false);
  const [version, setVersion] = useState(0);
  const reload = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      listPosts({ status, category, search })
        .then((d) => active && (setData(d), setError(null)))
        .catch((e) => active && setError(e.message));
    }, search ? 250 : 0);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [status, category, search, version]);

  const newPost = async () => {
    setCreating(true);
    try {
      const post = await createPost({ title: "Untitled post", category: category ?? "general-health" });
      router.push(`/admin/blogs/${post.id}`);
    } catch (e) {
      message.error(e.message);
      setCreating(false);
    }
  };

  const columns = [
    {
      title: "Title",
      key: "title",
      render: (_, p) => (
        <div className={styles.titleCell}>
          <strong>{p.title}</strong>
          <span>/blog/{p.slug}</span>
        </div>
      ),
    },
    { title: "Category", dataIndex: "categoryLabel", key: "category" },
    { title: "Author", key: "author", render: (_, p) => p.author?.name ?? "—" },
    { title: "Reviewer", key: "reviewer", render: (_, p) => p.reviewer?.name ?? <span className={styles.muted}>Not reviewed</span> },
    { title: "Status", key: "status", render: (_, p) => <ContentStatus status={p.status} /> },
    { title: "Publish date", dataIndex: "publishedAt", key: "publishedAt", render: (v) => (v ? <span className="tabular">{dateTime(v)}</span> : "—") },
    { title: "Updated", dataIndex: "updatedAt", key: "updatedAt", defaultSortOrder: "descend", sorter: (a, b) => new Date(a.updatedAt) - new Date(b.updatedAt), render: (v) => timeAgo(v) },
  ];

  const counts = data?.counts ?? {};
  return (
    <>
      <PageHeader
        title="Blogs"
        description="Doctor-reviewed articles on the website. Publishing shows on the site within a minute."
        actions={
          <Button size="sm" iconLeft="plus" loading={creating} onClick={newPost}>
            New post
          </Button>
        }
      />
      <DataTable
        title={<Tabs items={TABS.map((t) => ({ ...t, count: t.key ? counts[t.key] : undefined }))} value={status} onChange={setStatus} ariaLabel="Post status" />}
        toolbar={
          <div className={styles.filters}>
            <SearchField id="blog-search" placeholder="Search titles" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search posts" />
            <SelectField allowClear placeholder="All categories" value={category} onChange={(v) => setCategory(v ?? null)} options={(data?.categories ?? []).map((c) => ({ value: c.key, label: c.label }))} aria-label="Category" style={{ minWidth: 180 }} />
          </div>
        }
        columns={columns}
        data={data?.items ?? []}
        loading={!data && !error}
        error={error}
        onRetry={reload}
        onRow={(p) => ({ onClick: () => router.push(`/admin/blogs/${p.id}`), style: { cursor: "pointer" } })}
        empty={{ icon: "doc", title: "No posts yet", description: "Write your first article.", action: { label: "New post", onClick: newPost } }}
      />
    </>
  );
}
