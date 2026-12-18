import { describe, expect, it, vi, afterEach } from "vitest";
vi.mock("server-only", () => ({}));
import { findChampionPhoto } from "./photos";

const page = (index: number, title: string, license: string, width = 2000, height = 1300) => ({
  index, title: `File:${title}`,
  imageinfo: [{ url: `https://upload.wikimedia.org/x/${index}.jpg`, thumburl: `https://upload.wikimedia.org/x/1800px-${index}.jpg`, mime: "image/jpeg", width, height,
    descriptionurl: `https://commons.wikimedia.org/wiki/File:${index}`, extmetadata: { LicenseShortName: { value: license }, Artist: { value: "<a>Jean Photo</a>" } } }],
});
afterEach(() => vi.unstubAllGlobals());

describe("findChampionPhoto", () => {
  it("garde la première photo libre, en paysage, du bon club et de la bonne année", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ query: { pages: {
      a: page(1, "Liverpool FC 2025 trophy parade.jpg", "All rights reserved"),       // licence non libre
      b: page(2, "Arsenal 2025 Premier League trophy.jpg", "CC BY-SA 4.0"),           // autre club
      c: page(3, "Liverpool FC 2025 Premier League trophy.jpg", "CC BY-SA 4.0", 900, 1400), // portrait
      d: page(4, "Liverpool FC celebrate 2025 Premier League title.jpg", "CC BY-SA 4.0"),
    } } }))));
    const p = await findChampionPhoto("Liverpool FC", 2025, "PL");
    expect(p?.url).toContain("1800px-4");
    expect(p?.author).toBe("Jean Photo");
    expect(p?.license).toBe("CC BY-SA 4.0");
  });
  it("renvoie null plutôt qu'une photo douteuse", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ query: { pages: { a: page(1, "Stadium 2025.jpg", "CC BY 4.0") } } }))));
    expect(await findChampionPhoto("Liverpool FC", 2025, "PL")).toBeNull();
  });
});
