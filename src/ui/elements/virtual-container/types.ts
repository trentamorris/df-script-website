import React from "react";

export interface VirtualContainerHandle {
  scrollToIndex: (index: number) => void;
}

export interface VirtualContainerProps<T> {
  /** Array of items to virtualize */
  items: T[];
  /** Render function for each visible item */
  renderItem: (item: T, index: number) => React.ReactNode;
  /** Optional key extractor (defaults to index) */
  getKey?: (item: T, index: number) => string | number;
  /** Reference to the scrollable ancestor element */
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
  /** Estimated height (px) for unmeasured items. Defaults to 280. */
  estimateHeight?: number;
  /** Number of extra items to render above and below the viewport. Defaults to 3. */
  overscan?: number;
  /** Optional callback fired when the top-most visible item index changes */
  onActiveIndexChange?: (index: number) => void;
  /** Optional imperative handle for programmatic scrolling */
  virtualRef?: React.Ref<VirtualContainerHandle>;
  /** Optional class name for the outer wrapper */
  className?: string;
}
