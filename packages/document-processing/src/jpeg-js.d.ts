declare module "jpeg-js" {
  export interface RawImageData {
    data: Uint8Array;
    width: number;
    height: number;
  }

  export function decode(
    bytes: Uint8Array,
    options?: { useTArray?: boolean; formatAsRGBA?: boolean },
  ): RawImageData;

  export function encode(image: RawImageData, quality?: number): { data: Buffer };

  const jpeg: { decode: typeof decode; encode: typeof encode };
  export default jpeg;
}
