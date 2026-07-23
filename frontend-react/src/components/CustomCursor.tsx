import { useCursor } from "../hooks/useCursor";

export default function CustomCursor() {
  const { dotRef, ringRef } = useCursor();
  return (
    <>
      <div id="c-dot" ref={dotRef} />
      <div id="c-ring" ref={ringRef} />
    </>
  );
}
