/** Chart series order (spec M1): navy → violet → lavender-300 → success → warning. */
export const SERIES = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)"];

export const formatNumber = (n) => (typeof n === "number" ? n.toLocaleString("en-GB") : n);
