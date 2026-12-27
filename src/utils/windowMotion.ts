function findWindow(id: string) {
  return Array.from(document.querySelectorAll<HTMLElement>("[data-window-id]"))
    .find((element) => element.dataset.windowId === id);
}

function motionAllowed() {
  return typeof document !== "undefined" && !document.documentElement.classList.contains("reduce-motion") &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches && typeof Element.prototype.animate === "function";
}

function snapshotWindow(id: string) {
  if (!motionAllowed()) return null;
  const element = findWindow(id);
  if (!element) return null;
  const rect = element.getBoundingClientRect();
  const clone = element.cloneNode(true) as HTMLElement;
  clone.removeAttribute("data-window-id");
  clone.setAttribute("aria-hidden", "true");
  clone.inert = true;
  Object.assign(clone.style, {
    position: "fixed", left: rect.left + "px", top: rect.top + "px",
    width: rect.width + "px", height: rect.height + "px",
    margin: "0", transform: "none", translate: "none", scale: "none",
    animation: "none", transition: "none", pointerEvents: "none", zIndex: "9999",
    transformOrigin: "center center",
  });
  document.body.appendChild(clone);
  return { clone, rect };
}

export function animateWindowExit(id: string, minimize: boolean) {
  const snapshot = snapshotWindow(id);
  if (!snapshot) return;
  const { clone, rect } = snapshot;
  const dockItem = Array.from(document.querySelectorAll<HTMLElement>("[data-dock-item-id]"))
    .find((element) => element.dataset.dockItemId === id);
  const target = dockItem?.getBoundingClientRect();
  const dx = (target ? target.left + target.width / 2 : window.innerWidth / 2) - (rect.left + rect.width / 2);
  const dy = (target ? target.top + target.height / 2 : window.innerHeight - 30) - (rect.top + rect.height / 2);
  const animation = clone.animate(minimize
    ? [{ transform: "none", opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) scale(.08)`, opacity: .35 }]
    : [{ transform: "none", opacity: 1 }, { transform: "scale(.94)", opacity: 0 }],
  { duration: minimize ? 320 : 170, easing: "cubic-bezier(.4, 0, .2, 1)", fill: "forwards" });
  animation.finished.catch(() => {}).finally(() => clone.remove());
}

export function animateWindowResize(id: string) {
  const snapshot = snapshotWindow(id);
  if (!snapshot) return;
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const next = findWindow(id)?.getBoundingClientRect();
    if (!next) { snapshot.clone.remove(); return; }
    const { clone, rect } = snapshot;
    const dx = next.left + next.width / 2 - rect.left - rect.width / 2;
    const dy = next.top + next.height / 2 - rect.top - rect.height / 2;
    const animation = clone.animate([
      { transform: "none", opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) scale(${next.width / rect.width}, ${next.height / rect.height})`, opacity: 0 },
    ], { duration: 240, easing: "cubic-bezier(.2, .8, .2, 1)" });
    animation.finished.catch(() => {}).finally(() => clone.remove());
  }));
}
