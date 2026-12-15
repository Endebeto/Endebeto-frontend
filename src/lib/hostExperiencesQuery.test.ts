import { beforeEach, describe, expect, it, vi } from "vitest";

const { getMyExperiences } = vi.hoisted(() => ({ getMyExperiences: vi.fn() }));
vi.mock("@/services/experiences.service", () => ({
  experiencesService: { getMyExperiences },
}));

import { fetchAllMyExperiences, MY_EXPERIENCES_PAGE_SIZE } from "./hostExperiencesQuery";

const page = (from: number, count: number, total: number) => ({
  data: {
    status: "success",
    results: count,
    total,
    data: Array.from({ length: count }, (_, i) => ({ _id: `e${from + i}`, title: `T${from + i}` })),
  },
});

describe("fetchAllMyExperiences (U-M9)", () => {
  beforeEach(() => getMyExperiences.mockReset());

  it("pages through until every listing is loaded", async () => {
    getMyExperiences
      .mockResolvedValueOnce(page(0, 100, 230))
      .mockResolvedValueOnce(page(100, 100, 230))
      .mockResolvedValueOnce(page(200, 30, 230));
    const all = await fetchAllMyExperiences();
    expect(all).toHaveLength(230);
    expect(getMyExperiences).toHaveBeenCalledTimes(3);
    expect(getMyExperiences).toHaveBeenNthCalledWith(1, { page: 1, limit: MY_EXPERIENCES_PAGE_SIZE });
    expect(getMyExperiences).toHaveBeenNthCalledWith(3, { page: 3, limit: MY_EXPERIENCES_PAGE_SIZE });
  });

  it("stops after one call for small hosts", async () => {
    getMyExperiences.mockResolvedValueOnce(page(0, 3, 3));
    expect(await fetchAllMyExperiences()).toHaveLength(3);
    expect(getMyExperiences).toHaveBeenCalledTimes(1);
  });

  it("stops at exactly a full last page when the total says so", async () => {
    getMyExperiences.mockResolvedValueOnce(page(0, 100, 100));
    expect(await fetchAllMyExperiences()).toHaveLength(100);
    expect(getMyExperiences).toHaveBeenCalledTimes(1);
  });
});
