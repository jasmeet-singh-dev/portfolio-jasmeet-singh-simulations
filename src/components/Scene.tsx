"use client";

import { Canvas, type CanvasProps } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";

function webglWorks() {
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return gl !== null;
}

/** three.js canvas that stops while it is off screen, and says so when the browser has no WebGL. */
export default function Scene({ label, children, ...props }: CanvasProps & { label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [supported] = useState(webglWorks);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => setVisible(entries[entries.length - 1].isIntersecting));
    observer.observe(box.current!);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={box} className="h-full" role={supported ? "img" : undefined} aria-label={supported ? label : undefined}>
      {supported ? (
        <Canvas dpr={[1, 2]} {...props} frameloop={visible ? "always" : "never"}>{children}</Canvas>
      ) : (
        <p className="grid h-full place-items-center p-6 text-center text-sm text-muted">
          The 3D view needs WebGL 2, which is switched off or missing in this browser.
        </p>
      )}
    </div>
  );
}
