type NodePrefix = "ix" | "cut" | "zone" | "fx" | "spawn" | "j" | "pick";

export type SpecialNodeName =
  | { prefix: NodePrefix; id: string }
  | { prefix: "col"; id: "box" | "circle" };

export function parseNodeName(name: string): SpecialNodeName | null {
  const base = name.replace(/_?\d{3}$/, "");
  const separator = base.indexOf("_");
  if (separator === -1) return null;

  const prefix = base.slice(0, separator);
  const id = base.slice(separator + 1);
  if (!/^[a-z0-9]+(?:_[a-z0-9]+)*$/.test(id)) return null;

  switch (prefix) {
    case "col":
      return id === "box" || id === "circle" ? { prefix, id } : null;
    case "ix":
    case "cut":
    case "zone":
    case "fx":
    case "spawn":
    case "j":
    case "pick":
      return { prefix, id };
    default:
      return null;
  }
}
