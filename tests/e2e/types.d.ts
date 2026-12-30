declare module "pngjs" {
  export interface PngImage {
    width: number;
    height: number;
    data: Buffer;
  }
  export const PNG: {
    sync: {
      read(buffer: Buffer): PngImage;
      write(png: PngImage): Buffer;
    };
  };
}
