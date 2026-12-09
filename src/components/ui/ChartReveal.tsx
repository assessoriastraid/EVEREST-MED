import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";

/** Starts a chart when it approaches the viewport, so charts below the fold animate on arrival. */
export function ChartReveal({ className, children, mountOnEnter = true }: {
  className?: string;
  children: (animate: boolean) => ReactNode;
  mountOnEnter?: boolean;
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
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { rootMargin: "100px 0px", threshold: 0.01 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [reducedMotion]);

  return <div ref={ref} className={className} data-chart-visible={visible} data-chart-motion={reducedMotion ? "off" : "on"}>
    {(visible || !mountOnEnter) && children(visible && !reducedMotion)}
  </div>;
}
