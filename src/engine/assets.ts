import { getSampleCanvas } from "./samplePhotos";
import type { RenderAssets } from "./types";

export type LoadedImage = HTMLImageElement | HTMLCanvasElement;

/** In-memory asset table. Files never leave the browser. */
export class AssetStore implements RenderAssets {
  private images = new Map<string, LoadedImage>();
  private urls = new Map<string, string>();

  putImage(id: string, image: LoadedImage, objectUrl?: string): void {
    const prev = this.images.get(id);
    if (prev && prev !== image) this.revoke(id);
    this.images.set(id, image);
    if (objectUrl) this.urls.set(id, objectUrl);
  }

  private revoke(id: string): void {
    const url = this.urls.get(id);
    if (url) URL.revokeObjectURL(url);
    this.urls.delete(id);
  }

  remove(id: string): void {
    this.revoke(id);
    this.images.delete(id);
  }

  clear(): void {
    for (const id of Array.from(this.images.keys())) this.remove(id);
  }

  has(id: string): boolean {
    return this.images.has(id);
  }

  getImage(id: string | null | undefined): CanvasImageSource | null {
    if (!id) return null;
    if (id.startsWith("sample:")) {
      const n = Number(id.slice(7));
      return getSampleCanvas(Number.isFinite(n) ? n : 1);
    }
    return this.images.get(id) ?? null;
  }

  keys(): string[] {
    return Array.from(this.images.keys());
  }
}

export const assetStore = new AssetStore();

const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml", "image/avif"];

export async function loadImageFile(file: File, maxSide = 1600): Promise<{ image: LoadedImage; url: string }> {
  if (!IMAGE_TYPES.includes(file.type) && !/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(file.name)) {
    throw new Error(`Format gambar "${file.type || file.name}" tidak didukung. Gunakan PNG, JPG, WebP, GIF, atau SVG.`);
  }
  const url = URL.createObjectURL(file);
  const image = new Image();
  image.decoding = "async";
  image.src = url;
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error(`Gagal membaca gambar "${file.name}".`));
  });
  // Downscale huge uploads once so canvas draws stay fast.
  const max = Math.max(image.naturalWidth, image.naturalHeight);
  if (max > maxSide) {
    const scale = maxSide / max;
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(image.naturalWidth * scale));
    c.height = Math.max(1, Math.round(image.naturalHeight * scale));
    c.getContext("2d")?.drawImage(image, 0, 0, c.width, c.height);
    URL.revokeObjectURL(url);
    return { image: c, url: "" };
  }
  return { image, url };
}

let assetCounter = 0;
export function newAssetId(): string {
  assetCounter += 1;
  return `asset:${assetCounter}`;
}
