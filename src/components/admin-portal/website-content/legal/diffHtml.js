/**
 * Block-level comparison of two HTML documents (paragraphs, headings, list items) for
 * "Compare with v3.1" (Admin p.39). Returns HTML with <ins>ADDED</ins> / <del>REMOVED</del> blocks.
 * Runs in the browser only (DOMParser).
 */
function blocks(html) {
  const doc = new DOMParser().parseFromString(`<div>${html || ""}</div>`, "text/html");
  const out = [];
  const walk = (node) => {
    for (const el of node.children) {
      if (["UL", "OL", "ASIDE", "BLOCKQUOTE", "DIV"].includes(el.tagName) && el.children.length) walk(el);
      else out.push({ tag: el.tagName.toLowerCase(), text: el.textContent.trim().replace(/\s+/g, " "), html: el.innerHTML });
    }
  };
  walk(doc.body.firstChild);
  return out.filter((b) => b.text);
}

const esc = (s) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);

export function diffHtml(oldHtml, newHtml) {
  const a = blocks(oldHtml);
  const b = blocks(newHtml);
  // LCS table on block text
  const dp = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) dp[i][j] = a[i].text === b[j].text ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const parts = [];
  let i = 0;
  let j = 0;
  let changes = 0;
  const wrap = (blk, inner) => (/^h[2-4]$/.test(blk.tag) ? `<${blk.tag}>${inner}</${blk.tag}>` : `<p>${inner}</p>`);
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i].text === b[j].text) {
      parts.push(wrap(b[j], b[j].html));
      i++;
      j++;
    } else if (j < b.length && (i >= a.length || dp[i][j + 1] >= dp[i + 1][j])) {
      parts.push(wrap(b[j], `<ins><strong>ADDED</strong> ${esc(b[j].text)}</ins>`));
      j++;
      changes++;
    } else {
      parts.push(wrap(a[i], `<del><strong>REMOVED</strong> ${esc(a[i].text)}</del>`));
      i++;
      changes++;
    }
  }
  return { html: parts.join(""), changes };
}
