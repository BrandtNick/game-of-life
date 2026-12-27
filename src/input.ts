/** Minimal raw-mode key reader. Emits normalized key names. */

export type Key =
  | { name: "space" } | { name: "n" } | { name: "c" } | { name: "r" }
  | { name: "g" } | { name: "p" } | { name: "b" } | { name: "q" }
  | { name: "up" } | { name: "down" } | { name: "left" } | { name: "right" }
  | { name: "enter" } | { name: "unknown" };

/** Sequences that map to a named key (arrows, Ctrl-C, single letters). */
const KEY_BY_SEQ: Record<string, Key> = {
  " ": { name: "space" },
  "\r": { name: "enter" },
  "\n": { name: "enter" },
  "\x03": { name: "q" }, // Ctrl-C
  "\x1b[A": { name: "up" },
  "\x1b[B": { name: "down" },
  "\x1b[C": { name: "right" },
  "\x1b[D": { name: "left" },
  // Application cursor-keys mode (some terminals send \x1bO instead of \x1b[).
  "\x1bOA": { name: "up" },
  "\x1bOB": { name: "down" },
  "\x1bOC": { name: "right" },
  "\x1bOD": { name: "left" },
  n: { name: "n" },
  c: { name: "c" },
  r: { name: "r" },
  g: { name: "g" },
  p: { name: "p" },
  b: { name: "b" },
  q: { name: "q" },
};

const parse = (seq: string): Key =>
  KEY_BY_SEQ[seq] ?? KEY_BY_SEQ[seq.toLowerCase()] ?? { name: "unknown" };

/** Length of the escape sequence starting at the head of the buffer. */
const seqLength = (buf: string): number =>
  buf.startsWith("\x1b[") || buf.startsWith("\x1bO") ? 3 : 1;

export const startInput = (onKey: (k: Key) => void): (() => void) => {
  process.stdin.setRawMode(true);
  process.stdin.resume();
  let buf = "";
  const onData = (chunk: Buffer): void => {
    buf += chunk.toString("utf8");
    while (buf.length > 0) {
      const seq = buf.slice(0, seqLength(buf));
      buf = buf.slice(seq.length);
      onKey(parse(seq));
    }
  };
  process.stdin.on("data", onData);
  return () => {
    process.stdin.off("data", onData);
    process.stdin.setRawMode(false);
    process.stdin.pause();
  };
};