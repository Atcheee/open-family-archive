// While the map is on the screen no finger may move or stretch the page itself. In Safari on the iPhone the page slides under the finger, and the address bar folds, wherever nothing says otherwise.
// places.css says so with touch-action. This is the second lock, for what touch-action does not reach: the title and the tabs, a panel with nothing more to scroll, and Safari's own pinch.
// Something that can scroll in the direction of the finger is left alone.
const scrolls = (from, x, y) => {
  for (let e = from; e && e !== document.body; e = e.parentElement) {
    const s = getComputedStyle(e);
    if (Math.abs(y) >= Math.abs(x)) {
      if (/auto|scroll/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 1 && (y > 0 ? e.scrollTop > 0 : e.scrollTop + e.clientHeight < e.scrollHeight - 1)) return true;
    } else if (/auto|scroll/.test(s.overflowX) && e.scrollWidth > e.clientWidth + 1) return true;
  }
  return false;
};
export function guardTouches(root) {
  let target = null, from = null, free = false;
  const move = event => {
    if (!from) return;
    // Two fingers never scroll or stretch the page while they are on the map.
    if (event.touches.length > 1) {
      if (event.cancelable && (root.contains(event.target) || !event.target.isConnected)) event.preventDefault();
      return;
    }
    const { clientX, clientY } = event.touches[0];
    // The first movement decides; after that the browser scrolls by itself, or not at all.
    if (!free && scrolls(event.target, clientX - from[0], clientY - from[1])) free = true;
    if (!free && event.cancelable) event.preventDefault();
  };
  const release = () => {
    target?.removeEventListener('touchmove', move);
    target?.removeEventListener('touchend', end);
    target?.removeEventListener('touchcancel', end);
    target = null;
  };
  const end = event => { if (!event.touches.length) release(); };
  // The movements are listened to on the element under the finger itself: a marker may be redrawn, and be gone from the page, while the finger that began on it still moves.
  const start = event => {
    if (event.touches.length !== 1) return;
    release();
    target = event.target;
    free = false;
    from = [event.touches[0].clientX, event.touches[0].clientY];
    target.addEventListener('touchmove', move, { passive: false });
    target.addEventListener('touchend', end);
    target.addEventListener('touchcancel', end);
  };
  const gesture = event => event.preventDefault();
  // This one is always there, because a browser decides when the finger lands whether the page may stop it: a listener that comes later is not asked.
  document.addEventListener('touchmove', move, { capture: true, passive: false });
  document.addEventListener('touchstart', start, { capture: true, passive: true });
  root.addEventListener('gesturestart', gesture);
  return () => {
    document.removeEventListener('touchmove', move, { capture: true });
    document.removeEventListener('touchstart', start, { capture: true });
    root.removeEventListener('gesturestart', gesture);
    release();
  };
}
