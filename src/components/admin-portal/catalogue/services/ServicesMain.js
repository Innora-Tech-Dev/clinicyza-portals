"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { App, Checkbox, Collapse, Input, InputNumber, Switch } from "antd";
import PageHeader from "@/components/shared/page-header/PageHeader";
import PermissionGate from "@/components/shared/permission/PermissionGate";
import { createService, deleteService, doctorOptions, listCountries, listServices, updateService, uploadServiceImage } from "@/services/admin";
import Button from "@/ui-components/buttons/Button";
import Avatar from "@/ui-components/cards/Avatar";
import StatusBadge from "@/ui-components/data-display/StatusBadge";
import { SkeletonLines } from "@/ui-components/data-display/Skeleton";
import ConfirmModal from "@/ui-components/feedback/ConfirmModal";
import Drawer from "@/ui-components/feedback/Drawer";
import EmptyState from "@/ui-components/feedback/EmptyState";
import ErrorState from "@/ui-components/feedback/ErrorState";
import MultiSelectField from "@/ui-components/inputs/MultiSelectField";
import SearchField from "@/ui-components/inputs/SearchField";
import SelectField from "@/ui-components/inputs/SelectField";
import TagInput from "@/ui-components/inputs/TagInput";
import { BUFFERS, DURATIONS, SERVICE_CATEGORIES, SERVICE_ICONS, SERVICE_MODES, SPECIALTIES, euroShort } from "../catalogueOptions";
import styles from "../catalogue.module.css";

const EMPTY = {
  name: "", slug: "", category: "general", icon: "stetho", description: "", intro: "", treats: [], cantTreat: [], faqs: [],
  duration: 20, bufferMinutes: 0, modes: ["video"], image: null, active: true, popular: false, prices: [], specialties: [], doctors: [],
  seo: { metaTitle: "", metaDescription: "" },
};
const STATUS = [
  { value: "", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "hidden", label: "Hidden" },
];

/** Admin › Catalogue › Services (Admin p.34): grid + edit drawer. Fixed price per country (spec §3.1). */
export default function ServicesMain() {
  return (
    <PermissionGate permission="catalogue">
      <Services />
    </PermissionGate>
  );
}

function Services() {
  const { message } = App.useApp();
  const [items, setItems] = useState(null);
  const [countries, setCountries] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState(null);

  const load = useCallback(
    () =>
      Promise.all([listServices(), listCountries(), doctorOptions().catch(() => [])])
        .then(([s, c, d]) => {
          setItems(s);
          setCountries(c);
          setDoctors(d);
          setError(null);
        })
        .catch((e) => setError(e.message)),
    [],
  );
  useEffect(() => {
    load();
  }, [load]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (items ?? []).filter(
      (s) => (!category || s.category === category) && (!status || (status === "active" ? s.active : !s.active)) && (!q || `${s.name} ${s.description} ${s.slug}`.toLowerCase().includes(q)),
    );
  }, [items, search, category, status]);
  const enabled = countries.filter((c) => c.enabled);

  const saved = (item, isNew) => {
    setItems((list) => (isNew ? [...list, item] : list.map((s) => (s.id === item.id ? item : s))));
    setEditing(null);
    message.success(item.visible ? "Saved — live on the website within a minute" : item.active ? "Saved — not on the website until it has a price in an enabled country" : "Saved — hidden from the website and booking");
  };
  const removed = (id) => {
    setItems((list) => list.filter((s) => s.id !== id));
    setEditing(null);
    message.success("Service deleted");
  };

  return (
    <>
      <PageHeader
        title="Services"
        description={items ? `${items.length} service${items.length === 1 ? "" : "s"} · ${items.filter((s) => s.active).length} active` : "Fixed price per country — doctors never set prices."}
        actions={
          <Button size="sm" iconLeft="plus" onClick={() => setEditing({ ...EMPTY })} disabled={!items}>
            New service
          </Button>
        }
      />
      <div className={styles.toolbar}>
        <SearchField id="svc-search" aria-label="Search services" placeholder="Search services" value={search} onChange={(e) => setSearch(e.target.value)} />
        <SelectField id="svc-cat" aria-label="Category" value={category} onChange={setCategory} options={[{ value: "", label: "All categories" }, ...SERVICE_CATEGORIES]} style={{ width: 180 }} />
        <SelectField id="svc-status" aria-label="Status" value={status} onChange={setStatus} options={STATUS} style={{ width: 150 }} />
      </div>

      {error ? (
        <ErrorState title="Couldn't load services" description={error} onRetry={load} />
      ) : !items ? (
        <SkeletonLines lines={6} />
      ) : !shown.length ? (
        <EmptyState icon="grid" title={items.length ? "No services match" : "No services yet"} description={items.length ? "Try another search or filter." : "Add your first service to start taking bookings."} />
      ) : (
        <div className={styles.cardGrid}>
          {shown.map((s) => (
            <button key={s.id} type="button" className={`${styles.serviceCard} ${editing?.id === s.id ? styles.serviceCardOn : ""}`} onClick={() => setEditing(structuredClone(s))} aria-label={`Edit ${s.name}`}>
              <div className={styles.cover} style={s.image ? { backgroundImage: `url(${s.image.url})` } : undefined}>
                <span className={styles.coverTag}>{s.categoryLabel}</span>
              </div>
              <div className={styles.cardBody}>
                <strong>{s.name}</strong>
                <span className={`${styles.cardMeta} tabular`}>
                  {s.fromPrice != null ? `from ${euroShort(s.fromPrice)}` : "No price yet"} · {s.duration} min · {s.doctors.length} doctor{s.doctors.length === 1 ? "" : "s"}
                </span>
                <span className={styles.cardFoot}>
                  {s.active ? <StatusBadge status="active" size="sm" /> : <StatusBadge tone="neutral" icon="eyeOff" size="sm">Hidden</StatusBadge>}
                  {s.active && !s.visible && <StatusBadge tone="warning" icon="alert" size="sm">Not bookable</StatusBadge>}
                  {s.popular && <StatusBadge tone="lavender" icon="star" size="sm">Popular</StatusBadge>}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}

      <ServiceDrawer key={editing?.id ?? (editing ? "new" : "closed")} service={editing} countries={countries} enabled={enabled} doctors={doctors} onClose={() => setEditing(null)} onSaved={saved} onDeleted={removed} />
    </>
  );
}

function ServiceDrawer({ service, countries, enabled, doctors, onClose, onSaved, onDeleted }) {
  const { message } = App.useApp();
  const [form, setForm] = useState(service);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const fileInput = useRef(null);
  if (!service || !form) return <Drawer open={false} onClose={onClose} />;

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const err = (key) => errors[key] && <p className={styles.error}>{errors[key]}</p>;
  // Rows: every enabled country, plus disabled countries that already have a price (so it isn't lost)
  const priceCountries = [...enabled, ...countries.filter((c) => !c.enabled && form.prices.some((p) => p.country === c.code))];
  const priceOf = (code) => form.prices.find((p) => p.country === code)?.amount;
  const setPrice = (code, euros) =>
    set("prices", euros == null || euros === "" ? form.prices.filter((p) => p.country !== code) : [...form.prices.filter((p) => p.country !== code), { country: code, amount: Math.round(Number(euros) * 100) }]);
  const doctorIds = form.doctors.map((d) => d.id ?? d);

  const pickImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy("image");
    try {
      const uploaded = await uploadServiceImage(file);
      set("image", { id: uploaded.id, url: uploaded.url });
    } catch (x) {
      message.error(x.details?.[0]?.message ?? x.message);
    } finally {
      setBusy(null);
    }
  };

  const save = async () => {
    setBusy("save");
    setErrors({});
    const body = {
      name: form.name, category: form.category, icon: form.icon, description: form.description, intro: form.intro, treats: form.treats, cantTreat: form.cantTreat,
      faqs: form.faqs.filter((f) => f.question.trim() || f.answer.trim()), duration: form.duration, bufferMinutes: form.bufferMinutes, modes: form.modes,
      image: form.image?.id ?? null, active: form.active, popular: form.popular, prices: form.prices, specialties: form.specialties, doctors: doctorIds, seo: form.seo,
      ...(form.slug && { slug: form.slug }),
    };
    try {
      const item = form.id ? await updateService(form.id, body) : await createService(body);
      onSaved(item, !form.id);
    } catch (x) {
      if (x.details?.length) {
        setErrors(Object.fromEntries(x.details.map((d) => [d.field.split(".")[0], d.message])));
        message.error("Check the highlighted fields");
      } else message.error(x.message);
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    setBusy("delete");
    try {
      await deleteService(form.id);
      onDeleted(form.id);
    } catch (x) {
      message.error(x.message);
      setBusy(null);
    }
  };

  return (
    <Drawer
      open
      onClose={onClose}
      width={560}
      eyebrow={form.id ? "Edit service" : "New service"}
      title={form.name || "Untitled service"}
      footer={
        <div className={styles.footer}>
          {form.id ? (
            <Button size="sm" variant="ghost" className={styles.dangerText} onClick={() => setConfirm(true)}>
              Delete
            </Button>
          ) : (
            <span />
          )}
          <div className={styles.footerRight}>
            <Button size="sm" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button size="sm" loading={busy === "save"} onClick={save}>
              {form.id ? "Save changes" : "Create service"}
            </Button>
          </div>
        </div>
      }
    >
      <div className={styles.switchRow}>
        <span>
          <strong>Active</strong>
          <p className={styles.hint}>Inactive services disappear from the website and booking.</p>
        </span>
        <Switch checked={form.active} onChange={(v) => set("active", v)} aria-label="Active" />
      </div>

      <div className={styles.pair}>
        <div>
          <label className={styles.label} htmlFor="svc-name">Name</label>
          <Input id="svc-name" value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={120} status={errors.name ? "error" : undefined} />
          {err("name")}
        </div>
        <div>
          <label className={styles.label} htmlFor="svc-category">Category</label>
          <SelectField id="svc-category" value={form.category} onChange={(v) => set("category", v)} options={SERVICE_CATEGORIES} />
        </div>
      </div>

      <div className={styles.coverRow}>
        <div className={styles.coverThumb} style={form.image ? { backgroundImage: `url(${form.image.url})` } : undefined} role="img" aria-label={form.image ? "Cover image" : "No cover image"} />
        <div>
          <p className={styles.label} style={{ marginTop: 0 }}>Cover image</p>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={pickImage} />
          <div className={styles.avatars}>
            <Button size="sm" variant="secondary" loading={busy === "image"} onClick={() => fileInput.current?.click()}>
              {form.image ? "Replace image" : "Upload image"}
            </Button>
            {form.image && (
              <Button size="sm" variant="ghost" onClick={() => set("image", null)}>
                Remove
              </Button>
            )}
          </div>
          <p className={styles.hint}>JPG, PNG or WebP up to 4 MB.</p>
        </div>
      </div>

      <label className={styles.label} htmlFor="svc-desc">Description</label>
      <Input.TextArea id="svc-desc" value={form.description} onChange={(e) => set("description", e.target.value)} maxLength={300} showCount autoSize={{ minRows: 2, maxRows: 4 }} placeholder="One or two lines shown on service cards" />

      <p className={styles.label}>Price per country</p>
      {priceCountries.length ? (
        <div className={styles.priceTable}>
          {priceCountries.map((c) => (
            <div key={c.code} className={styles.priceRow}>
              <span>
                {c.name}
                {!c.enabled && <span className={styles.muted}> · disabled</span>}
              </span>
              <InputNumber
                aria-label={`Price in ${c.name}`}
                value={priceOf(c.code) != null ? priceOf(c.code) / 100 : null}
                onChange={(v) => setPrice(c.code, v)}
                min={0}
                max={1000}
                step={1}
                precision={2}
                placeholder="Not offered"
                style={{ width: "100%" }}
                className="tabular"
              />
              <span>{c.currency}</span>
              <button type="button" className={styles.removePrice} aria-label={`Remove price for ${c.name}`} onClick={() => setPrice(c.code, null)}>
                ✕
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className={styles.hint}>Enable a country in Catalogue › Countries first.</p>
      )}
      <p className={styles.hint}>Leave a country empty if the service isn&apos;t offered there. The price shown is the price charged.</p>
      {err("prices")}

      <div className={styles.pair}>
        <div>
          <label className={styles.label} htmlFor="svc-duration">Duration</label>
          <SelectField id="svc-duration" value={form.duration} onChange={(v) => set("duration", v)} options={DURATIONS.some((d) => d.value === form.duration) ? DURATIONS : [...DURATIONS, { value: form.duration, label: `${form.duration} minutes` }]} />
          {err("duration")}
        </div>
        <div>
          <label className={styles.label} htmlFor="svc-buffer">Buffer between bookings</label>
          <SelectField id="svc-buffer" value={form.bufferMinutes} onChange={(v) => set("bufferMinutes", v)} options={BUFFERS} />
        </div>
      </div>
      <p className={styles.hint}>The larger of this buffer and the doctor&apos;s own buffer is kept free after each consultation.</p>

      <p className={styles.label}>Consultation mode</p>
      <Checkbox.Group value={form.modes} onChange={(v) => set("modes", v)} options={SERVICE_MODES} />
      {err("modes")}

      <label className={styles.label} htmlFor="svc-specialties">Specialties</label>
      <MultiSelectField id="svc-specialties" value={form.specialties} onChange={(v) => set("specialties", v)} options={SPECIALTIES} placeholder="Which specialties can provide it" />

      <label className={styles.label} htmlFor="svc-doctors">
        Doctors offering it · {doctorIds.length}
      </label>
      <MultiSelectField
        id="svc-doctors"
        value={doctorIds}
        onChange={(v) => set("doctors", v)}
        options={doctors.map((d) => ({ value: d.id, label: d.isActive ? d.name : `${d.name} (suspended)` }))}
        placeholder="Choose doctors"
        maxTagCount="responsive"
      />
      <div className={styles.avatars} style={{ marginTop: 8 }}>
        {doctorIds.slice(0, 6).map((id) => (
          <Avatar key={id} name={doctors.find((d) => d.id === id)?.name ?? "Doctor"} size="sm" />
        ))}
      </div>
      <p className={styles.hint}>Only verified, active doctors licensed for the patient&apos;s country are offered in booking.</p>
      {err("doctors")}

      <Collapse
        ghost
        className={styles.section}
        items={[
          {
            key: "web",
            label: <strong>Website page</strong>,
            children: (
              <>
                <div className={styles.pair}>
                  <div>
                    <label className={styles.label} htmlFor="svc-slug">Web address</label>
                    <Input id="svc-slug" addonBefore="/services/" value={form.slug} onChange={(e) => set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} placeholder="made from the name" status={errors.slug ? "error" : undefined} />
                    {err("slug")}
                  </div>
                  <div>
                    <label className={styles.label} htmlFor="svc-icon">Icon</label>
                    <SelectField id="svc-icon" value={form.icon} onChange={(v) => set("icon", v)} options={SERVICE_ICONS.map((i) => ({ value: i, label: i }))} />
                  </div>
                </div>
                <div className={styles.switchRow}>
                  <span>Show in “Popular” lists</span>
                  <Switch checked={form.popular} onChange={(v) => set("popular", v)} aria-label="Popular" />
                </div>
                <label className={styles.label} htmlFor="svc-intro">Intro</label>
                <Input.TextArea id="svc-intro" value={form.intro} onChange={(e) => set("intro", e.target.value)} maxLength={1000} showCount autoSize={{ minRows: 3 }} />
                <p className={styles.label}>What we treat (press Enter after each)</p>
                <TagInput value={form.treats} onChange={(v) => set("treats", v.slice(0, 20))} placeholder="Colds and flu" />
                <p className={styles.label}>What we can&apos;t treat online</p>
                <TagInput value={form.cantTreat} onChange={(v) => set("cantTreat", v.slice(0, 20))} placeholder="Medical emergencies — call 112" />
                <p className={styles.label}>FAQs</p>
                {form.faqs.map((f, i) => (
                  <div key={i} className={styles.faqRow}>
                    <Input aria-label={`Question ${i + 1}`} value={f.question} placeholder="Question" onChange={(e) => set("faqs", form.faqs.map((x, j) => (j === i ? { ...x, question: e.target.value } : x)))} maxLength={200} />
                    <Input.TextArea aria-label={`Answer ${i + 1}`} value={f.answer} placeholder="Answer" onChange={(e) => set("faqs", form.faqs.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x)))} maxLength={1000} autoSize={{ minRows: 2 }} />
                    <Button size="sm" variant="ghost" className={styles.dangerText} onClick={() => set("faqs", form.faqs.filter((_, j) => j !== i))}>
                      Remove
                    </Button>
                  </div>
                ))}
                {form.faqs.length < 12 && (
                  <Button size="sm" variant="secondary" iconLeft="plus" onClick={() => set("faqs", [...form.faqs, { question: "", answer: "" }])}>
                    Add question
                  </Button>
                )}
                {err("faqs")}
                <label className={styles.label} htmlFor="svc-mt">Meta title</label>
                <Input id="svc-mt" value={form.seo.metaTitle} onChange={(e) => set("seo", { ...form.seo, metaTitle: e.target.value })} maxLength={70} showCount />
                <label className={styles.label} htmlFor="svc-md">Meta description</label>
                <Input.TextArea id="svc-md" value={form.seo.metaDescription} onChange={(e) => set("seo", { ...form.seo, metaDescription: e.target.value })} maxLength={170} showCount autoSize={{ minRows: 2 }} />
              </>
            ),
          },
        ]}
      />

      <ConfirmModal open={confirm} title={`Delete ${form.name}?`} destructive confirmText="Delete service" loading={busy === "delete"} onConfirm={remove} onCancel={() => setConfirm(false)}>
        It disappears from the website and booking at once. To pause it instead, switch Active off.
      </ConfirmModal>
    </Drawer>
  );
}

