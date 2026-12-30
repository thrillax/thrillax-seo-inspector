(() => {
  const MAX_HEADINGS = 250;
  const MAX_IMAGES = 80;
  const MAX_TYPES = 40;

  function textOf(el) {
    return (el && (el.innerText || el.textContent) || "").replace(/\s+/g, " ").trim();
  }

  function metaContent(selector) {
    const el = document.querySelector(selector);
    if (!el) return "";
    return (el.getAttribute("content") || "").trim();
  }

  function collectMetaMap(attr, prefix) {
    const out = {};
    const nodes = document.querySelectorAll("meta[" + attr + "]");
    for (const node of nodes) {
      const key = (node.getAttribute(attr) || "").trim();
      if (!key.toLowerCase().startsWith(prefix)) continue;
      const value = (node.getAttribute("content") || "").trim();
      if (!out[key]) out[key] = value;
    }
    return out;
  }

  function collectJsonLdTypes() {
    const types = [];
    const seen = new Set();

    function addType(value) {
      if (value == null) return;
      if (Array.isArray(value)) {
        value.forEach(addType);
        return;
      }
      const label = String(value).trim();
      if (!label || seen.has(label) || types.length >= MAX_TYPES) return;
      seen.add(label);
      types.push(label);
    }

    function walk(node, depth) {
      if (node == null || depth > 12) return;
      if (Array.isArray(node)) {
        node.forEach((item) => walk(item, depth + 1));
        return;
      }
      if (typeof node !== "object") return;
      if (Object.prototype.hasOwnProperty.call(node, "@type")) {
        addType(node["@type"]);
      }
      if (node["@graph"]) walk(node["@graph"], depth + 1);
      for (const key of Object.keys(node)) {
        if (key === "@type" || key === "@graph") continue;
        const child = node[key];
        if (child && typeof child === "object") walk(child, depth + 1);
      }
    }

    const scripts = document.querySelectorAll('script[type="application/ld+json"]');
    let parseErrors = 0;
    for (const script of scripts) {
      const raw = (script.textContent || "").trim();
      if (!raw) continue;
      try {
        walk(JSON.parse(raw), 0);
      } catch (err) {
        parseErrors += 1;
      }
    }

    return {
      types,
      blockCount: scripts.length,
      parseErrors
    };
  }

  function headingOutline() {
    const nodes = document.querySelectorAll("h1, h2, h3, h4, h5, h6");
    const counts = { h1: 0, h2: 0, h3: 0, h4: 0, h5: 0, h6: 0 };
    const items = [];
    for (const node of nodes) {
      const level = Number(node.tagName.charAt(1));
      const key = "h" + level;
      counts[key] += 1;
      if (items.length < MAX_HEADINGS) {
        items.push({
          level,
          text: textOf(node) || "(empty heading)"
        });
      }
    }
    return {
      counts,
      total: nodes.length,
      items,
      truncated: nodes.length > items.length,
      missingH1: counts.h1 === 0,
      multipleH1: counts.h1 > 1
    };
  }

  function imagesMissingAlt() {
    const images = document.querySelectorAll("img");
    const missing = [];
    for (const img of images) {
      const hasAlt = img.hasAttribute("alt");
      const alt = hasAlt ? String(img.getAttribute("alt") || "").trim() : "";
      if (hasAlt && alt) continue;
      if (missing.length < MAX_IMAGES) {
        missing.push({
          src: img.currentSrc || img.src || img.getAttribute("src") || "(no src)",
          reason: hasAlt ? "empty alt" : "missing alt"
        });
      }
    }
    let missingCount = 0;
    for (const img of images) {
      const hasAlt = img.hasAttribute("alt");
      const alt = hasAlt ? String(img.getAttribute("alt") || "").trim() : "";
      if (!hasAlt || !alt) missingCount += 1;
    }
    return {
      total: images.length,
      missingCount,
      items: missing,
      truncated: missingCount > missing.length
    };
  }

  function linkStats() {
    const anchors = document.querySelectorAll("a[href]");
    const pageHost = location.hostname.replace(/^www\./i, "").toLowerCase();
    let internal = 0;
    let external = 0;
    let nofollow = 0;
    let other = 0;

    for (const anchor of anchors) {
      const rel = (anchor.getAttribute("rel") || "").toLowerCase().split(/\s+/);
      if (rel.includes("nofollow")) nofollow += 1;

      const raw = (anchor.getAttribute("href") || "").trim();
      if (!raw || raw.startsWith("javascript:") || raw.startsWith("mailto:") || raw.startsWith("tel:")) {
        other += 1;
        continue;
      }

      let url;
      try {
        url = new URL(anchor.href, location.href);
      } catch (err) {
        other += 1;
        continue;
      }

      if (url.protocol !== "http:" && url.protocol !== "https:") {
        other += 1;
        continue;
      }

      const host = url.hostname.replace(/^www\./i, "").toLowerCase();
      if (!host || host === pageHost) internal += 1;
      else external += 1;
    }

    return {
      total: anchors.length,
      internal,
      external,
      nofollow,
      other
    };
  }

  function wordCount() {
    const root = document.body;
    if (!root) return 0;
    const text = (root.innerText || "").replace(/\s+/g, " ").trim();
    if (!text) return 0;
    return text.split(" ").filter(Boolean).length;
  }

  const title = (document.title || "").trim();
  const description = metaContent('meta[name="description" i]') || metaContent('meta[name="Description"]');
  const canonicalEl = document.querySelector('link[rel="canonical" i], link[rel="canonical"]');
  const canonical = canonicalEl ? (canonicalEl.href || canonicalEl.getAttribute("href") || "").trim() : "";
  const robots = metaContent('meta[name="robots" i]') || metaContent('meta[name="googlebot" i]');
  const lang = (document.documentElement.getAttribute("lang") || document.documentElement.lang || "").trim();
  const viewport = metaContent('meta[name="viewport" i]');
  const jsonLd = collectJsonLdTypes();
  const microdata = Boolean(document.querySelector("[itemscope], [itemtype], [itemprop]"));

  return {
    url: location.href,
    title,
    titleLength: title.length,
    description,
    descriptionLength: description.length,
    canonical,
    robots,
    lang,
    viewport,
    headings: headingOutline(),
    jsonLd,
    microdata,
    openGraph: collectMetaMap("property", "og:"),
    twitter: Object.assign(
      {},
      collectMetaMap("name", "twitter:"),
      collectMetaMap("property", "twitter:")
    ),
    images: imagesMissingAlt(),
    links: linkStats(),
    wordCount: wordCount()
  };
})();
