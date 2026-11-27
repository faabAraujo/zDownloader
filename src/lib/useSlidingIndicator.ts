import { useEffect, useLayoutEffect, useRef } from 'react';

interface IndicatorBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

function computeBox(el: HTMLElement | null): IndicatorBox | null {
  if (!el) return null;
  if (el.offsetWidth === 0 || el.offsetHeight === 0) return null;
  return {
    x: el.offsetLeft,
    y: el.offsetTop,
    width: el.offsetWidth,
    height: el.offsetHeight,
  };
}

const SLIDE_TRANSITION =
  'transform 300ms cubic-bezier(0.22, 1, 0.36, 1), width 300ms cubic-bezier(0.22, 1, 0.36, 1), height 300ms cubic-bezier(0.22, 1, 0.36, 1), opacity 160ms ease';

interface UseSlidingIndicatorOptions {
  containerRef: React.RefObject<HTMLElement | null>;
  activeSelector: string;
  activeKey: string;
  layoutKey?: string;
}

export function useSlidingIndicator({
  containerRef,
  activeSelector,
  activeKey,
  layoutKey = '',
}: UseSlidingIndicatorOptions) {
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const lastBoxRef = useRef<IndicatorBox | null>(null);
  const prevLayoutKeyRef = useRef<string>(layoutKey);
  const activeAnimRef = useRef<Animation | null>(null);

  const applyInstant = (pill: HTMLSpanElement, box: IndicatorBox) => {
    activeAnimRef.current?.cancel();
    activeAnimRef.current = null;
    pill.style.transition = 'none';
    pill.style.transform = `translate3d(${box.x}px, ${box.y}px, 0)`;
    pill.style.width = `${box.width}px`;
    pill.style.height = `${box.height}px`;
    pill.style.opacity = '1';
    void pill.offsetWidth;
    pill.style.transition = SLIDE_TRANSITION;
    lastBoxRef.current = box;
  };

  useLayoutEffect(() => {
    const container = containerRef.current;
    const pill = indicatorRef.current;
    if (!container || !pill) return;

    const activeEl = container.querySelector<HTMLElement>(activeSelector);
    const nextBox = computeBox(activeEl);

    if (!nextBox) {
      activeAnimRef.current?.cancel();
      activeAnimRef.current = null;
      pill.style.opacity = '0';
      lastBoxRef.current = null;
      prevLayoutKeyRef.current = layoutKey;
      return;
    }

    const prevBox = lastBoxRef.current;
    const layoutChanged = prevLayoutKeyRef.current !== layoutKey;
    prevLayoutKeyRef.current = layoutKey;

    const moved =
      prevBox !== null &&
      (Math.abs(nextBox.x - prevBox.x) > 0.5 ||
        Math.abs(nextBox.y - prevBox.y) > 0.5 ||
        Math.abs(nextBox.width - prevBox.width) > 0.5 ||
        Math.abs(nextBox.height - prevBox.height) > 0.5);

    if (!prevBox || layoutChanged || !moved) {
      applyInstant(pill, nextBox);
      return;
    }

    let startBox = prevBox;
    if (activeAnimRef.current) {
      const pillRect = pill.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      if (pillRect.width > 0 && pillRect.height > 0) {
        startBox = {
          x: pillRect.left - containerRect.left + container.scrollLeft,
          y: pillRect.top - containerRect.top + container.scrollTop,
          width: pillRect.width,
          height: pillRect.height,
        };
      }
      activeAnimRef.current.cancel();
      activeAnimRef.current = null;
    }

    const dy = Math.abs(nextBox.y - startBox.y);

    if (typeof pill.animate === 'function') {
      pill.style.transition = 'opacity 160ms ease';
      pill.style.transform = `translate3d(${nextBox.x}px, ${nextBox.y}px, 0)`;
      pill.style.width = `${nextBox.width}px`;
      pill.style.height = `${nextBox.height}px`;
      pill.style.opacity = '1';

      const midX = startBox.x + (nextBox.x - startBox.x) * 0.55;
      const midY = startBox.y + (nextBox.y - startBox.y) * 0.55;
      const midWidth = startBox.width + (nextBox.width - startBox.width) * 0.55;
      const midHeight = startBox.height + (nextBox.height - startBox.height) * 0.55;

      const keyframes: Keyframe[] =
        dy > 18
          ? [
              {
                transform: `translate3d(${startBox.x}px, ${startBox.y}px, 0) scaleX(1) scaleY(1)`,
                width: `${startBox.width}px`,
                height: `${startBox.height}px`,
              },
              {
                offset: 0.42,
                transform: `translate3d(${midX}px, ${midY}px, 0) scaleX(0.985) scaleY(1.1)`,
                width: `${midWidth}px`,
                height: `${midHeight}px`,
              },
              {
                transform: `translate3d(${nextBox.x}px, ${nextBox.y}px, 0) scaleX(1) scaleY(1)`,
                width: `${nextBox.width}px`,
                height: `${nextBox.height}px`,
              },
            ]
          : [
              {
                transform: `translate3d(${startBox.x}px, ${startBox.y}px, 0)`,
                width: `${startBox.width}px`,
                height: `${startBox.height}px`,
              },
              {
                transform: `translate3d(${nextBox.x}px, ${nextBox.y}px, 0)`,
                width: `${nextBox.width}px`,
                height: `${nextBox.height}px`,
              },
            ];

      const duration = dy > 160 ? 360 : 300;
      const anim = pill.animate(keyframes, {
        duration,
        easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
      });
      activeAnimRef.current = anim;
      lastBoxRef.current = nextBox;
      anim.onfinish = () => {
        if (activeAnimRef.current === anim) {
          activeAnimRef.current = null;
        }
      };
    } else {
      pill.style.transition = SLIDE_TRANSITION;
      pill.style.transform = `translate3d(${nextBox.x}px, ${nextBox.y}px, 0)`;
      pill.style.width = `${nextBox.width}px`;
      pill.style.height = `${nextBox.height}px`;
      pill.style.opacity = '1';
      lastBoxRef.current = nextBox;
    }
  }, [containerRef, activeSelector, activeKey, layoutKey]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;

    let lastW = container.clientWidth;

    const ro = new ResizeObserver(() => {
      const nextW = container.clientWidth;
      if (Math.abs(nextW - lastW) < 1) return;
      lastW = nextW;

      if (activeAnimRef.current) return;
      const pill = indicatorRef.current;
      if (!pill) return;
      const activeEl = container.querySelector<HTMLElement>(activeSelector);
      const box = computeBox(activeEl);
      if (box) applyInstant(pill, box);
    });

    ro.observe(container);
    return () => ro.disconnect();
  }, [containerRef, activeSelector]);

  return indicatorRef;
}
