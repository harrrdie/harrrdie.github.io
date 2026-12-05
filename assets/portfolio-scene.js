(() => {
  const canvas = document.querySelector('#portfolio-scene');
  const stage = canvas.parentElement;
  const context = canvas.getContext('2d');
  if (!context) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const steps = 132;
  const sides = 16;
  const tau = Math.PI * 2;
  const rings = [];
  const centerline = (t) => {
    const radius = 1.42 + 0.53 * Math.cos(3 * t);
    return [radius * Math.cos(2 * t), radius * Math.sin(2 * t), 0.62 * Math.sin(3 * t)];
  };

  // Build a closed tube with a stable radial frame around the knot.
  for (let i = 0; i < steps; i++) {
    const t = i * tau / steps;
    const center = centerline(t);
    const next = centerline(t + 0.001);
    const tangent = next.map((value, axis) => value - center[axis]);
    const radial = [Math.cos(2 * t), Math.sin(2 * t), 0];
    const cross = [
      -tangent[2] * radial[1],
      tangent[2] * radial[0],
      tangent[0] * radial[1] - tangent[1] * radial[0],
    ];
    const length = Math.hypot(...cross);
    const binormal = cross.map((value) => value / length);
    const tube = 0.24 + 0.035 * Math.sin(3 * t + 0.7);
    rings.push(Array.from({ length: sides }, (_, j) => {
      const angle = j * tau / sides;
      const normal = radial.map((value, axis) =>
        value * Math.cos(angle) + binormal[axis] * Math.sin(angle));
      return { position: center.map((value, axis) => value + tube * normal[axis]), normal };
    }));
  }

  let pending = 0;
  let visible = true;
  const clamp = (value) => Math.min(1, Math.max(0, value));

  function render() {
    pending = 0;
    if (!visible) return;

    const { width, height, top } = stage.getBoundingClientRect();
    if (!width || !height) return;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);

    const progress = reducedMotion.matches ? 0.2 : clamp((innerHeight - top) / (innerHeight + height));
    const yaw = -0.5 + 2.15 * progress;
    const pitch = 0.26 + 0.63 * progress;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    const scale = Math.min(width * 0.19, height * 0.255) * (0.9 + 0.32 * progress);
    const rotate = ([x, y, z]) => {
      const depth = z * cy - x * sy;
      return [x * cy + z * sy, y * cp - depth * sp, y * sp + depth * cp];
    };
    const screen = rings.map((ring) => ring.map(({ position, normal }) => {
      const [x, y, z] = rotate(position);
      const zoom = 5.7 / (5.7 - z);
      return {
        x: width / 2 + x * scale * zoom,
        y: height / 2 + y * scale * zoom,
        z,
        normal: rotate(normal),
      };
    }));

    const faces = [];
    for (let i = 0; i < steps; i++) {
      const next = (i + 1) % steps;
      for (let j = 0; j < sides; j++) {
        const edge = (j + 1) % sides;
        const corners = [screen[i][j], screen[next][j], screen[next][edge], screen[i][edge]];
        const [nx, ny, nz] = corners[0].normal;
        const light = clamp(0.52 * -nx - 0.64 * ny + 0.48 * nz);
        const sheen = Math.pow(clamp(-0.2 * nx - 0.43 * ny + 0.86 * nz), 13);
        const band = (1 + Math.cos(i * tau / steps * 2 + 0.65)) / 2;
        const red = Math.round(25 + 106 * light + 55 * sheen + 34 * band);
        const green = Math.round(32 + 142 * light + 46 * sheen);
        const blue = Math.round(74 + 151 * light + 46 * sheen + 23 * band);
        faces.push({
          corners,
          depth: corners.reduce((sum, point) => sum + point.z, 0) / 4,
          color: 'rgb(' + red + ',' + green + ',' + blue + ')',
        });
      }
    }

    faces.sort((a, b) => a.depth - b.depth);
    context.lineWidth = 0.65;
    for (const { corners, color } of faces) {
      context.beginPath();
      context.moveTo(corners[0].x, corners[0].y);
      for (const point of corners.slice(1)) context.lineTo(point.x, point.y);
      context.closePath();
      context.fillStyle = color;
      context.strokeStyle = color;
      context.fill();
      context.stroke();
    }
  }

  function scheduleRender() {
    if (!pending && visible) pending = requestAnimationFrame(render);
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    scheduleRender();
  }).observe(stage);
  new ResizeObserver(scheduleRender).observe(stage);
  addEventListener('scroll', () => {
    if (!reducedMotion.matches) scheduleRender();
  }, { passive: true });
  reducedMotion.addEventListener('change', scheduleRender);
  scheduleRender();
})();
