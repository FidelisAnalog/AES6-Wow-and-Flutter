# Two builds: standalone and embed

The app is built two ways from the same source.

| Build | Command | Output | What it is |
|---|---|---|---|
| Standalone | `npm run build` | `dist/` | The app as its own page (`index.html`). It owns the page: logo, light/dark switch, page background. |
| Embed | `npm run build:embed` | `dist/embed/` | The app as one script for a page on another site. |

## Using the embed

```html
<div id="wow-flutter"></div>
<script src="wow-flutter.js"></script>
<script>WowFlutter.mount(document.getElementById('wow-flutter'));</script>
```

`dist/embed/` holds:

| File | What it is |
|---|---|
| `wow-flutter.js` | The app. Defines one global, `WowFlutter`. |
| `python/wf_core.py` | Fetched by the app at run time, from next to the script. Keep it there. |
| `embed-test.html` | A deliberately unfriendly host page, for checking the embed. |
| `wow-flutter.md` | A page for a Jekyll "Just the Docs" site that mounts the app. |

`WowFlutter.mount(element, options)` builds the app inside `element` and returns `{ unmount() }`. One mount per page at a time. If the static files are not next to the script, pass `{ assetBase: '/some/folder/' }`.

## How the embed differs from the standalone page

- No logo and no light/dark switch. The host page has its own logo, and the embed is dark only. The title stays.
- Nothing is set on the page's `<html>` or `<body>`. The app's background and fonts are set on a wrapper inside the mount.
- No stored theme choice, no Ctrl+Shift+T shortcut, no `setTheme` messages, and the `theme` URL parameter is ignored.
- No `<h1>`-`<h6>` tags. The title is a `<div role="heading">`.
- No outer gutters: the host page supplies those.
- The height still follows the window, so the empty state keeps its spacing. Standalone, the app is at least one window tall. Embedded, it is at least tall enough to end at the bottom of the window (the window height less what the host page puts above it), and never less than three quarters of the window. See `src/components/Layout/useWindowFill.js`.

The `file`, `embed` and `hidePanel` URL parameters work as in the standalone page. They are read from the host page's URL.

## How it is kept apart from the host page

- **Everything lives inside the mount.** `mount()` adds one wrapper, `#wf-embed`, holding the app's `<style>` tags, the app, and its tooltips. `unmount()` removes it.
- **The app's rules outrank the page's.** Every generated rule is prefixed with the wrapper's id (`#wf-embed .css-...`). See `src/embed/scopeStyles.js`.
- **Page rules for bare tags do not show through.** One rule rolls every element in the mount back to the browser's defaults, which is what the standalone page starts from. SVG contents and Plotly charts are left out of that rule.
- **Nothing is inherited from the page.** The wrapper starts from `all: initial`.
- **The page's globals are left alone.** Plotly's build sets `window.Plotly`; the embed puts back whatever the page had.

What it cannot defend against: a page rule marked `!important` on a tag or class the app renders. That is why the embed renders no heading tags; Just the Docs forces the size of bare `h1`-`h6` that way.

What still reaches the page: Plotly adds its own stylesheet to `<head>` (its rules are all under its own class names), and the Python runtime is loaded from a CDN with a `<script>` tag, which defines `loadPyodide`.

Text sizes are in `rem`, so they follow the host page's root font size. A host with a 14px root shows the app 12.5% smaller than the standalone page.

## Checking the embed

Serve `dist/embed/` over http and open `embed-test.html`. The app should look as it does standalone, minus the logo and the switch, and the test page around it should keep its own ugly styles.

The comparison that was used when the embed was built: load the same file in the standalone page (dark) and in the embed, then compare the computed styles of every element. They should be identical.

That comparison does not cover positions. Check the empty state by eye as well, at more than one window height: the file box should sit with clear space above and below it, as it does standalone.
