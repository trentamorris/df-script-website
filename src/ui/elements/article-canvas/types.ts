import React from "react";

export interface ArticleNavSection {
  id: string;
  title: string;
  level: number;
}

export interface ArticleCanvasProps {
  /** Raw markdown content to render. When provided, automatically parses headings, code blocks, and sets up TOC */
  markdown?: string | null;
  /** Pre-extracted sections (if not using markdown or providing custom sections) */
  sections?: ArticleNavSection[];
  /** Whether to show the table of contents sidebar and mobile floating menu. Defaults to true when sections exist. */
  showToc?: boolean;
  /** React children rendered in place of or alongside markdown content */
  children?: React.ReactNode;
  /** Loading state displaying standard skeleton */
  isLoading?: boolean;
  /** Optional glistening status text rendered when isLoading is true */
  loadingText?: string;
  /** Error message displaying standard error box */
  error?: string | null;
  /** Top header slot above the content */
  headerSlot?: React.ReactNode;
  /** Active documentation operation indicator for mobile navigation spacing */
  hasActiveDocOp?: boolean;
  /** Custom ref for container element */
  contentContainerRef?: React.RefObject<HTMLDivElement>;
  /** Enable smooth viewport spring-rise reveal on scroll. Defaults to true. */
  animateOnScroll?: boolean;
  /** Show the sliding indicator along the desktop TOC track. Defaults to true. */
  showTocIndicator?: boolean;
  /** Virtualize large markdown documents by only parsing/mounting sections near the viewport. Defaults to false. */
  virtualize?: boolean;
  /** Optional class name */
  className?: string;
}
