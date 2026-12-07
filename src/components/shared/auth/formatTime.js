/** "10:42 CET" in the viewer's own timezone, with the zone named (spec §1). */
export const timeWithZone = (iso) =>
  iso
    ? new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit", timeZoneName: "short" }).format(new Date(iso))
    : "";
