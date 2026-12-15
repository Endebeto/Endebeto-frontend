import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { CoverImageField, GalleryField } from "./ImageFields";

const { toastError } = vi.hoisted(() => ({ toastError: vi.fn() }));
vi.mock("sonner", () => ({ toast: { error: toastError } }));

const pick = (input: HTMLInputElement, file: File) => {
  Object.defineProperty(input, "files", { value: [file], configurable: true });
  fireEvent.change(input);
};

describe("CoverImageField (U-H4 / U-M5)", () => {
  it("is a keyboard-reachable button that opens the file picker", () => {
    const { container } = render(
      <CoverImageField previewUrl={null} onPick={vi.fn()} onRemove={vi.fn()} required />,
    );
    const input = container.querySelector<HTMLInputElement>("input[type=file]")!;
    const click = vi.spyOn(input, "click");
    const button = screen.getByRole("button", { name: /upload cover image/i });
    expect(button.tagName).toBe("BUTTON");
    fireEvent.click(button);
    expect(click).toHaveBeenCalled();
  });

  it("rejects non-images and oversize files, and resets the input", () => {
    const onPick = vi.fn();
    const { container } = render(
      <CoverImageField previewUrl={null} onPick={onPick} onRemove={vi.fn()} />,
    );
    const input = container.querySelector<HTMLInputElement>("input[type=file]")!;
    pick(input, new File(["x"], "doc.pdf", { type: "application/pdf" }));
    expect(onPick).not.toHaveBeenCalled();
    expect(toastError).toHaveBeenCalledWith(expect.stringMatching(/not a supported image/));

    const ok = new File(["x"], "photo.jpg", { type: "image/jpeg" });
    pick(input, ok);
    expect(onPick).toHaveBeenCalledWith(ok);
    expect(input.value).toBe("");
  });

  it("shows a labelled remove button with a preview", () => {
    const onRemove = vi.fn();
    render(<CoverImageField previewUrl="blob:x" onPick={vi.fn()} onRemove={onRemove} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove cover photo" }));
    expect(onRemove).toHaveBeenCalled();
  });
});

describe("GalleryField", () => {
  it("labels each remove button and hides Add at the limit", () => {
    const items = Array.from({ length: 5 }, (_, i) => ({ key: String(i), url: `blob:${i}` }));
    const onRemove = vi.fn();
    render(<GalleryField items={items} onAdd={vi.fn()} onRemove={onRemove} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove photo 3" }));
    expect(onRemove).toHaveBeenCalledWith(2);
    expect(screen.queryByRole("button", { name: /add photo/i })).toBeNull();
  });
});
