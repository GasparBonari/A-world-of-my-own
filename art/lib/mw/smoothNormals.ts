// Auto-smooth: each selected vertex averages the normals of coincident
// selected vertices within the crease angle. Opposing faces (thin palm
// fronds) stay flat because they fall outside the angle.
function dot(normals: Float32Array, a: number, b: number) {
  return normals[a * 3] * normals[b * 3] + normals[a * 3 + 1] * normals[b * 3 + 1] + normals[a * 3 + 2] * normals[b * 3 + 2];
}

export function smoothNormals(
  positions: ArrayLike<number>,
  normals: { [index: number]: number; readonly length: number },
  include: (vertex: number) => boolean,
  creaseDegrees = 80,
) {
  const minimumDot = Math.cos(creaseDegrees * Math.PI / 180);
  const groups = new Map<string, number[]>();
  const count = positions.length / 3;
  for (let vertex = 0; vertex < count; vertex++) {
    if (!include(vertex)) continue;
    const key = [0, 1, 2].map((axis) => Math.round(positions[vertex * 3 + axis] * 1000)).join(",");
    const group = groups.get(key);
    if (group) group.push(vertex);
    else groups.set(key, [vertex]);
  }

  const source = Float32Array.from({ length: normals.length }, (_, index) => normals[index]);
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    for (const vertex of group) {
      let x = 0;
      let y = 0;
      let z = 0;
      const planes: number[] = [];
      for (const other of group) {
        if (dot(source, vertex, other) < minimumDot) continue;
        // Count each face plane once: a quad's two triangles shouldn't weigh double.
        if (planes.some((plane) => dot(source, plane, other) > 0.9999)) continue;
        planes.push(other);
        x += source[other * 3];
        y += source[other * 3 + 1];
        z += source[other * 3 + 2];
      }
      const length = Math.hypot(x, y, z) || 1;
      normals[vertex * 3] = x / length;
      normals[vertex * 3 + 1] = y / length;
      normals[vertex * 3 + 2] = z / length;
    }
  }
}
