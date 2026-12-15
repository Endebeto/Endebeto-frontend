import { useEffect, useState } from "react";

/**
 * U-M4: preview URLs for picked files. Each URL is created once per file
 * (not on every render) and revoked when the file goes away or the
 * component unmounts, so previews don't flicker and memory doesn't grow.
 * Creating the URLs inside the effect keeps this correct under StrictMode's
 * mount → unmount → mount cycle.
 */
export function useObjectUrls(files: ReadonlyArray<File>): string[] {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const next = files.map((f) => URL.createObjectURL(f));
    setUrls(next);
    return () => next.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);
  // Until the effect runs for a new list, don't hand out URLs for the old one.
  return urls.length === files.length ? urls : [];
}

/** Single-file form of {@link useObjectUrls}. */
export function useObjectUrl(file: File | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return file ? url : null;
}
