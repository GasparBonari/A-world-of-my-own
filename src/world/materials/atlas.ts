import { useLoader } from "@react-three/fiber";
import { FileLoader, Loader, NearestFilter, SRGBColorSpace, TextureLoader, Vector2, type Texture } from "three";

type AtlasCell = readonly [column: number, row: number];

type AtlasIndex = {
  cellSize: number;
  atlasSize: number;
  cells: Readonly<Record<string, AtlasCell>>;
  emissiveRow: number;
  averages: Readonly<Record<string, readonly [number, number, number]>>;
};

export type Atlas = AtlasIndex & { texture: Texture };

class AtlasLoader extends Loader<Atlas> {
  override load(
    url: string,
    onLoad: (atlas: Atlas) => void,
    onProgress?: (event: ProgressEvent) => void,
    onError?: (error: unknown) => void,
  ) {
    void Promise.all([
      new FileLoader<string>(this.manager).loadAsync(`${url}.json`, onProgress),
      new TextureLoader(this.manager).loadAsync(`${url}.png`),
    ]).then(([index, texture]) => {
      texture.channel = 1;
      texture.colorSpace = SRGBColorSpace;
      texture.magFilter = NearestFilter;
      texture.minFilter = NearestFilter;
      texture.generateMipmaps = false;
      // Both UV sets use the PNG's top-left origin.
      texture.flipY = false;
      onLoad({ ...JSON.parse(index) as AtlasIndex, texture });
    }).catch(onError);
  }
}

export function atlasCell(atlas: Atlas, name: string): AtlasCell {
  if (!Object.hasOwn(atlas.cells, name)) throw new Error(`Unknown atlas cell "${name}"`);
  return atlas.cells[name];
}

export function atlasSampleUv(atlas: Atlas, name: string) {
  const [column, row] = atlasCell(atlas, name);
  const scale = atlas.cellSize / atlas.atlasSize;
  return new Vector2((column + 0.5) * scale, (row + 0.5) * scale);
}

export function useAtlas(): Atlas {
  return useLoader(AtlasLoader, "/assets/gen/atlas");
}
