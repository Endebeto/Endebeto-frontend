import { describe, it, expect, vi, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, useSearchParams } from "react-router-dom";
import { useDebouncedUrlSearch } from "./useDebouncedUrlSearch";

function setup(initialEntry = "/admin/users", onChange = vi.fn()) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <MemoryRouter initialEntries={[initialEntry]}>{children}</MemoryRouter>
  );
  const hook = renderHook(
    () => {
      const search = useDebouncedUrlSearch({ delay: 300, onChange });
      const [params, setParams] = useSearchParams();
      return { ...search, params, setParams };
    },
    { wrapper },
  );
  return { ...hook, onChange };
}

describe("useDebouncedUrlSearch (U-M1)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("keeps spaces while typing and applies the trimmed value after the debounce", () => {
    vi.useFakeTimers();
    const { result, onChange } = setup();

    act(() => result.current.setSearchInput("Abebe "));
    expect(result.current.search).toBe("");

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(result.current.search).toBe("Abebe");
    expect(result.current.params.get("search")).toBe("Abebe");
    // The URL write must not rewrite what the admin is typing.
    expect(result.current.searchInput).toBe("Abebe ");
    expect(onChange).toHaveBeenCalledTimes(1);

    act(() => result.current.setSearchInput("Abebe Kebede"));
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(result.current.searchInput).toBe("Abebe Kebede");
    expect(result.current.search).toBe("Abebe Kebede");
  });

  it("sends one update per pause, not per keystroke", () => {
    vi.useFakeTimers();
    const { result, onChange } = setup();
    for (const v of ["a", "ab", "abe", "abeb", "abebe"]) {
      act(() => result.current.setSearchInput(v));
      act(() => {
        vi.advanceTimersByTime(100);
      });
    }
    expect(onChange).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(result.current.search).toBe("abebe");
  });

  it("reads the initial value from ?search= or ?q= and follows outside URL changes", () => {
    const { result } = setup("/admin/users?q=Lalibela");
    expect(result.current.searchInput).toBe("Lalibela");
    expect(result.current.search).toBe("Lalibela");

    act(() => result.current.setParams({ search: "Gondar" }));
    expect(result.current.searchInput).toBe("Gondar");
    expect(result.current.search).toBe("Gondar");
  });

  it("applies immediately with searchNow", () => {
    const { result } = setup("/admin/users?search=old");
    act(() => result.current.searchNow(""));
    expect(result.current.search).toBe("");
    expect(result.current.params.get("search")).toBeNull();
  });
});
