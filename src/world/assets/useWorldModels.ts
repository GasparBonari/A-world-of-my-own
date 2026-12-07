import { useLoader } from "@react-three/fiber";
import { GlbLoader } from "./glb";

export function useWorldModels(urls: string[]) {
  return useLoader(GlbLoader, urls);
}
