import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";

/** Starts a chart when it approaches the viewport, so charts below the fold animate on arrival. */
export function ChartReveal({ className, children, mountOnEnter = true, revealDelay = 220 }: {
  className?: string;
  children: (animate: boolean) => ReactNode;
  mountOnEnter?: boolean;
  revealDelay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const node = ref.current;
    if (!node) return;
    let timer: number | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        observer.disconnect();
        timer = window.setTimeout(() => setVisible(true), revealDelay);
      }
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.01 });
    observer.observe(node);
    return () => { observer.disconnect(); window.clearTimeout(timer); };
  }, [reducedMotion, revealDelay]);

  return <div ref={ref} className={className} data-chart-visible={visible} data-chart-motion={reducedMotion ? "off" : "on"}>
    {(visible || !mountOnEnter) && children(visible && !reducedMotion)}
  </div>;
}
