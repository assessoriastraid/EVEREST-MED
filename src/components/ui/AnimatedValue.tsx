import { useEffect, useRef, useState } from "react";

const numberPattern = /\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g;
const parseNumber = (text: string) => Number(text.replaceAll(".", "").replace(",", "."));

function atProgress(text: string, previous: string, progress: number) {
  const slash = text.indexOf("/");
  const changing = slash < 0 ? text : text.slice(0, slash);
  const fixed = slash < 0 ? "" : text.slice(slash);
  const oldNumbers = [...(slash < 0 ? previous : previous.split("/")[0]).matchAll(numberPattern)].map((match) => parseNumber(match[0]));
  let index = 0;
  return changing.replace(numberPattern, (part) => {
    const target = parseNumber(part);
    const start = oldNumbers[index++] ?? 0;
    const decimals = part.split(",")[1]?.length ?? 0;
    return (start + (target - start) * progress).toLocaleString("pt-BR", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }) + fixed;
}

/** Animates display values only. Labels, dates, inputs and timers should remain stable. */
export function AnimatedValue({ value }: { value: string | number }) {
  const text = String(value);
  const element = useRef<HTMLSpanElement>(null);
  const [frame, setFrame] = useState({ text, from: "", progress: 1 });
  const progress = frame.text === text ? frame.progress : 1;
  const previous = frame.text === text ? frame.from : frame.text;

  useEffect(() => {
    const node = element.current;
    if (!node || !/\d/.test(text)) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setFrame({ text, from: text, progress: 1 });
      return;
    }
    let animation = 0;
    let inView = false;
    const animate = () => {
      cancelAnimationFrame(animation);
      setFrame({ text, from: "", progress: 0 });
      const start = performance.now();
      const tick = (now: number) => {
        const elapsed = Math.min(1, (now - start) / 850);
        setFrame((old) => ({ ...old, text, progress: 1 - (1 - elapsed) ** 3 }));
        if (elapsed < 1) animation = requestAnimationFrame(tick);
      };
      animation = requestAnimationFrame(tick);
    };
    if (!window.IntersectionObserver) animate();
    else {
      const observer = new IntersectionObserver((entries) => {
        const visible = !!entries[0]?.isIntersecting;
        if (visible && !inView) animate();
        if (!visible && inView) {
          cancelAnimationFrame(animation);
          setFrame({ text, from: text, progress: 1 });
        }
        inView = visible;
      }, { threshold: 0.1 });
      observer.observe(node);
      return () => { observer.disconnect(); cancelAnimationFrame(animation); };
    }
    return () => cancelAnimationFrame(animation);
  }, [text]);

  return <span ref={element} className={/\d/.test(text) ? "animated-value animated-value-number" : "animated-value"}>
    <span aria-hidden="true">{progress >= 1 ? text : atProgress(text, previous, progress)}</span>
    <span className="animated-value-label">{text}</span>
  </span>;
}
