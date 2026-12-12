/** Give the canvas one pixel per screen pixel. The layout size is used: a section that is still sliding in is scaled. */
export function fitCanvas(c: HTMLCanvasElement) {
  const w = Math.round(c.clientWidth * devicePixelRatio);
  const h = Math.round(c.clientHeight * devicePixelRatio);
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
}

/** Call draw every animation frame while the element is on screen; returns the function that stops it. */
export function whileVisible(element: Element, draw: (now: number) => void) {
  let id = 0;
  const loop = (now: number) => {
    draw(now);
    id = requestAnimationFrame(loop);
  };
  const observer = new IntersectionObserver((entries) => {
    cancelAnimationFrame(id);
    if (entries[entries.length - 1].isIntersecting) id = requestAnimationFrame(loop);
  });
  observer.observe(element);
  return () => {
    observer.disconnect();
    cancelAnimationFrame(id);
  };
}
