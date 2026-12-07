import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { PropertyType } from "@gltf-transform/core";
import { EXTMeshoptCompression } from "@gltf-transform/extensions";
import { dedup, quantize, reorder, weld } from "@gltf-transform/functions";
import { MeshoptEncoder } from "meshoptimizer";
import { readAtlasCells, toGltf } from "../art/lib/mw/document";
import { gltfIo } from "../art/lib/mw/gltfIo";
import { manifest } from "../art/models/manifest";
import type { ModelNode, Params } from "../art/lib/mw";
import { parseGlb } from "../src/world/assets/glb";
import { validateGlb } from "./validateGlb";

const generated = new URL("../public/assets/gen/", import.meta.url);

async function main(args: string[]) {
  if (args.length !== 1) throw new Error("Usage: npm run assets -- <name>|--all");
  const [name] = args;
  const entries = name === "--all" ? manifest : manifest.filter((entry) => entry.name === name);
  if (!entries.length) throw new Error(`Unknown model "${name}". Available: ${manifest.map((entry) => entry.name).join(", ")}`);

  const atlas = readAtlasCells(JSON.parse(await readFile(new URL("atlas.json", generated), "utf8")));
  const models = new URL("models/", generated);
  await mkdir(models, { recursive: true });

  const io = (await gltfIo()).registerDependencies({ "meshopt.encoder": MeshoptEncoder });
  await MeshoptEncoder.ready;
  for (const entry of entries) {
    try {
      const url = new URL(`../art/models/${entry.module}.ts`, import.meta.url);
      const generator: { build: (params: Params) => ModelNode | Promise<ModelNode> } = await import(url.href);
      const doc = toGltf(await generator.build(entry.params), atlas);
      validateGlb(doc, atlas, entry.category);

      // Atlas UVs are raw coordinates and depend on exact cell IDs and repeat distances.
      await doc.transform(
        dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.MESH, PropertyType.MATERIAL], keepUniqueNames: true }),
        weld(),
        quantize({ pattern: /^(POSITION|NORMAL)$/, quantizePosition: 16 }),
        reorder({ encoder: MeshoptEncoder, target: "size" }),
      );
      doc.createExtension(EXTMeshoptCompression).setRequired(true)
        .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });

      const binary = await io.writeBinary(doc);
      const { triangles } = validateGlb(await io.readBinary(binary), atlas, entry.category);
      // The world reads models with its own small GLB reader (D71); fail here, not in the browser.
      await parseGlb(binary.slice().buffer);
      const file = new URL(`${entry.name}.glb`, models);
      const temporary = new URL(`.${entry.name}-${process.pid}.tmp`, models);
      try {
        await writeFile(temporary, binary);
        await rename(temporary, file);
      } finally {
        await rm(temporary, { force: true });
      }
      console.log(`Generated ${fileURLToPath(file)} (${triangles} triangles, ${binary.byteLength} bytes)`);
    } catch (error) {
      throw new Error(`${entry.name}: ${error instanceof Error ? error.message : String(error)}`, { cause: error });
    }
  }
}

main(process.argv.slice(2)).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
