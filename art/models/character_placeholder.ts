import { box, joint, merge, model } from "../lib/mw";

export function build() {
  const root = model("character_placeholder");
  const ground = joint(root, "root", { at: [0, 0, 0] });
  const hips = joint(ground, "hips", { at: [0, 0.59, 0] });
  box(hips, "waist", { at: [0, -0.09, 0], size: [0.47, 0.19, 0.31], color: "grass_1" });

  const spine = joint(hips, "spine", { at: [0, 0.06, 0] });
  const shirt = box(spine, "shirt", { at: [0, -0.04, 0], size: [0.56, 0.55, 0.36], color: "paper_3" });
  const pack = box(spine, "backpack", { at: [0, 0.03, -0.22], size: [0.43, 0.43, 0.22], color: "metal_0" });
  const straps = [-0.17, 0.17].map((x, index) => box(spine, `strap_${index}`, {
    at: [x, 0.13, 0.175], size: [0.08, 0.37, 0.055], color: "metal_1",
  }));
  merge(spine, "torso", [shirt, pack, ...straps]);

  const head = joint(spine, "head", { at: [0, 0.47, 0] });
  box(head, "face", { size: [0.52, 0.51, 0.46], color: "skin_3" });
  box(head, "hair_cap", { at: [0, 0.42, -0.025], size: [0.61, 0.23, 0.55], color: "hair_2" });
  box(head, "mullet", { at: [0, 0.07, -0.22], size: [0.55, 0.37, 0.18], color: "hair_1" });
  box(head, "fringe", { at: [-0.13, 0.34, 0.16], size: [0.29, 0.21, 0.22], color: "hair_2" });
  box(head, "tuft", { at: [0.12, 0.59, -0.065], size: [0.29, 0.10, 0.35], color: "hair_3" });
  for (const [index, x] of [-0.116, 0.116].entries()) {
    box(head, `eye_${index}`, { at: [x, 0.23, 0.229], size: [0.071, 0.085, 0.022], color: "outline_0" });
  }
  merge(head, "head", head.children);

  for (const [side, sign] of [["l", -1], ["r", 1]] as const) {
    const shoulder = joint(spine, `arm_upper_${side}`, { at: [sign * 0.31, 0.43, 0] });
    box(shoulder, `sleeve_${side}`, { at: [sign * 0.024, -0.22, 0], size: [0.20, 0.25, 0.25], color: "paper_2" });
    const elbow = joint(shoulder, `arm_lower_${side}`, { at: [sign * 0.065, -0.20, 0] });
    box(elbow, `forearm_${side}`, { at: [0, -0.17, 0.015], size: [0.15, 0.19, 0.17], color: "skin_2" });
    const wrist = joint(elbow, `hand_${side}`, { at: [sign * 0.02, -0.15, 0.02] });
    box(wrist, `hand_${side}`, { at: [0, -0.11, 0.02], size: [0.16, 0.14, 0.17], color: "skin_3" });

    const thigh = joint(hips, `leg_upper_${side}`, { at: [sign * 0.133, -0.045, 0] });
    box(thigh, `shorts_${side}`, { at: [0, -0.23, 0], size: [0.24, 0.24, 0.3], color: "grass_1" });
    const shin = joint(thigh, `leg_lower_${side}`, { at: [0, -0.22, 0] });
    box(shin, `shin_${side}`, { at: [0, -0.17, 0], size: [0.16, 0.20, 0.18], color: "skin_2" });
    box(shin, `sock_${side}`, { at: [0, -0.23, 0], size: [0.18, 0.10, 0.19], color: "paper_3" });
    const foot = joint(shin, `foot_${side}`, { at: [0, -0.19, 0] });
    box(foot, `shoe_${side}`, { at: [0, -0.12, 0.05], size: [0.24, 0.14, 0.34], color: "metal_0" });
    box(foot, `sole_${side}`, { at: [0, -0.135, 0.058], size: [0.25, 0.05, 0.36], color: "paper_3" });
  }

  return root;
}
