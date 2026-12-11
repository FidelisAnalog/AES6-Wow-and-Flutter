/**
 * Settings that differ between the two builds of the app.
 *
 * Standalone (index.html + main.jsx): the app owns the page. The defaults below apply.
 * Embed (embed.jsx): the app is mounted inside one element of someone else's page.
 * embed.jsx calls configureRuntime() once, before the first render.
 *
 * These are plain values, not React state: they are fixed for the life of a mount.
 */
const runtime = {
  /** True in the embed build. */
  embedded: false,
  /** Where the app's own static files are fetched from. Always ends with "/". */
  assetBase: import.meta.env.BASE_URL || '/',
  /** Embed only: selector that every style rule is prefixed with. */
  scopeSelector: null,
  /** Embed only: element the generated <style> tags are put in. */
  styleContainer: null,
  /** Embed only: element that tooltips and other pop-ups are rendered into. */
  portalContainer: null,
};

export function configureRuntime(values) {
  Object.assign(runtime, values);
  if (!runtime.assetBase.endsWith('/')) runtime.assetBase += '/';
}

export function isEmbedded() {
  return runtime.embedded;
}

/** URL of one of the app's own static files, e.g. assetUrl('python/wf_core.py'). */
export function assetUrl(path) {
  return runtime.assetBase + path;
}

export default runtime;
