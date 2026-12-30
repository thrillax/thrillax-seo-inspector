# Thrillax SEO Inspector

Free, open-source Chrome extension that shows a page's on-page SEO in one click.

Click the toolbar icon on any regular web page and the popup reports:

- Title and meta description, with character counts and length hints
- Canonical URL, meta robots, language, and viewport
- H1 to H6 outline, with flags for a missing or repeated H1
- JSON-LD `@type` values, microdata presence, and a Rich Results Test link
- Open Graph and Twitter card tags
- Images missing alt text
- Internal, external, and nofollow link counts
- Word count
- A plain-text **Copy report** button

Made by [Thrillax](https://www.thrillax.com/tools/?utm_source=seo-inspector&utm_medium=extension&utm_campaign=free-tool), an AI-led, organic-first SEO and digital marketing agency from Ahmedabad, India.

## Install (Load unpacked)

This repo has no build step. Load it as-is.

1. Download or clone this repository.
2. Open Chrome and go to `chrome://extensions`.
3. Turn on **Developer mode**.
4. Click **Load unpacked**.
5. Select the folder that contains `manifest.json`.
6. Pin **Thrillax SEO Inspector**, open a website, and click the toolbar icon.

Works from a local checkout. No compile, bundler, or package install is required.

## Permissions

The extension asks only for:

- `activeTab`: read the tab you inspect after you click the icon
- `scripting`: run the on-page SEO check in that tab

It does not request host permissions.

## Privacy

Thrillax SEO Inspector collects nothing.

- No analytics or tracking
- No remote code
- No network calls, except when you click a link (Rich Results Test, or the Thrillax footer)
- Page data stays in the popup for that click and is discarded when the popup closes

See [PRIVACY.md](PRIVACY.md) for the Chrome Web Store privacy text.

## License

MIT. See [LICENSE](LICENSE).

## Made by Thrillax

[Free tools from Thrillax](https://www.thrillax.com/tools/?utm_source=seo-inspector&utm_medium=extension&utm_campaign=free-tool)
