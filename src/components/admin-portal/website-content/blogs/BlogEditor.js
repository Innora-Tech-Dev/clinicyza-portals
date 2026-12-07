"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { App, DatePicker, Input, Switch } from "antd";
import dayjs from "dayjs";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { env } from "@/config/env";
import { dateTime } from "@/lib/format";
import { changePostStatus, deletePost, getPost, listPosts, updatePost, uploadImage } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import ConfirmModal from "@/ui-components/feedback/ConfirmModal";
import Drawer from "@/ui-components/feedback/Drawer";
import ErrorState from "@/ui-components/feedback/ErrorState";
import Icon from "@/ui-components/icons/Icon";
import SelectField from "@/ui-components/inputs/SelectField";
import ContentStatus from "../contentStatus";
import RichTextEditor from "../RichTextEditor";
import { seoChecks, seoScore } from "./seoScore";
import styles from "../websiteContent.module.css";

const AUTOSAVE_MS = 1200;
const websiteHost = new URL(env.websiteUrl).host;

/** Admin › Website content › Blogs › post editor (Admin p.38). Drafts autosave; publish, schedule or preview. */
export default function BlogEditor({ id }) {
  return (
    <PermissionGate permission="website_content">
      <Editor id={id} />
    </PermissionGate>
  );
}

function Editor({ id }) {
  const router = useRouter();
  const { message } = App.useApp();
  const [post, setPost] = useState(null);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState(null);
  const [saveState, setSaveState] = useState({ state: "saved", at: null });
  const [busy, setBusy] = useState(null);
  const [preview, setPreview] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [scheduleAt, setScheduleAt] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const pending = useRef({});
  const timer = useRef(null);
  const coverRef = useRef(null);

  useEffect(() => {
    let active = true;
    Promise.all([getPost(id), listPosts({ status: "draft" })])
      .then(([p, list]) => {
        if (!active) return;
        setPost(p);
        setCategories(list.categories);
        setSaveState({ state: "saved", at: p.updatedAt });
      })
      .catch((e) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [id]);

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    const patch = pending.current;
    if (!Object.keys(patch).length) return true;
    pending.current = {};
    setSaveState({ state: "saving" });
    try {
      const saved = await updatePost(id, patch);
      setPost((p) => ({ ...p, slug: saved.slug, readMinutes: saved.readMinutes, status: saved.status, updatedAt: saved.updatedAt, reviewedAt: saved.reviewedAt, coverUrl: saved.coverUrl }));
      setSaveState({ state: "saved", at: saved.updatedAt });
      return true;
    } catch (e) {
      pending.current = { ...patch, ...pending.current };
      setSaveState({ state: "error", message: e.details?.[0]?.message ?? e.message });
      return false;
    }
  }, [id]);

  // Save before leaving the page
  useEffect(() => {
    const warn = (e) => {
      if (Object.keys(pending.current).length) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  /** Update local state and queue an autosave. Nested objects (author, reviewer, seo) are merged. */
  const set = (field, value) => {
    setPost((p) => {
      const next = typeof value === "object" && value && !Array.isArray(value) ? { ...p[field], ...value } : value;
      pending.current[field] = next;
      return { ...p, [field]: next };
    });
    setSaveState({ state: "dirty" });
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, AUTOSAVE_MS);
  };

  const onCover = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy("cover");
    try {
      const uploaded = await uploadImage(file, "blog_cover");
      setPost((p) => ({ ...p, coverId: uploaded.id, coverUrl: uploaded.url, coverAlt: p.coverAlt || p.title }));
      pending.current.cover = uploaded.id;
      if (!post.coverAlt) pending.current.coverAlt = post.title;
      await flush();
    } catch (err) {
      message.error(err.details?.[0]?.message ?? err.message);
    } finally {
      setBusy(null);
    }
  };

  const act = async (action, publishAt) => {
    if (!(await flush())) return message.error("Fix the save error first.");
    setBusy(action);
    try {
      const res = await changePostStatus(id, action, publishAt);
      setPost((p) => ({ ...p, ...res.data.post }));
      message.success(res.message);
      setScheduleOpen(false);
    } catch (e) {
      message.error(e.details?.length ? e.details.map((d) => d.message).join(" · ") : e.message);
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    setBusy("delete");
    try {
      await deletePost(id);
      message.success("Post deleted");
      router.push("/admin/blogs");
    } catch (e) {
      message.error(e.message);
      setBusy(null);
    }
  };

  if (error) return <ErrorState title="Couldn't open this post" description={error} />;
  if (!post) return <SkeletonLines lines={10} />;

  const live = post.status === "published";
  const score = seoScore(post);
  const metaTitle = post.seo?.metaTitle || post.title;
  const metaDescription = post.seo?.metaDescription || post.excerpt || "";
  const savedLabel =
    saveState.state === "saving" ? "Saving…" : saveState.state === "dirty" ? "Unsaved changes" : saveState.state === "error" ? `Not saved — ${saveState.message}` : `Autosaved ${saveState.at ? dateTime(saveState.at).split(", ").pop() : ""}`;

  return (
    <div className={styles.editorPage}>
      <div className={styles.editorBar}>
        <Link href="/admin/blogs" className={styles.back} onClick={() => flush()}>
          <Icon name="left" size={16} /> All posts
        </Link>
        <ContentStatus status={post.status}>
          {{ draft: "Draft", scheduled: `Scheduled · ${post.publishedAt ? dateTime(post.publishedAt) : ""}`, published: "Published", archived: "Archived" }[post.status]}
        </ContentStatus>
        <span className={`${styles.saveState} ${saveState.state === "error" ? styles.saveError : ""}`} role="status">
          {savedLabel}
        </span>
        <div className={styles.barActions}>
          <Button size="sm" variant="secondary" onClick={() => setPreview(true)}>
            Preview
          </Button>
          {live ? (
            <>
              <Button size="sm" variant="secondary" href={`${env.websiteUrl}/blog/${post.slug}`} target="_blank">
                View on site
              </Button>
              <Button size="sm" variant="secondary" loading={busy === "unpublish"} onClick={() => act("unpublish")}>
                Unpublish
              </Button>
            </>
          ) : (
            <>
              <Button size="sm" variant="secondary" onClick={() => { setScheduleAt(post.status === "scheduled" && post.publishedAt ? dayjs(post.publishedAt) : dayjs().add(1, "day").hour(8).minute(0)); setScheduleOpen(true); }}>
                Schedule
              </Button>
              <Button size="sm" loading={busy === "publish"} onClick={() => act("publish")}>
                Publish
              </Button>
            </>
          )}
        </div>
      </div>

      <div className={styles.editorGrid}>
        <article className={styles.editorCard}>
          <div className={styles.cover} style={post.coverUrl ? { backgroundImage: `url(${post.coverUrl})` } : undefined}>
            <input ref={coverRef} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={onCover} />
            <Button size="xs" variant="secondary" loading={busy === "cover"} onClick={() => coverRef.current?.click()}>
              {post.coverUrl ? "Change cover image" : "Add cover image"}
            </Button>
          </div>
          <div className={styles.editorBody}>
            <Input.TextArea
              autoSize
              variant="borderless"
              className={styles.titleInput}
              value={post.title}
              onChange={(e) => set("title", e.target.value)}
              maxLength={160}
              aria-label="Title"
              placeholder="Post title"
            />
            <p className={styles.slugLine}>
              {websiteHost}/blog/<strong>{post.slug}</strong> · {categories.find((c) => c.key === post.category)?.label} · {post.readMinutes} min read
            </p>
            <Input.TextArea
              autoSize={{ minRows: 2 }}
              value={post.excerpt ?? ""}
              onChange={(e) => set("excerpt", e.target.value)}
              maxLength={300}
              placeholder="Short summary shown on cards and in search results"
              aria-label="Summary"
              className={styles.excerpt}
            />
            <RichTextEditor value={post.content} onChange={(html) => set("content", html)} ariaLabel="Article" />
          </div>
        </article>

        <aside className={styles.side}>
          <section className={styles.sideCard}>
            <h3>Details</h3>
            <label className={styles.label} htmlFor="bp-category">Category</label>
            <SelectField id="bp-category" value={post.category} onChange={(v) => set("category", v)} options={categories.map((c) => ({ value: c.key, label: c.label }))} />
            <label className={styles.label} htmlFor="bp-author">Author</label>
            <div className={styles.pair}>
              <Input id="bp-author" placeholder="Name" value={post.author?.name ?? ""} onChange={(e) => set("author", { name: e.target.value })} />
              <Input placeholder="Role" aria-label="Author role" value={post.author?.title ?? ""} onChange={(e) => set("author", { title: e.target.value })} />
            </div>
            <label className={styles.label} htmlFor="bp-reviewer">Medical reviewer</label>
            <div className={styles.pair}>
              <Input id="bp-reviewer" placeholder="Dr. …" value={post.reviewer?.name ?? ""} onChange={(e) => set("reviewer", { name: e.target.value })} />
              <Input placeholder="Specialty" aria-label="Reviewer specialty" value={post.reviewer?.title ?? ""} onChange={(e) => set("reviewer", { title: e.target.value })} />
            </div>
            {post.reviewer?.name && post.reviewedAt && <ContentStatus status="live">Medically reviewed {dateTime(post.reviewedAt).split(",")[0]}</ContentStatus>}
            <label className={styles.label}>Publish date</label>
            <p className={styles.muted}>{post.publishedAt ? dateTime(post.publishedAt) : "Set when you publish or schedule"}</p>
            <div className={styles.switchRow}>
              <span>Featured on the blog page</span>
              <Switch checked={Boolean(post.featured)} onChange={(v) => set("featured", v)} aria-label="Featured" />
            </div>
          </section>

          <section className={styles.sideCard}>
            <div className={styles.sideHead}>
              <h3>SEO</h3>
              <ContentStatus status={score >= 80 ? "live" : score >= 50 ? "scheduled" : "draft"}>Score {score}</ContentStatus>
            </div>
            <label className={styles.label} htmlFor="bp-slug">URL slug</label>
            <Input id="bp-slug" value={post.slug} onChange={(e) => setPost((p) => ({ ...p, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-") }))} onBlur={(e) => set("slug", e.target.value)} />
            <label className={styles.label} htmlFor="bp-meta-title">Meta title</label>
            <Input id="bp-meta-title" value={post.seo?.metaTitle ?? ""} placeholder={post.title} maxLength={70} showCount onChange={(e) => set("seo", { metaTitle: e.target.value })} />
            <label className={styles.label} htmlFor="bp-meta-desc">Meta description</label>
            <Input.TextArea id="bp-meta-desc" value={post.seo?.metaDescription ?? ""} placeholder={post.excerpt} maxLength={170} showCount autoSize={{ minRows: 3 }} onChange={(e) => set("seo", { metaDescription: e.target.value })} />
            <label className={styles.label} htmlFor="bp-alt">Cover image alt text</label>
            <Input id="bp-alt" value={post.coverAlt ?? ""} maxLength={200} onChange={(e) => set("coverAlt", e.target.value)} />
            <p className={styles.label}>Google preview</p>
            <div className={styles.google}>
              <span className={styles.gUrl}>
                {websiteHost} › blog › {post.slug}
              </span>
              <span className={styles.gTitle}>{metaTitle.length > 60 ? `${metaTitle.slice(0, 58)}…` : metaTitle} | Clinicyza</span>
              <span className={styles.gDesc}>{metaDescription.length > 160 ? `${metaDescription.slice(0, 158)}…` : metaDescription || "Add a meta description."}</span>
            </div>
            <ul className={styles.checks}>
              {seoChecks(post).map((c) => (
                <li key={c.label} className={c.ok ? styles.ok : ""}>
                  <Icon name={c.ok ? "check" : "x"} size={14} strokeWidth={2.4} /> {c.label}
                </li>
              ))}
            </ul>
          </section>

          {!live && (
            <Button size="sm" variant="secondary" className={styles.dangerText} onClick={() => setConfirmDelete(true)}>
              Delete post
            </Button>
          )}
          {live && (
            <Button size="sm" variant="secondary" loading={busy === "archive"} onClick={() => act("archive")}>
              Archive post
            </Button>
          )}
        </aside>
      </div>

      <Drawer open={preview} onClose={() => setPreview(false)} eyebrow="Preview" title={post.title} width={760}>
        {post.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- preview of the uploaded cover
          <img src={post.coverUrl} alt={post.coverAlt ?? ""} className={styles.previewCover} />
        )}
        {post.excerpt && <p className={styles.previewExcerpt}>{post.excerpt}</p>}
        <div className={styles.prose} dangerouslySetInnerHTML={{ __html: post.content || "<p><em>No content yet.</em></p>" }} />
      </Drawer>

      <ConfirmModal open={scheduleOpen} title="Schedule this post" confirmText="Schedule" loading={busy === "schedule"} onCancel={() => setScheduleOpen(false)} onConfirm={() => act("schedule", scheduleAt?.toISOString())}>
        <p className={styles.muted}>The post goes live automatically at this time (your time zone).</p>
        <DatePicker showTime={{ format: "HH:mm", minuteStep: 5 }} format="D MMM YYYY · HH:mm" value={scheduleAt} onChange={setScheduleAt} disabledDate={(d) => d.isBefore(dayjs(), "day")} style={{ width: "100%" }} aria-label="Publish time" />
      </ConfirmModal>

      <ConfirmModal open={confirmDelete} destructive title="Delete this post?" confirmText="Delete" loading={busy === "delete"} onCancel={() => setConfirmDelete(false)} onConfirm={remove}>
        <p>This can&apos;t be undone.</p>
      </ConfirmModal>
    </div>
  );
}
