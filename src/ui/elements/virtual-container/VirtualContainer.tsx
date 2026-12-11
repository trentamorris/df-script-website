import React from "react";
import type { VirtualContainerProps } from "./types";

export function VirtualContainer<T>({
  items,
  renderItem,
  getKey,
  scrollContainerRef,
  estimateHeight = 300,
  virtualRef,
  className = "",
}: VirtualContainerProps<T>) {
  const wrapperRef = React.useRef<HTMLDivElement>(null);
    const [mountedSet, setMountedSet] = React.useState<Set<number>>(() => {
      const initial = new Set<number>();
      for (let i = 0; i < Math.min(items.length, 8); i++) {
        initial.add(i);
      }
      return initial;
    });

        // Reset initial mounted items when items array changes
        React.useEffect(() => {
          const initial = new Set<number>();
          for (let i = 0; i < Math.min(items.length, 8); i++) {
            initial.add(i);
          }
        setMountedSet(initial);
      }, [items]);

    // Single shared IntersectionObserver to lazily mount items as they approach the viewport
    React.useEffect(() => {
      const wrapper = wrapperRef.current;
      if (!wrapper || items.length === 0) return;

      const observer = new IntersectionObserver(
        (entries) => {
          const toMount: number[] = [];
          for (const entry of entries) {
            if (entry.isIntersecting) {
              const idxAttr = entry.target.getAttribute("data-virtual-index");
              if (idxAttr !== null) {
                toMount.push(Number(idxAttr));
              }
              observer.unobserve(entry.target);
            }
          }
          if (toMount.length > 0) {
            setMountedSet((prev) => {
              let changed = false;
              const next = new Set(prev);
              for (const idx of toMount) {
                if (!next.has(idx)) {
                  next.add(idx);
                  changed = true;
                }
              }
              return changed ? next : prev;
            });
          }
        },
        {
          root: scrollContainerRef?.current ?? null,
          rootMargin: "800px 0px",
        }
      );

      const children = wrapper.children;
      for (let i = 0; i < children.length; i++) {
        observer.observe(children[i]);
      }

      return () => observer.disconnect();
    }, [items, scrollContainerRef]);

    React.useImperativeHandle(
      virtualRef,
      () => ({
        scrollToIndex: (index: number) => {
          const wrapper = wrapperRef.current;
          if (!wrapper || index < 0 || index >= items.length) return;

          // Ensure target and neighbors are mounted immediately
          setMountedSet((prev) => {
            const next = new Set(prev);
            for (let i = Math.max(0, index - 2); i <= Math.min(items.length - 1, index + 4); i++) {
              next.add(i);
            }
            return next;
          });

            const targetEl = wrapper.querySelector(`[data-virtual-index="${index}"]`);
            const container = scrollContainerRef?.current;
            if (targetEl && container) {
              const scrollExact = () => {
                const cRect = container.getBoundingClientRect();
                const tRect = targetEl.getBoundingClientRect();
                const top = container.scrollTop + (tRect.top - cRect.top) - 24;
                container.scrollTo({ top: Math.max(0, top), behavior: "auto" });
              };
              scrollExact();
              requestAnimationFrame(scrollExact);
            } else if (targetEl) {
              targetEl.scrollIntoView({ behavior: "auto", block: "start" });
            }
          },
        }),
      [items.length]
    );

return (
    <div ref={wrapperRef} className={className}>
      {items.map((item, index) => {
        const key = getKey ? getKey(item, index) : index;
        const isMounted = mountedSet.has(index);
        return (
          <div
            key={key}
            id={typeof key === "string" ? key : undefined}
            data-virtual-index={index}
            style={{
              contentVisibility: "auto",
              containIntrinsicSize: `auto ${estimateHeight}px`,
            }}
          >
            {isMounted ? renderItem(item, index) : null}
          </div>
        );
      })}
    </div>
    );
}
