// The pixels of a canvas after its last drawImage: opaque over the part of that
// picture that has anything on it (`filled`: its left, top, right and bottom, as
// shares of the picture), or over all of it when the picture does not say.
function readBack(calls, width, height) {
  const data = new Uint8ClampedArray(width * height * 4);
  const picture = calls.findLast(({ name }) => name === 'drawImage')?.args[0];
  if (!picture) return data;
  const [left, top, right, bottom] = picture.filled ?? [0, 0, 1, 1];
  for (let y = Math.round(top * height); y < Math.round(bottom * height); y += 1) {
    data.fill(255, (y * width + Math.round(left * width)) * 4, (y * width + Math.round(right * width)) * 4);
  }
  return data;
}

/**
 * A canvas context that records what the renderer asks of it, so a test can
 * assert on draw order and transforms without a real canvas. It keeps its
 * transform as a canvas does, starting at `scale` (the device pixel ratio):
 * translate, rotate, scale, transform and setTransform change it, save and
 * restore keep it, and getTransform reads it. Each call it records carries,
 * as `at`, the transform it was made under. Its pixels read back as the picture
 * drawn on it last (see readBack()).
 */
export function recordingContext({ scale = 1 } = {}) {
  const calls = [];
  const gradient = { addColorStop: (...args) => calls.push({ name: 'addColorStop', args }) };
  let matrix = [scale, 0, 0, scale, 0, 0];
  const current = () => {
    const [a, b, c, d, e, f] = matrix;
    return { a, b, c, d, e, f };
  };
  const saved = [];
  const times = ([a, b, c, d, e, f], [g, h, i, j, k, l]) => [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f];
  const TRANSFORMS = {
    save: () => saved.push(matrix),
    restore: () => {
      if (saved.length) matrix = saved.pop();
    },
    translate: (x, y) => (matrix = times(matrix, [1, 0, 0, 1, x, y])),
    scale: (x, y) => (matrix = times(matrix, [x, 0, 0, y, 0, 0])),
    rotate: (angle) => (matrix = times(matrix, [Math.cos(angle), Math.sin(angle), -Math.sin(angle), Math.cos(angle), 0, 0])),
    transform: (...m) => (matrix = times(matrix, m)),
    setTransform: (...m) => (matrix = typeof m[0] === 'object' ? [m[0].a, m[0].b, m[0].c, m[0].d, m[0].e, m[0].f] : m),
    resetTransform: () => (matrix = [1, 0, 0, 1, 0, 0]),
  };
  const ctx = new Proxy(
    {},
    {
      get(_target, name) {
        if (name === 'createLinearGradient' || name === 'createRadialGradient' || name === 'createConicGradient') {
          return (...args) => {
            calls.push({ name, args });
            return gradient;
          };
        }
        if (name === 'getTransform') return current;
        if (name === 'getImageData') return (_x, _y, width, height) => ({ width, height, data: readBack(calls, width, height) });
        if (name === 'measureText') return () => ({ width: 0 });
        if (name === 'canvas') return null;
        return (...args) => {
          calls.push({ name, args, at: current() });
          TRANSFORMS[name]?.(...args);
        };
      },
      set(_target, name, value) {
        calls.push({ name: `set:${String(name)}`, args: [value] });
        return true;
      },
    },
  );
  return { ctx, calls };
}
