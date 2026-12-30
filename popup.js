const TITLE_MIN = 30;
const TITLE_MAX = 60;
const DESC_MIN = 70;
const DESC_MAX = 160;

const statusEl = document.getElementById("status");
const reportEl = document.getElementById("report");
const pageUrlEl = document.getElementById("pageUrl");
const copyBtn = document.getElementById("copyBtn");

let latestReport = null;
let latestText = "";

function lengthHint(length, min, max, emptyLabel) {
  if (!length) return { kind: "bad", text: emptyLabel };
  if (length < min) return { kind: "short", text: "too short" };
  if (length > max) return { kind: "long", text: "too long" };
  return { kind: "good", text: "good" };
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function displayValue(value) {
  if (!value) return '<span class="value empty">Not found</span>';
  return '<span class="value">' + escapeHtml(value) + "</span>";
}

function hintBadge(hint) {
  return '<span class="hint ' + hint.kind + '">' + escapeHtml(hint.text) + "</span>";
}

function renderMap(map) {
  const keys = Object.keys(map || {});
  if (!keys.length) return '<p class="note">None found</p>';
  return (
    '<dl class="kv">' +
    keys
      .map(
        (key) =>
          "<div><dt>" +
          escapeHtml(key) +
          "</dt><dd>" +
          escapeHtml(map[key] || "") +
          "</dd></div>"
      )
      .join("") +
    "</dl>"
  );
}

function renderHeadings(headings) {
  const flags = [];
  if (headings.missingH1) flags.push('<span class="hint bad">missing H1</span>');
  if (headings.multipleH1) flags.push('<span class="hint warn">multiple H1</span>');
  if (!flags.length) flags.push('<span class="hint good">one H1</span>');

  const counts =
    "H1 " +
    headings.counts.h1 +
    " · H2 " +
    headings.counts.h2 +
    " · H3 " +
    headings.counts.h3 +
    " · H4 " +
    headings.counts.h4 +
    " · H5 " +
    headings.counts.h5 +
    " · H6 " +
    headings.counts.h6;

  let list = '<p class="note">No headings found</p>';
  if (headings.items.length) {
    list = renderNestedHeadings(headings.items);
    if (headings.truncated) {
      list += '<p class="note">Showing the first ' + headings.items.length + " headings.</p>";
    }
  }

  return (
    '<p class="value">' +
    escapeHtml(counts) +
    " " +
    flags.join(" ") +
    "</p>" +
    list
  );
}

function renderNestedHeadings(items) {
  let html = "";
  const stack = [0];
  for (const item of items) {
    while (stack.length > 1 && item.level < stack[stack.length - 1]) {
      html += "</li></ul>";
      stack.pop();
    }
    if (item.level > stack[stack.length - 1]) {
      html += '<ul class="outline">';
      stack.push(item.level);
    } else {
      html += "</li>";
    }
    html +=
      '<li><span class="lvl">H' +
      item.level +
      "</span> " +
      escapeHtml(item.text);
  }
  while (stack.length > 1) {
    html += "</li></ul>";
    stack.pop();
  }
  return html;
}

function richResultsUrl(pageUrl) {
  return "https://search.google.com/test/rich-results?url=" + encodeURIComponent(pageUrl);
}

function buildPlainText(data) {
  const titleHint = lengthHint(data.titleLength, TITLE_MIN, TITLE_MAX, "missing");
  const descHint = lengthHint(data.descriptionLength, DESC_MIN, DESC_MAX, "missing");
  const lines = [
    "Thrillax SEO Inspector",
    "URL: " + data.url,
    "",
    "Title (" + data.titleLength + ", " + titleHint.text + "): " + (data.title || "(missing)"),
    "Meta description (" +
      data.descriptionLength +
      ", " +
      descHint.text +
      "): " +
      (data.description || "(missing)"),
    "Canonical: " + (data.canonical || "(missing)"),
    "Meta robots: " + (data.robots || "(missing)"),
    "Lang: " + (data.lang || "(missing)"),
    "Viewport: " + (data.viewport || "(missing)"),
    "",
    "Headings: H1 " +
      data.headings.counts.h1 +
      ", H2 " +
      data.headings.counts.h2 +
      ", H3 " +
      data.headings.counts.h3 +
      ", H4 " +
      data.headings.counts.h4 +
      ", H5 " +
      data.headings.counts.h5 +
      ", H6 " +
      data.headings.counts.h6
  ];

  if (data.headings.missingH1) lines.push("Heading flag: missing H1");
  if (data.headings.multipleH1) lines.push("Heading flag: multiple H1");
  for (const item of data.headings.items) {
    lines.push("  H" + item.level + ": " + item.text);
  }

  lines.push("");
  lines.push(
    "JSON-LD types: " +
      (data.jsonLd.types.length ? data.jsonLd.types.join(", ") : "(none)")
  );
  lines.push("JSON-LD blocks: " + data.jsonLd.blockCount);
  lines.push("Microdata: " + (data.microdata ? "present" : "not found"));
  lines.push("Rich Results Test: " + richResultsUrl(data.url));

  lines.push("");
  lines.push("Open Graph:");
  const ogKeys = Object.keys(data.openGraph);
  if (!ogKeys.length) lines.push("  (none)");
  else ogKeys.forEach((key) => lines.push("  " + key + ": " + data.openGraph[key]));

  lines.push("Twitter card:");
  const twKeys = Object.keys(data.twitter);
  if (!twKeys.length) lines.push("  (none)");
  else twKeys.forEach((key) => lines.push("  " + key + ": " + data.twitter[key]));

  lines.push("");
  lines.push(
    "Images missing alt text: " +
      data.images.missingCount +
      " of " +
      data.images.total
  );
  data.images.items.forEach((item) => {
    lines.push("  [" + item.reason + "] " + item.src);
  });

  lines.push("");
  lines.push(
    "Links: " +
      data.links.internal +
      " internal, " +
      data.links.external +
      " external, " +
      data.links.nofollow +
      " nofollow"
  );
  lines.push("Word count: " + data.wordCount);
  lines.push("");
  lines.push("Free tool by Thrillax: https://www.thrillax.com/tools/?utm_source=seo-inspector&utm_medium=extension&utm_campaign=free-tool");
  return lines.join("\n");
}

function renderReport(data) {
  const titleHint = lengthHint(data.titleLength, TITLE_MIN, TITLE_MAX, "missing");
  const descHint = lengthHint(data.descriptionLength, DESC_MIN, DESC_MAX, "missing");
  const types = data.jsonLd.types.length
    ? '<div class="chips">' +
      data.jsonLd.types.map((type) => '<span class="chip">' + escapeHtml(type) + "</span>").join("") +
      "</div>"
    : '<p class="note">No JSON-LD @type values found</p>';

  const imageList = data.images.missingCount
    ? "<details><summary>Show " +
      data.images.missingCount +
      " image" +
      (data.images.missingCount === 1 ? "" : "s") +
      "</summary><ul class=\"plain-list\">" +
      data.images.items
        .map(
          (item) =>
            "<li>" + escapeHtml(item.reason) + ": " + escapeHtml(item.src) + "</li>"
        )
        .join("") +
      "</ul>" +
      (data.images.truncated
        ? '<p class="note">List truncated to the first ' + data.images.items.length + " images.</p>"
        : "") +
      "</details>"
    : '<p class="note">Every image has alt text</p>';

  reportEl.innerHTML =
    '<section class="section"><h2>Title and description</h2>' +
    '<div class="row"><span class="label">Title</span><div>' +
    displayValue(data.title) +
    " <span class=\"note\">" +
    data.titleLength +
    " chars</span> " +
    hintBadge(titleHint) +
    "</div></div>" +
    '<div class="row"><span class="label">Description</span><div>' +
    displayValue(data.description) +
    " <span class=\"note\">" +
    data.descriptionLength +
    " chars</span> " +
    hintBadge(descHint) +
    "</div></div></section>" +
    '<section class="section"><h2>Indexing signals</h2>' +
    '<div class="row"><span class="label">Canonical</span>' +
    displayValue(data.canonical) +
    "</div>" +
    '<div class="row"><span class="label">Robots</span>' +
    displayValue(data.robots) +
    "</div>" +
    '<div class="row"><span class="label">Lang</span>' +
    displayValue(data.lang) +
    "</div>" +
    '<div class="row"><span class="label">Viewport</span>' +
    displayValue(data.viewport) +
    "</div></section>" +
    '<section class="section"><h2>Headings</h2>' +
    renderHeadings(data.headings) +
    "</section>" +
    '<section class="section"><h2>Structured data</h2>' +
    types +
    '<p class="note">JSON-LD blocks: ' +
    data.jsonLd.blockCount +
    (data.jsonLd.parseErrors
      ? " · " + data.jsonLd.parseErrors + " block(s) could not be parsed"
      : "") +
    "</p>" +
    '<p class="note">Microdata: ' +
    (data.microdata ? "present" : "not found") +
    "</p>" +
    '<p><a class="ext-link" href="' +
    escapeHtml(richResultsUrl(data.url)) +
    '" target="_blank" rel="noopener noreferrer">Open Rich Results Test</a></p>' +
    "</section>" +
    '<section class="section"><h2>Open Graph</h2>' +
    renderMap(data.openGraph) +
    "</section>" +
    '<section class="section"><h2>Twitter card</h2>' +
    renderMap(data.twitter) +
    "</section>" +
    '<section class="section"><h2>Images</h2>' +
    '<p class="value">' +
    data.images.missingCount +
    " missing alt text of " +
    data.images.total +
    " images</p>" +
    imageList +
    "</section>" +
    '<section class="section"><h2>Links and words</h2>' +
    '<div class="metrics">' +
    '<div class="metric"><strong>' +
    data.links.internal +
    "</strong><span>Internal</span></div>" +
    '<div class="metric"><strong>' +
    data.links.external +
    "</strong><span>External</span></div>" +
    '<div class="metric"><strong>' +
    data.links.nofollow +
    "</strong><span>Nofollow</span></div>" +
    "</div>" +
    '<p class="note">Word count: ' +
    data.wordCount +
    "</p></section>";
}

function showError(message) {
  statusEl.hidden = false;
  statusEl.className = "status error";
  statusEl.textContent = message;
  reportEl.hidden = true;
  copyBtn.disabled = true;
}

async function inspectActiveTab() {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tab = tabs[0];
    if (!tab || tab.id == null) {
      showError("No active tab found.");
      return;
    }

    const url = tab.url || "";
    if (!/^https?:/i.test(url)) {
      showError("Open a regular web page, then click the toolbar icon again.");
      return;
    }

    pageUrlEl.hidden = false;
    pageUrlEl.textContent = url;

    const injected = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["analyze.js"]
    });

    const data = injected && injected[0] && injected[0].result;
    if (!data) {
      showError("Could not read this page.");
      return;
    }

    latestReport = data;
    latestText = buildPlainText(data);
    statusEl.hidden = true;
    reportEl.hidden = false;
    renderReport(data);
    copyBtn.disabled = false;
  } catch (err) {
    showError("This page cannot be inspected. Try a normal http or https tab.");
  }
}

copyBtn.addEventListener("click", async () => {
  if (!latestText) return;
  try {
    await navigator.clipboard.writeText(latestText);
    copyBtn.textContent = "Copied";
    setTimeout(() => {
      copyBtn.textContent = "Copy report";
    }, 1400);
  } catch (err) {
    copyBtn.textContent = "Copy failed";
    setTimeout(() => {
      copyBtn.textContent = "Copy report";
    }, 1400);
  }
});

inspectActiveTab();
