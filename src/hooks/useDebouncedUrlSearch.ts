import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

const readUrlSearch = (params: URLSearchParams) =>
  (params.get("search") || params.get("q") || "").trim();

/**
 * U-M1: admin list search kept in the `?search=` URL param.
 *
 * - `searchInput` is exactly what the admin typed. It is never trimmed or
 *   rewritten while they type, so "Abebe Kebede" keeps its space.
 * - `search` is the trimmed, debounced value to send to the API.
 * - URL changes made elsewhere (back/forward, a link with `?search=`) flow
 *   back into both; the hook's own URL writes do not.
 *
 * `onChange` runs whenever `search` changes (use it to reset paging).
 */
export function useDebouncedUrlSearch({
  delay = 300,
  onChange,
}: { delay?: number; onChange?: () => void } = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const urlSearch = readUrlSearch(searchParams);

  const [searchInput, setSearchInput] = useState(urlSearch);
  const [search, setSearch] = useState(urlSearch);

  const searchRef = useRef(search);
  const lastWrittenRef = useRef(urlSearch);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const commit = useCallback(
    (value: string) => {
      const trimmed = value.trim();
      if (trimmed === searchRef.current) return;
      searchRef.current = trimmed;
      setSearch(trimmed);
      onChangeRef.current?.();
      lastWrittenRef.current = trimmed;
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (trimmed) {
            next.set("search", trimmed);
          } else {
            next.delete("search");
          }
          next.delete("q");
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  // Debounce typing: one request after the admin pauses, not one per key.
  useEffect(() => {
    const timer = setTimeout(() => commit(searchInput), delay);
    return () => clearTimeout(timer);
  }, [searchInput, delay, commit]);

  // Follow URL changes this hook did not make.
  useEffect(() => {
    if (urlSearch === lastWrittenRef.current) return;
    lastWrittenRef.current = urlSearch;
    setSearchInput(urlSearch);
    if (urlSearch !== searchRef.current) {
      searchRef.current = urlSearch;
      setSearch(urlSearch);
      onChangeRef.current?.();
    }
  }, [urlSearch]);

  /** Apply now (Enter key, "Clear search"), skipping the debounce. */
  const searchNow = useCallback(
    (value: string) => {
      setSearchInput(value);
      commit(value);
    },
    [commit],
  );

  return { searchInput, setSearchInput, search, searchNow };
}
