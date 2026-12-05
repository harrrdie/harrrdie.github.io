(() => {
  const chapters = [...document.querySelectorAll('.portfolio-page section[id]:not(#contact)')];
  const accents = [
    [255, 215, 175],
    [176, 232, 255],
    [212, 218, 255],
    [255, 182, 149],
    [141, 229, 255],
  ];
  const heroPanels = document.querySelector(".hero-layout");
  const color = (rgb, alpha) => 'rgba(' + rgb.join(',') + ',' + alpha + ')';

  function stageFor(section, index) {
    if (!index) return section.querySelector('.journey-stop');
    const stage = document.createElement('div');
    stage.className = 'journey-stop';
    stage.setAttribute('aria-hidden', 'true');
    const container = section.querySelector('.sec');
    const description = container.querySelector(':scope > .ssub');
    if (description) description.after(stage);
    else container.prepend(stage);
    return stage;
  }

  function projection(ctx, size, yaw, elevation = .51) {
    // All parts share a camera and depth axis, including the translucent shell.
    const scale = size * .29;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    const rise = Math.sin(elevation), tilt = Math.cos(elevation);

    function point([x, y, z]) {
      const sideways = x * cos - z * sin;
      const forward = x * sin + z * cos;
      const depth = y * rise + forward * tilt;
      const projection = scale * 7 / (7 - depth);
      return { x: sideways * projection, y: (forward * rise - y * tilt) * projection, depth };
    }

    function polygon(points, closed = true) {
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
      if (closed) ctx.closePath();
    }

    function mark(vertices, stroke, weight) {
      polygon(vertices.map(point), false);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = weight;
      ctx.stroke();
    }

    function panel(points, from, to, edge) {
      const top = Math.min(...points.map(({ y }) => y));
      const bottom = Math.max(...points.map(({ y }) => y)) + .01;
      const shading = ctx.createLinearGradient(0, top, 0, bottom);
      shading.addColorStop(0, from);
      shading.addColorStop(1, to);
      polygon(points);
      ctx.fillStyle = shading;
      ctx.fill();
      if (edge) {
        ctx.lineWidth = Math.max(.45, size * .0024);
        ctx.strokeStyle = edge;
        ctx.stroke();
      }
    }

    function ring(radius, height, bevel = .23) {
      const cut = radius * bevel;
      return [
        [-radius + cut, height, -radius], [radius - cut, height, -radius],
        [radius, height, -radius + cut], [radius, height, radius - cut],
        [radius - cut, height, radius], [-radius + cut, height, radius],
        [-radius, height, radius - cut], [-radius, height, -radius + cut],
      ];
    }

    function walls(lower, upper) {
      return lower.map((start, index) => {
        const next = (index + 1) % lower.length;
        const points = [start, lower[next], upper[next], upper[index]].map(point);
        const [a, b, c] = points;
        const winding = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
        return { points, index, front: winding > 0, depth: points.reduce((sum, p) => sum + p.depth, 0) / 4 };
      }).sort((a, b) => a.depth - b.depth);
    }

    return { point, mark, panel, ring, walls };
  }

  function drawProcessor(ctx, size, yaw, accent) {
    const { point, mark, panel, ring, walls } = projection(ctx, size, yaw);
    const detail = size >= 95;

    function chassis(radius, y, thickness, top, side, edge) {
      const topRing = ring(radius * .96, y);
      const bevelRing = ring(radius, y - .045);
      const bottom = ring(radius * .985, y - thickness);
      for (const { points, front, index } of walls(bottom, bevelRing)) {
        if (front) panel(points, side[index % 2], '#121228', edge);
      }
      for (const { points, front } of walls(bevelRing, topRing)) {
        if (front) panel(points, edge, side[0], edge);
      }
      panel(topRing.map(point), top[0], top[1], edge);
    }

    const shadow = ctx.createRadialGradient(0, size * .34, 0, 0, size * .34, size * .42);
    shadow.addColorStop(0, '#0705119c');
    shadow.addColorStop(1, '#07051100');
    ctx.fillStyle = shadow;
    ctx.fillRect(-size * .5, 0, size, size);

    chassis(1.02, -.69, .18, ['#54446d', '#241d39'], ['#514b75', '#292744'], '#a795c3');
    chassis(.95, -.56, .09, ['#855065', '#2b2141'], ['#be846b', '#744b55'], '#d39b7a');
    chassis(.89, -.46, .10, ['#44385d', '#161630'], ['#564263', '#302b53'], '#ab80a4');

    if (detail) {
      for (let side = 0; side < 4; side++) {
        const angle = side * Math.PI / 2;
        const rotate = (x, z) => [x * Math.cos(angle) - z * Math.sin(angle), -.456,
          x * Math.sin(angle) + z * Math.cos(angle)];
        for (let i = -4; i <= 4; i++) {
          const start = i * .155;
          const inset = .61 + Math.abs(i) * .035;
          mark([rotate(start, .82), rotate(start, inset), rotate(start * .64, inset - .12),
            rotate(start * .64, .30)], i % 2 ? '#f0a97ca9' : '#f5ca9fdb', size * .0022);
          const pad = point(rotate(start, .818));
          ctx.fillStyle = i % 3 ? '#ffc493' : '#d8d1ff';
          ctx.fillRect(pad.x - size * .0032, pad.y - size * .0032, size * .0064, size * .0064);
        }
      }
    }
    chassis(.49, -.40, .061, ['#896788', '#322750'], ['#b688a6', '#533d67'], '#c297c1');

    const glassBase = ring(.61, -.25);
    const glassShoulder = ring(.68, .68);
    const glassTop = ring(.45, 1.05);
    const glassSides = [
      ...walls(glassBase, glassShoulder),
      ...walls(glassShoulder, glassTop),
    ].sort((a, b) => a.depth - b.depth);
    for (const { points, front } of glassSides) {
      if (!front) panel(points, '#7b68d63d', '#413f8c13', '#baaff53f');
    }

    const coreY = .27;
    const turn = yaw * -.39;
    const middle = Array.from({ length: 6 }, (_, index) => {
      const angle = index * Math.PI / 3 + turn;
      return [Math.cos(angle) * .32, coreY, Math.sin(angle) * .32];
    });
    const facets = ['#d3d9ff', '#695bce', '#9364ee', '#b69dff', '#e5cdff', '#b889f6'];
    const coreFaces = [];
    for (let i = 0; i < 6; i++) {
      const next = middle[(i + 1) % 6];
      for (const vertices of [
        [[0, .87, 0], middle[i], next],
        [middle[i], [0, -.18, 0], next],
      ]) {
        const points = vertices.map(point);
        coreFaces.push({ points, index: i, depth: points.reduce((sum, p) => sum + p.depth, 0) / 3 });
      }
    }
    const glowCenter = point([0, coreY, 0]);
    const coreGlow = ctx.createRadialGradient(glowCenter.x, glowCenter.y, 0, glowCenter.x, glowCenter.y, size * .32);
    coreGlow.addColorStop(0, '#b192ffaf');
    coreGlow.addColorStop(.38, '#8764f84d');
    coreGlow.addColorStop(1, '#8461dd00');
    ctx.fillStyle = coreGlow;
    ctx.fillRect(-size / 2, -size / 2, size, size);
    for (const { points, index } of coreFaces.sort((a, b) => a.depth - b.depth)) {
      panel(points, facets[index], '#513698', '#e1caffb4');
    }

    for (const { points, front, index } of glassSides) {
      if (!front) continue;
      panel(points, index % 2 ? '#bcb6ff49' : '#cbb2fb28', '#6245c233', '#e8d9ff88');
    }
    panel(glassTop.map(point), '#e4d8ff75', '#96a6f42b', '#f7e0f7a1');

    const refraction = point([0, coreY, .25]);
    const glint = ctx.createRadialGradient(refraction.x, refraction.y, 0, refraction.x, refraction.y, size * .135);
    glint.addColorStop(0, '#f3e7ffc7');
    glint.addColorStop(.24, '#c4bcff70');
    glint.addColorStop(1, '#a476ed00');
    ctx.fillStyle = glint;
    ctx.fillRect(refraction.x - size * .14, refraction.y - size * .14, size * .28, size * .28);

    if (detail) {
      const corners = glassShoulder.filter((_, i) => i % 2 === 0);
      corners.forEach((corner, i) => {
        const end = glassTop[i * 2];
        mark([corner, end], i % 2 ? color(accent, .62) : '#e5ddffc2', size * .003);
      });
    }
  }
  function drawKeyboard(ctx, size, yaw) {
    const { point, panel, ring, walls, mark } = projection(ctx, size, yaw, .62);
    const footprint = (width, depth, y, x = 0, z = 0) =>
      ring(1, y, .12).map(([a, b, c]) => [x + a * width, b, z + c * depth]);
    const drawBlock = (lower, upper, top, side, edge) => {
      for (const { points, front } of walls(lower, upper)) {
        if (front) panel(points, side, '#171d36', edge);
      }
      panel(upper.map(point), top[0], top[1], edge);
    };
    drawBlock(footprint(1.40, .78, -.33), footprint(1.34, .74, -.14),
      ['#b2c7dc', '#536c8e'], '#7f9abb', '#a8cee1');
    drawBlock(footprint(1.28, .67, -.14), footprint(1.25, .65, -.10),
      ['#547d98', '#25354f'], '#6983a9', '#77b3ce');

    const keys = [];
    for (let row = 0; row < 4; row++) {
      const z = (row - 1.5) * .28;
      for (let column = 0; column < 8; column++) {
        if (row === 3 && column > 2 && column < 6) continue;
        const x = (column - 3.5) * .30 + (row === 3 && column === 2 ? .45 : 0);
        const w = row === 3 && column === 2 ? .55 : .13;
        keys.push({ x, z, w, row, column, depth: point([x, 0, z]).depth });
      }
    }
    for (const { x, z, w, row, column } of keys.sort((a, b) => a.depth - b.depth)) {
      const bright = column === 7 || (row === 0 && column === 0);
      drawBlock(footprint(w, .108, -.085, x, z), footprint(w * .94, .094, .035, x, z),
        bright ? ['#a8eff9', '#4ab8d4'] : ['#d3def3', '#879fca'],
        bright ? '#539fbd' : '#718ab5', '#adc9e8');
      if (size > 115 && w < .2) mark([[x - .04, .037, z], [x + .03, .037, z]], '#162844ad', 1);
    }
    mark([[-.87, -.206, .754], [.87, -.206, .754]], '#8df7ffa9', size * .009);
  }

  function drawResume(ctx, size, yaw) {
    const { point, panel, mark } = projection(ctx, size, yaw, .38);
    const sheet = (x, y, z) => [x, y, z + y * .21];
    const face = (shape, z, top, bottom, edge) => {
      panel(shape.map(([x, y]) => point(sheet(x, y, z))), top, bottom, edge);
    };

    const folder = [[-1.11, -.67], [1.11, -.67], [1.11, .65], [.12, .65], [-.02, .87], [-1.11, .87]];
    face(folder, -.31, '#8e79b1', '#32244d', '#a791cf');
    face(folder, -.23, '#c6a9ec', '#7957a2', '#d2bbec');
    const page = [[-.54, -.40], [.56, -.40], [.56, .90], [.24, 1.20], [-.54, 1.20]];
    face(page, -.02, '#a995cd', '#594d7d', '#a897c5');
    face(page, .055, '#fbf2ff', '#abb7e2', '#eee4ff');
    face([[.24, 1.20], [.24, .90], [.56, .90]], .060, '#e1d7f0', '#b6a7d6', '#e9d8fa');
    face([[-.39, .87], [-.16, .87], [-.16, 1.02], [-.39, 1.02]], .061, '#a587d6', '#8065bc', null);
    for (let i = 0; i < 4; i++) {
      const y = .71 - .115 * i;
      const end = [.36, .12, .30, .20][i];
      mark([sheet(-.38, y, .064), sheet(end, y, .064)], '#43376990', size * .012);
    }
    face([[-1.11, -.67], [1.11, -.67], [1.07, .19], [-1.08, .11]], .28, '#a794cf', '#514070', '#d1b3e4');
    mark([sheet(-.83, -.46, .286), sheet(-.46, -.46, .286)], '#e9c8ffa1', size * .012);
  }

  function drawProjects(ctx, size, yaw) {
    const { point, panel, mark } = projection(ctx, size, yaw, .36);
    function windowCard(x, y, z, w, h, palette, hero = false) {
      const [bright, shade, border] = palette;
      const p = (a, b, layer = 0) => [x + a, y + b, z + layer];
      const box = (left, bottom, right, top, layer, from, to, edge) =>
        panel([p(left, bottom, layer), p(right, bottom, layer), p(right, top, layer),
          p(left, top, layer)].map(point), from, to, edge);
      box(-w, -h, w, h, -.11, bright, shade, border);
      panel([p(-w, -h, -.11), p(-w, h, -.11), p(-w, h), p(-w, -h)].map(point), bright, shade, border);
      panel([p(-w, -h, -.11), p(w, -h, -.11), p(w, -h), p(-w, -h)].map(point), shade, '#231f3c', border);
      box(-w, -h, w, h, 0, shade, '#211c36', border);
      box(-w, h - .18, w, h, .006, bright, shade, null);
      for (let i = 0; i < 3; i++) {
        const dot = point(p(-w + .11 + i * .10, h - .092, .012));
        ctx.beginPath();
        ctx.arc(dot.x, dot.y, Math.max(.8, size * .007), 0, Math.PI * 2);
        ctx.fillStyle = i === 0 ? '#ffd4ad' : '#f2dfff';
        ctx.fill();
      }
      box(-w + .15, -h + .16, hero ? -.04 : w - .15, h - .34, .008, bright, shade, null);
      if (hero) for (let i = 0; i < 3; i++) {
        const lineY = h - .40 - i * .19;
        mark([p(.19, lineY, .01), p(w - .16 - i * .15, lineY, .01)], '#e6c6d9aa', size * .010);
      }
    }
    windowCard(.64, .29, -.48, .73, .48, ['#796cb3', '#424163', '#9d8ad1']);
    windowCard(-.53, .42, -.14, .80, .54, ['#bb769d', '#5a3b65', '#d09aba']);
    windowCard(.08, -.13, .40, 1.02, .63, ['#cf9b9f', '#614061', '#e3b4ba'], true);
  }

  function drawAirplane(ctx, size, yaw) {
    const { point, mark, panel } = projection(ctx, size, yaw, .60);
    const nose = [0, .44, -1.32];
    const left = [-1.15, -.08, .87], right = [1.15, -.08, .87];
    const leftFold = [-.25, .07, .48], rightFold = [.25, .07, .48];
    const spine = [0, -.26, 1.12], tail = [0, -.39, 1.03];
    const wings = [
      { vertices: [nose, left, leftFold], colors: ['#f4fcff', '#7ac3f8'] },
      { vertices: [nose, rightFold, right], colors: ['#e9fbff', '#439ed9'] },
      { vertices: [nose, leftFold, spine], colors: ['#a6dbff', '#367cbf'] },
      { vertices: [nose, spine, rightFold], colors: ['#4b9ad7', '#284e8c'] },
      { vertices: [nose, tail, spine], colors: ['#5bb1e8', '#24427b'] },
    ];
    const faces = wings.map(({ vertices, colors }) => {
      const points = vertices.map(point);
      return { points, colors, depth: points.reduce((sum, p) => sum + p.depth, 0) / points.length };
    });
    faces.sort((a, b) => a.depth - b.depth).forEach(({ points, colors }) => {
      panel(points, colors[0], colors[1], '#b6eeffad');
    });
    mark([nose, leftFold], '#ebfaffb8', size * .006);
    mark([nose, right], '#defffedb', size * .005);
  }

  const models = {
    hero: { draw: drawProcessor, yaw: .59 },
    skills: { draw: drawKeyboard, yaw: .42 },
    resume: { draw: drawResume, yaw: -.38 },
    projects: { draw: drawProjects, yaw: .32 },
    tg: { draw: drawAirplane, yaw: -.58 },
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const active = new Set();
  let frame = 0;
  let previousFrame = 0;

  function paint(scene, time = 0) {
    const { stage, canvas, ctx, index, model } = scene;
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!ctx || !width || !height) return;
    const clearance = index === 0 && innerWidth >= 900
      ? heroPanels.offsetTop - stage.offsetTop
      : height;
    const available = Math.max(1, Math.min(height, clearance));
    const density = Math.min(devicePixelRatio || 1, 1.5);
    const pixelsWide = Math.round(width * density);
    const pixelsHigh = Math.round(height * density);
    if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
      canvas.width = pixelsWide;
      canvas.height = pixelsHigh;
    }
    ctx.setTransform(density, 0, 0, density, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const size = Math.min(width * .86, available * (index ? .89 : .76), 415);
    const phase = time / 1450 + index * .85;
    const hover = time ? Math.sin(phase) * Math.min(7, size * .028) : 0;
    const yaw = model.yaw + (time ? Math.sin(phase * .58) * .32 : 0);
    ctx.translate(width * .5, available * (index ? .51 : .43) + hover);
    if (time) ctx.rotate(Math.sin(phase * .72) * .035);

    const accent = accents[index];
    const halo = ctx.createRadialGradient(0, size * .11, 0, 0, size * .11, size * .69);
    halo.addColorStop(0, color(accent, .17));
    halo.addColorStop(.57, color([66, 171, 230], .08));
    halo.addColorStop(1, color([66, 171, 230], 0));
    ctx.fillStyle = halo;
    ctx.fillRect(-size, -size, size * 2, size * 2);
    model.draw(ctx, size, yaw, accent);
  }

  function tick(now) {
    frame = 0;
    if (now - previousFrame >= 31) {
      previousFrame = now;
      active.forEach((scene) => paint(scene, now));
    }
    schedule();
  }

  function schedule() {
    if (!frame && active.size && !reduced.matches && !document.hidden) {
      frame = requestAnimationFrame(tick);
    }
  }

  const scenes = chapters.map((section, index) => {
    const stage = stageFor(section, index);
    const canvas = stage.appendChild(document.createElement('canvas'));
    return { stage, canvas, ctx: canvas.getContext('2d'), index, model: models[section.id] };
  });
  const sceneByStage = new Map(scenes.map((scene) => [scene.stage, scene]));
  const resize = new ResizeObserver((entries) => {
    const dirty = new Set(entries.map(({ target }) => sceneByStage.get(target) || scenes[0]));
    dirty.forEach((scene) => paint(scene, reduced.matches || !active.has(scene) ? 0 : previousFrame));
  });
  const visibility = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const scene = sceneByStage.get(target);
      if (isIntersecting) active.add(scene);
      else active.delete(scene);
    }
    schedule();
  });

  scenes.forEach((scene) => {
    paint(scene);
    resize.observe(scene.stage);
    visibility.observe(scene.stage);
  });
  if (heroPanels) resize.observe(heroPanels);
  reduced.addEventListener('change', () => {
    if (reduced.matches) {
      cancelAnimationFrame(frame);
      frame = 0;
      scenes.forEach((scene) => paint(scene));
    } else schedule();
  });
  document.addEventListener('visibilitychange', schedule);
})();