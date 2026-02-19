import { useRef, useState, useCallback, useEffect, type ReactNode } from 'react';

type VirtualListProps = {
  itemCount: number;
  itemHeight: number;
  overscan?: number;
  containerHeight: number;
  renderItem: (index: number, style: React.CSSProperties) => ReactNode;
  onScroll?: () => void;
  className?: string;
};

export function VirtualList({
  itemCount,
  itemHeight,
  overscan = 5,
  containerHeight,
  renderItem,
  onScroll,
  className,
}: VirtualListProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = useState(0);

  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (el) {
      setScrollTop(el.scrollTop);
      onScroll?.();
    }
  }, [onScroll]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.addEventListener('scroll', handleScroll, { passive: true });
    return () => el.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  const totalHeight = itemCount * itemHeight;

  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const visibleCount = Math.ceil(containerHeight / itemHeight) + 2 * overscan;
  const endIndex = Math.min(itemCount, startIndex + visibleCount);

  const items: ReactNode[] = [];
  for (let i = startIndex; i < endIndex; i++) {
    const style: React.CSSProperties = {
      position: 'absolute',
      top: i * itemHeight,
      left: 0,
      right: 0,
      height: itemHeight,
    };
    items.push(renderItem(i, style));
  }

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        height: containerHeight,
        overflow: 'auto',
        position: 'relative',
      }}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        {items}
      </div>
    </div>
  );
}
