import React from "react";
import type { DocsVersion } from "../types";
const DOCS_PATTERN = /^\/docs\/(.+)$/;
const VERSIONED_DOCS_PATTERN = /^\/docs\/(latest|\d+\.\d+\.\d+)\/(.+)$/;

const DEFAULT_VERSION: DocsVersion = "v2.6.0";
const DEFAULT_TITLE = document.title;
const ROUTE_TITLES: Record<string, string> = {
  "/about": "About",
  "/notebook": "Notebook",
  "/llm": "LLM Reference",
  "/support": "Support",
};

function _syncDocumentTitle(pathname: string) {
  const versioned = pathname.match(VERSIONED_DOCS_PATTERN);
  const docs = versioned ? null : pathname.match(DOCS_PATTERN);
  const normalized = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;
  const pageTitle = (docs?.[1] ? decodeURIComponent(docs[1]) : null) ?? ROUTE_TITLES[normalized];
  document.title = pageTitle ? `${pageTitle} - df-script` : DEFAULT_TITLE;
}

function getUrlVersion(): DocsVersion {
  const v = new URLSearchParams(window.location.search).get("v");
  return (v as DocsVersion) || DEFAULT_VERSION;
}

export function useRouter() {
  const [path, setPath] = React.useState(() => window.location.pathname);
  const versionedMatch = path.match(VERSIONED_DOCS_PATTERN);
  const docsMatch = versionedMatch ? null : path.match(DOCS_PATTERN);
  const [activeVersion, setActiveVersion] = React.useState<DocsVersion>(() =>
    versionedMatch ? (versionedMatch[1] as DocsVersion) : getUrlVersion()
  );

  // Redirect legacy /docs/{version}/{op} URLs to clean /docs/{op} (preserving ?v= only for non-latest versions)
  React.useEffect(() => {
    if (!versionedMatch) return;
    const [, urlVersion, opPath] = versionedMatch;
    const query = urlVersion && urlVersion !== "latest" ? `?v=${encodeURIComponent(urlVersion)}` : "";
    const cleanPath = `/docs/${opPath}`;
    window.history.replaceState({}, "", cleanPath + query);
    setPath(cleanPath);
    if (urlVersion !== "latest") {
      setActiveVersion(urlVersion as DocsVersion);
    }
  }, [path]);

  // Sync browser tab title with the active route
  React.useEffect(() => {
  _syncDocumentTitle(path);
}, [path]);

// Listen for browser back/forward navigation
React.useEffect(() => {
  const onPopState = () => {
    setPath(window.location.pathname);
    setActiveVersion(getUrlVersion());
  };
  window.addEventListener("popstate", onPopState);
  return () => window.removeEventListener("popstate", onPopState);
}, []);

// Intercept same-origin anchor clicks for SPA navigation
React.useEffect(() => {
  const onLinkClick = (e: MouseEvent) => {
    const target = (e.target as HTMLElement).closest("a");
    if (!target?.href || target.host !== window.location.host) return;
    if (target.target || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const url = new URL(target.href);
    const newPath = url.pathname + url.search;
    window.history.pushState({}, "", newPath);
    setPath(url.pathname);
    setActiveVersion((url.searchParams.get("v") as DocsVersion) || "");
  };
  document.addEventListener("click", onLinkClick);
  return () => document.removeEventListener("click", onLinkClick);
}, []);

// Keep <link rel="canonical"> in sync with the clean unversioned URL
React.useEffect(() => {
  const canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) return;
  const cleanPath = path === "/" ? "/" : path.replace(/\/+$/, "");
  canonical.setAttribute("href", `https://df-script.js.org${cleanPath}`);
}, [path]);

/** Update the browser URL and canonical tag without triggering a React re-render. */
const syncUrl = (newPath: string, replace = true) => {
  if (replace) {
    window.history.replaceState({}, "", newPath);
  } else {
    window.history.pushState({}, "", newPath);
  }
  const canonical = document.querySelector('link[rel="canonical"]');
  const [pathname] = newPath.split("?");
  if (canonical) {
    const cleanPath = pathname === "/" ? "/" : pathname.replace(/\/+$/, "");
    canonical.setAttribute("href", `https://df-script.js.org${cleanPath}`);
  }
  _syncDocumentTitle(pathname);
};

/** Navigate to any path, updating the browser URL and reactive path state. */
const navigate = (newPath: string) => {
  window.history.pushState({}, "", newPath);
  const [pathname] = newPath.split("?");
  setPath(pathname);
};

/**
 * Switch the active documentation version in state without modifying the clean URL.
 */
const setVersion = (version: DocsVersion) => {
  setActiveVersion(version);
};

const isDocs = !!docsMatch || !!versionedMatch;
const activeOpName = docsMatch
  ? decodeURIComponent(docsMatch[1])
  : versionedMatch
    ? decodeURIComponent(versionedMatch[2])
    : "";

return {
  path,
  navigate,
  syncUrl,
  activeVersion,
  setVersion,
  isDocs,
  activeOpName,
};
}
