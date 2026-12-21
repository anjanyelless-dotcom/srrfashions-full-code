import { useEffect, useRef } from "react";

export function useReveal() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            entry.target.classList.add("revealed");
            observer.unobserve(entry.target);
          }
      },
      { rootMargin: "0px 0px 35px" },
    );
    document.querySelectorAll(".arrive").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
}

export function useCarousel(move) {
  const origin = useRef(null);
  return {
    onKeyDown(e) {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        move(e.key === "ArrowLeft" ? -1 : 1);
      }
    },
    onTouchStart(e) {
      origin.current = e.touches.length === 1 ? e.touches[0] : null;
    },
    onTouchCancel() {
      origin.current = null;
    },
    onTouchEnd(e) {
      if (!origin.current) return;
      const dx = e.changedTouches[0].clientX - origin.current.clientX,
        dy = e.changedTouches[0].clientY - origin.current.clientY;
      origin.current = null;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.35)
        move(dx < 0 ? 1 : -1);
    },
  };
}

export function pointerPosition(e) {
  if (
    e.pointerType !== "mouse" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return null;
  const rect = e.currentTarget.getBoundingClientRect();
  return [
    (e.clientX - rect.left) / rect.width,
    (e.clientY - rect.top) / rect.height,
  ];
}
