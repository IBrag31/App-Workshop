import { useEffect } from "react";

export function viewport() {
  return document.getElementById("workspace")!;
}

// Safari can pan the visual viewport while the layout viewport keeps its height.
export function useKeyboardViewport() {
  useEffect(() => {
    const visual = window.visualViewport;
    if (!visual) return;
    const root = document.documentElement;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const field = document.activeElement;
        const typing = field?.matches("input,textarea,[contenteditable=true]");
        const keyboard =
          typing && visual.scale === 1 && innerHeight - visual.height > 100;
        root.classList.toggle("typing", !!keyboard);
        if (keyboard) {
          root.style.setProperty("--visible", visual.height + "px");
          root.style.setProperty("--pan", Math.max(0, visual.offsetTop) + "px");
          if (
            field &&
            viewport()?.contains(field) &&
            !field.closest("dialog")
          ) {
            const rect = field.getBoundingClientRect();
            if (
              rect.bottom > visual.height + visual.offsetTop ||
              rect.top < visual.offsetTop
            )
              field.scrollIntoView({ block: "center" });
          }
        }
      });
    };
    visual.addEventListener("resize", update);
    visual.addEventListener("scroll", update);
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", update);
    return () => {
      cancelAnimationFrame(frame);
      visual.removeEventListener("resize", update);
      visual.removeEventListener("scroll", update);
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", update);
    };
  }, []);
}
