// Everything you see: the thela, the crowd, three corners of Kolkata, the weather and the festivals.
// It reads the game and draws it. It never changes the rules' state.
const Scene = (() => {
  const T = THREE, cv = document.getElementById('cv'), PI = Math.PI, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let gl; try { gl = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); } catch (e) { document.getElementById('start').replaceWith('This game draws in 3D (WebGL), and this browser has that switched off. Try another browser.'); throw e; }
  gl.toneMapping = T.ACESFilmicToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(60, 1, 0.1, 190), V = (x, y, z) => new T.Vector3(x, y, z);
  const lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), hash = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); }, pick = (a, n) => a[Math.floor(hash(n) * a.length)];
  const mixCol = (out, stops, t) => { let i = 1; while (i < stops.length - 1 && stops[i][0] < t) i++; const [a, p] = stops[i - 1], [b, q] = stops[i]; return out.copy(p).lerp(q, clamp((t - a) / (b - a), 0, 1)); };
  const stops = list => list.map(([t, h]) => [t, new T.Color(h)]), three = (a, b, c) => stops([[0, a], [0.5, b], [1, c]]);

  // ---- shapes, collected into one mesh per material with the colours baked in
  const box = (w, h, d) => new T.BoxGeometry(w, h, d), ball = (r, n = 14) => new T.SphereGeometry(r, n, Math.round(n * 0.7)), cyl = (a, b, h, n = 14) => new T.CylinderGeometry(a, b, h, n);
  const ring = (R, r, n = 28, arc = PI * 2) => new T.TorusGeometry(R, r, 7, n, arc), turn = (pts, n = 36) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
  let fine = 5; // how many steps across a rounded box; people get fewer
  function soft(w, h, d, r = 0.02) { // a box with rounded edges
    const g = new T.BoxGeometry(1, 1, 1, fine, fine, fine).toNonIndexed(), P = g.attributes.position, N = g.attributes.normal, half = [w / 2 - r, h / 2 - r, d / 2 - r];
    for (let i = 0; i < P.count; i++) {
      const p = [P.getX(i), P.getY(i), P.getZ(i)], n = V(...p.map(v => v - Math.sign(v) * 0.5 / fine)).normalize().toArray();
      P.setXYZ(i, ...p.map((v, k) => half[k] * Math.sign(v) + n[k] * r)); N.setXYZ(i, ...n);
    }
    return g;
  }
  class Kit {
    constructor() { this.a = { position: [], normal: [], color: [], uv: [], part: [], tone: [] }; }
    add(geo, col, x = 0, y = 0, z = 0, { r = [0, 0, 0], s = 1, top, uv = [1, 1], part = 0, tone = 0 } = {}) { // top: a second colour for faces that look up
      const g = geo.index ? geo.toNonIndexed() : geo.clone(), A = new T.Color(col), B = new T.Color(top ?? col), C = new T.Color(), a = this.a;
      g.applyMatrix4(new T.Matrix4().compose(V(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(...r)), Array.isArray(s) ? V(...s) : V(s, s, s)));
      const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
      for (let i = 0; i < P.count; i++) {
        a.position.push(P.getX(i), P.getY(i), P.getZ(i)); a.normal.push(N.getX(i), N.getY(i), N.getZ(i)); a.uv.push(U.getX(i) * uv[0], U.getY(i) * uv[1]); a.part.push(part); a.tone.push(tone);
        C.copy(A).lerp(B, clamp(N.getY(i) * 1.5, 0, 1)); a.color.push(C.r, C.g, C.b);
      }
      return this;
    }
    geo(all) { const g = new T.BufferGeometry(); for (const k in this.a) if (all || k !== 'part' && k !== 'tone') g.setAttribute(k, new T.Float32BufferAttribute(this.a[k], { uv: 2, part: 1, tone: 1 }[k] || 3)); return g; }
    mesh(mat, to = scene, cast = true) { const m = new T.Mesh(this.geo(), mat); m.castShadow = cast; m.receiveShadow = true; to.add(m); return m; }
  }
  // a straight beam between two points, and a sagging wire made of them
  const bar = (k, col, a, b, w = 0.05, d = w) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], n = Math.hypot(x, y, z); return k.add(box(n, w, d), col, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, { r: [0, Math.atan2(-z, x), Math.asin(y / n)] }); };
  const sag = (a, b, drop, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) - Math.sin(u * PI) * drop, lerp(a[2], b[2], u)];
  const wire = (k, col, a, b, drop, n = 8, w = 0.022) => { for (let i = 0; i < n; i++) bar(k, col, sag(a, b, drop, i / n), sag(a, b, drop, (i + 1) / n), w); };
  const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.74 }), steel = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.88 });
  const lit = new T.MeshBasicMaterial({ vertexColors: true }); // windows and bulbs: dull by day, bright by night

  // ---- pictures painted on small canvases. They are painted again once the lettering has loaded.
  const paints = [];
  function tex(w, h, draw, repeat) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); }
    t.paint = () => { g.clearRect(0, 0, w, h); draw(g, w, h); t.needsUpdate = true; }; t.paint(); paints.push(t); return t;
  }
  const fill = (g, f, x, y, w, h) => { g.fillStyle = f; g.fillRect(x, y, w, h); }, dot = (g, f, x, y, a, b = a, rot = 0) => { g.fillStyle = f; g.beginPath(); g.ellipse(x, y, a, b, rot, 0, 7); g.fill(); };
  const word = (g, s, x, y, px, f, font = 'Atma', shade, max) => { g.font = `${font === 'Galada' ? 400 : 700} ${px}px ${font}, "Hind Siliguri", sans-serif`; g.textAlign = 'center'; if (shade) { g.fillStyle = shade; g.fillText(s, x + px * 0.04, y + px * 0.055, max); } g.fillStyle = f; g.fillText(s, x, y, max); };
  const pic = (t, w, h, x, y, z, ry = 0, to = scene, glowing = 0, o = {}) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: t, roughness: 0.7, emissiveMap: t, emissive: '#fff', emissiveIntensity: glowing, ...o })); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; to.add(m); return m; };
  Promise.all(['700 80px Atma', '400 80px Galada', '700 40px "Hind Siliguri"'].flatMap(f => ['ফুচকা', 'Puchka ₹20'].map(s => document.fonts?.load(f, s)))).catch(() => {}).then(() => paints.forEach(t => t.paint()));

  const soften = tex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.42)'); r.addColorStop(1, 'rgba(255,255,255,0)'); fill(g, r, 0, 0, 64, 64); });
  const glow = (col, size, x, y, z, to = scene) => { const s = new T.Sprite(new T.SpriteMaterial({ map: soften, color: col, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.scale.setScalar(size); s.position.set(x, y, z); to.add(s); return s; };

  // ---- sky, light and weather. Each sky is [high, middle, low], from late afternoon to night.
  const SKY = {
    summer: [three('#4f74bd', '#3a3a8c', '#0b1030'), three('#f0a56a', '#c9587a', '#2b2560'), three('#ffe0a0', '#ff9a55', '#6b3d62')],
    rain: [three('#5b6675', '#3b4356', '#0e131e'), three('#8d96a0', '#6a6678', '#202636'), three('#c4b8a4', '#a98a80', '#43404e')],
    autumn: [three('#2c6bd0', '#2d3f9c', '#0a1238'), three('#8fc0f0', '#c46a90', '#2b2a68'), three('#ffe6bd', '#ff9d66', '#6d4273')],
    winter: [three('#7fa5d4', '#5d69a6', '#121838'), three('#e6c3a2', '#c88088', '#2d2954'), three('#f8deb4', '#f2a270', '#5c4a6a')],
  };
  const skyU = { t: { value: 0 }, top: { value: new T.Color() }, mid: { value: new T.Color() }, low: { value: new T.Color() }, cloud: { value: 0.4 }, night: { value: 0 } };
  scene.add(new T.Mesh(new T.SphereGeometry(150, 24, 16), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform float t, cloud, night; uniform vec3 top, mid, low;
      float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec3 v = normalize(d); float y = max(v.y, 0.); vec3 c = mix(low, mid, smoothstep(0., .16, y)); c = mix(c, top, smoothstep(.12, .6, y));
        vec2 q = v.xz / (y + .16) * .9 + vec2(t * .012, 0.); float f = n(q) * .5 + n(q * 2.1 + 5.) * .27 + n(q * 4.3) * .15 + n(q * 8.7) * .08;
        float k = smoothstep(.62 - cloud * .4, .86 - cloud * .25, f) * smoothstep(0., .08, y); c = mix(c, mix(low, mid, .55) * (1.05 - night * .45), k * .72);
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })));
  scene.fog = new T.Fog('#ffb070', 16, 120);
  const sun = new T.DirectionalLight('#ffb066', 3), hemi = new T.HemisphereLight('#b9c6ff', '#8a6a50', 1), bulb = new T.PointLight('#ffb765', 8, 9, 1.7), fillIn = new T.PointLight('#ffe0bd', 3, 6, 1.4);
  sun.position.set(-7, 6, -11); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -3, near: 2, far: 26 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target, hemi);
  const SUN = three('#ffbe7a', '#ff7f4d', '#6d7fd0'), HEMI = three('#c3cfff', '#a08fd0', '#4a5296');
  { // something warm and cool for the steel, the glass and the water to reflect
    const e = new T.Scene(), add = (c, k, x, y, z, w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    e.background = new T.Color('#4a4460'); add('#ffb060', 5, 0, 3, -4, 8, 1.6); add('#ffd08a', 7, 0.6, 5, -1, 1.3, 1.3); add('#6f86e0', 1.6, -5, 3, 2, 4, 6); add('#ff7a5a', 1.4, 5, 2, 0, 4, 5); add('#2a2028', 1, 0, -4, 0, 12, 12);
    const p = new T.PMREMGenerator(gl); scene.environment = p.fromScene(e, 0.03).texture; p.dispose();
  }

  // ---- the street: footpath, tram lines, the blue and white kerb
  const wetGround = [];
  const ground = (w, d, x, y, z, t, col, rough, to = scene) => { const m = new T.Mesh(new T.PlaneGeometry(w, d), new T.MeshStandardMaterial({ map: t, color: col, roughness: rough, envMapIntensity: 0.5 })); m.rotation.x = -PI / 2; m.position.set(x, y, z); m.receiveShadow = true; to.add(m); wetGround.push([m.material, rough]); };
  const slabs = rep => tex(256, 256, g => { fill(g, '#77706a', 0, 0, 256, 256); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const k = Math.round(hash(y * 9 + x) * 26), red = (x >> 1) + (y >> 1) & 1; fill(g, red ? `rgb(${150 + k},${104 + k},${88 + k})` : `rgb(${172 + k},${160 + k},${140 + k})`, x * 32 + 1, y * 32 + 1, 30, 30); } }, rep);
  const tar = tex(256, 256, g => { fill(g, '#6a6a70', 0, 0, 256, 256); for (let i = 0; i < 2600; i++) fill(g, i % 2 ? 'rgba(20,20,26,.35)' : 'rgba(210,205,200,.22)', hash(i) * 256, hash(i + 0.5) * 256, 2, 2); }, [16, 2.6]);
  ground(44, 9.6, 0, 0, 2.05, slabs([11, 2.4]), '#b3a69b', 0.86); ground(60, 5.4, 0, -0.12, -5.45, tar, '#77747e', 0.92); ground(60, 2, 0, 0, -9.1, slabs([15, 0.5]), '#a3978d', 0.86); ground(260, 130, 0, -0.14, -75, tar, '#6b645f', 0.95);
  const lampGlow = [];
  function trident(k, l, x, z, to) { // Kolkata's three-headed street lamp
    k.add(cyl(0.05, 0.09, 4.5, 8), '#e6ebf0', x, 2.25, z).add(cyl(0.13, 0.17, 0.5, 10), '#2b63b5', x, 0.25, z).add(ring(0.42, 0.028, 14, PI), '#e6ebf0', x, 4.42, z, { r: [0, 0, PI] }).add(cyl(0.028, 0.028, 0.6, 6), '#e6ebf0', x, 4.7, z);
    for (const [dx, y] of [[-0.42, 4.6], [0, 5.12], [0.42, 4.6]]) l.add(ball(0.15, 12), '#fff0cc', x + dx, y, z); lampGlow.push(glow('#ffc27a', 2.7, x, 4.8, z + 0.1, to));
  }
  const tree = (k, x, z, s, leaf = '#3c6f45', top = '#7fae52', n = 10) => { k.add(cyl(0.12 * s, 0.2 * s, 3 * s, 8), '#4d3626', x, 1.5 * s, z); for (let i = 0; i < n; i++) k.add(ball((0.75 + hash(i + x) * 0.45) * s, 9), leaf, x + (hash(i * 3 + x) - 0.5) * 2.7 * s, (3 + hash(i * 5 + z) * 1.4) * s, z + (hash(i * 7) - 0.5) * 1.7 * s, { s: [1, 0.72, 1], top }); };
  {
    const k = new Kit(), m = new Kit(), l = new Kit();
    for (let i = -28; i < 28; i++) for (const z of [-2.78, -8.1]) k.add(box(1, 0.17, 0.17), i & 1 ? '#e8edf1' : '#2b63b5', i + 0.5, -0.05, z);
    for (const z of [-4.68, -6.12]) m.add(box(60, 0.02, 0.07), '#b9bcc4', 0, -0.112, z); for (let i = 0; i < 6; i++) k.add(box(2.4, 0.008, 0.4), '#dcd9cf', 3.6, -0.114, -3.25 - i * 0.86); // tram lines and a crossing
    for (const x of [-4.9, 4.9, 14, -14]) trident(k, l, x, -8.55, scene);
    k.mesh(paint, scene, false); m.mesh(steel, scene, false); l.mesh(lit, scene, false);
  }

  // ---- the houses of old Kolkata: louvred shutters, cornices, iron balconies
  function house(k, l, x, w, floors, col, id, z) { // its front is at z and faces us
    const h = 0.4 + floors * 2.75, trim = '#f0e4cb', G = ['#2f6b4a', '#3b7d78', '#36598c', '#7a4a2c'][id % 4], n = Math.max(2, Math.round(w / 1.5));
    k.add(box(w, h, 3.4), col, x, h / 2, z - 1.7, { top: '#b7aea0' }).add(box(w + 0.1, 0.55, 0.16), '#7d4a3e', x, 0.27, z + 0.02).add(box(w + 0.34, 0.2, 0.5), trim, x, h - 0.32, z + 0.1).add(box(w + 0.2, 0.09, 0.34), trim, x, h - 0.5, z + 0.06).add(box(w, 0.5, 0.14), col, x, h + 0.22, z - 0.06).add(box(w + 0.1, 0.09, 0.24), trim, x, h + 0.5, z - 0.06);
    for (let f = 0; f < floors; f++) {
      const y0 = 0.4 + f * 2.75; if (f) k.add(box(w + 0.08, 0.1, 0.16), trim, x, y0, z + 0.03);
      for (let i = 0; i < n; i++) {
        const wx = x - w / 2 + (i + 0.5) * w / n, q = id * 31 + f * 7 + i, on = hash(q) > 0.42, door = !f && i === id % n, H = door ? 2 : 1.45, y = door ? y0 + 0.85 : y0 + 1.45;
        k.add(box(0.96, H + 0.14, 0.1), trim, wx, y, z + 0.03).add(cyl(0.48, 0.48, 0.1, 14), trim, wx, y + H / 2 + 0.05, z + 0.03, { r: [PI / 2, 0, 0], s: [1, 1, 0.55] });
        (on ? l : k).add(box(0.72, H, 0.1), on ? pick(['#ffd08a', '#ffbf6e', '#ffe2ac', '#cfe2ff'], q * 1.7) : '#232b3a', wx, y, z + 0.06);
        for (const s of [-1, 1]) { const open = door ? 0 : hash(q + s) * 1.1; k.add(box(0.36, H, 0.045), G, wx + s * (0.36 + Math.sin(open) * 0.17 - (open ? 0 : 0.18)), y, z + 0.12 + Math.sin(open) * 0.1, { r: [0, s * -open, 0] }); }
        if (!door && !on) for (let j = 0; j < 4; j++) k.add(box(0.7, 0.03, 0.05), G, wx, y - H / 2 + 0.25 + j * 0.32, z + 0.12);
      }
      if (f && (id + f) % 2 === 0) { const b = w * 0.72, y = y0 + 0.05; k.add(box(b, 0.1, 0.85), trim, x, y, z + 0.42).add(box(b, 0.06, 0.06), G, x, y + 0.9, z + 0.8); for (let i = 0; i <= b / 0.17; i++) k.add(box(0.025, 0.86, 0.025), G, x - b / 2 + i * 0.17, y + 0.46, z + 0.8); for (const s of [-1, 1]) k.add(box(0.05, 0.06, 0.8), G, x + s * b / 2, y + 0.9, z + 0.42).add(box(0.12, 0.35, 0.5), trim, x + s * b * 0.4, y - 0.2, z + 0.25); }
    }
    if (id % 3 === 0) k.add(cyl(0.6, 0.6, 1.1, 14), '#1c1c22', x + w * 0.2, h + 0.8, z - 1.9).add(cyl(0.25, 0.55, 0.25, 14), '#1c1c22', x + w * 0.2, h + 1.45, z - 1.9);
  }
  const back = Object.fromEntries(Object.keys(SPOTS).map(s => { const g = new T.Group(); scene.add(g); return [s, g]; }));
  const sign = (s, bg, ink, w, h, sub) => tex(512, Math.round(512 * h / w), (g, W, H) => { fill(g, bg, 0, 0, W, H); g.strokeStyle = ink; g.lineWidth = 6; g.strokeRect(9, 9, W - 18, H - 18); word(g, s, W / 2, H * (sub ? 0.56 : 0.68), H * (sub ? 0.44 : 0.54), ink, 'Galada', 'rgba(0,0,0,.35)', W - 50); if (sub) word(g, sub, W / 2, H * 0.86, H * 0.2, ink, '"Hind Siliguri"', 0, W - 50); });

  // your para: a lane that runs down to the river, with Howrah Bridge at the end of it
  {
    const g = back.para, k = new Kit(), l = new Kit(), far = new Kit(), B = '#5a6070';
    [[-6.7, 5.4, 3, '#d3a071', 0], [-12.4, 5.4, 2, '#8fae9f', 1], [-18.1, 5.4, 3, '#c4796a', 2], [6.7, 5.4, 2, '#e0bf80', 5], [12.4, 5.4, 3, '#b86f5e', 4], [18.1, 5.4, 2, '#cbb79b', 3]].forEach(([x, w, f, c, id]) => house(k, l, x, w, f, c, id, -10.2));
    for (const s of [-1, 1]) { const kk = new Kit(), ll = new Kit(), row = new T.Group(); [[17, 6, 2, s < 0 ? '#c98a72' : '#9fb3a4', 7], [23.4, 6, 3, '#d9bd8a', 8], [29.8, 6, 2, '#b9948c', 9]].forEach(([u, w, f, c, id]) => house(kk, ll, s < 0 ? u : -u, w, f, c, id + (s > 0 ? 4 : 0), -10.2)); kk.mesh(paint, row, false); ll.mesh(lit, row, false); row.rotation.y = -s * PI / 2; row.position.x = -s * 6.2; g.add(row); }
    for (const x of [-3.5, 3.7]) { k.add(cyl(0.07, 0.1, 6.6, 7), '#6d6a66', x, 3.3, -10.6).add(box(1.1, 0.08, 0.08), '#6d6a66', x, 6.1, -10.6); for (let i = 0; i < 4; i++) wire(k, '#17151b', [x + (i - 1.5) * 0.3, 6.15, -10.6], [x * 1.04 + (i - 1.5) * 0.2, 5.9 + i * 0.12, -24], 0.5 + i * 0.12, 6); }
    for (let i = 0; i < 5; i++) wire(k, '#17151b', [-20, 6.1 + i * 0.1, -10.2], [20, 6 + i * 0.13, -10.3], 0.7 + i * 0.12, 12);
    wire(k, '#d9d4c4', [-4, 6.7, -14], [4, 6.7, -14], 0.25, 6, 0.012); ['#d8402f', '#f3ede0', '#efb23a', '#2f74bd', '#cb4f7f', '#f3ede0', '#2c8f7a'].forEach((c, i) => k.add(box(0.5, 0.62 + (i % 3) * 0.2, 0.03), c, -2.3 + i * 0.76, 6.12 - (i % 3) * 0.1 - Math.sin((i + 1) / 8 * PI) * 0.1, -14));
    k.mesh(paint, g, false); l.mesh(lit, g, false);
    pic(sign('মা তারা স্টোর্স', '#1b58ab', '#ffd23a', 3.4, 0.7), 3.4, 0.7, -6.7, 2.95, -10.02, 0, g, 0.1); pic(sign('ভারত সেলুন', '#8b1f3a', '#ffe9c4', 3.2, 0.7), 3.2, 0.7, 6.7, 2.95, -10.02, 0, g, 0.1);
    // the bridge and the river
    const z = -88, D = 4.6, top = [[-26, D + 1], [-18, D + 3.6], [-8, 15.5], [-4, 10.8], [0, 9.4], [4, 10.8], [8, 15.5], [18, D + 3.6], [26, D + 1]], y = x => { let i = 1; while (i < top.length - 1 && top[i][0] < x) i++; const [a, p] = top[i - 1], [b, q] = top[i], u = (x - a) / (b - a); return lerp(p, q, Math.abs(q - p) > 4 ? (q > p ? u * u : 1 - (1 - u) ** 2) : u); };
    for (const s of [0, 2]) { bar(far, B, [-40, D, z - s], [40, D, z - s], 0.5); for (let x = -26; x < 26; x += 2) { const rising = x < -8 || x >= 0 && x < 8; bar(far, B, [x, y(x), z - s], [x + 2, y(x + 2), z - s], 0.34); bar(far, B, [x, D, z - s], [x, y(x), z - s], 0.2); bar(far, B, rising ? [x, D, z - s] : [x, y(x), z - s], rising ? [x + 2, y(x + 2), z - s] : [x + 2, D, z - s], 0.16); } for (const x of [-8, 8]) for (const d of [-0.7, 0.7]) bar(far, B, [x + d, -1, z - s], [x + d * 0.2, 15.7, z - s], 0.55); }
    far.mesh(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), g, false); const river = new T.Mesh(new T.PlaneGeometry(260, 60), new T.MeshStandardMaterial({ color: '#8a7f86', roughness: 0.22, metalness: 0.35 })); river.rotation.x = -PI / 2; river.position.set(0, -0.1, -75); g.add(river);
  }

  // College Street: bookstalls along the railing, and the college behind them
  {
    const g = back.college, k = new Kit(), l = new Kit(), BOOK = ['#a8323a', '#e2b33c', '#2f5f9e', '#3e7d57', '#d9d2c0', '#7a3f73', '#c96a2e', '#23303f', '#e8e0cc', '#5c8fa8'], roof = ['#2566b0', '#e0a21c', '#2f7d55', '#b8342c', '#2566b0', '#8a5a2c'];
    for (let q = 0; q < 6; q++) {
      const x = (q - 2.5) * 3.7;
      k.add(box(3.1, 0.82, 0.9), '#7a5232', x, 0.41, -9.3).add(box(3.2, 0.05, 1.1), '#9a6a40', x, 0.84, -9.25).add(box(3.2, 1.9, 0.06), '#4d3524', x, 1.8, -9.95); for (const s of [-1, 1]) k.add(cyl(0.035, 0.035, 2.8, 6), '#6b4a2f', x + s * 1.55, 1.4, -8.75).add(box(0.05, 1.9, 0.4), '#5d3d25', x + s * 1.57, 1.8, -9.75);
      for (let r = 0; r < 4; r++) { const y = 0.88 + r * 0.46; k.add(box(3.1, 0.035, 0.36), '#5d3d25', x, y, -9.76); for (let u = -1.5, i = 0; u < 1.42; i++) { const id = q * 97 + r * 31 + i, w = 0.05 + hash(id) * 0.075, h = 0.24 + hash(id + 0.4) * 0.15; if (hash(id + 0.2) > 0.06) k.add(box(w, h, 0.24), pick(BOOK, id * 1.3), x + u + w / 2, y + h / 2 + 0.02, -9.7, { r: [0, 0, hash(id + 0.7) > 0.9 ? 0.16 : 0], top: '#efe8d6' }); u += w + 0.006; } }
      for (let i = 0; i < 11; i++) { const t = 0.05 + hash(q + i) * 0.05, px = x - 1.3 + (i % 6) * 0.5, py = 0.87 + (i > 5 ? 0.24 : 0.05); for (let j = 0; j < 3; j++) k.add(box(0.36, t, 0.26), pick(BOOK, q * 7 + i * 3 + j), px, py + j * t, -9.02 + hash(i) * 0.1, { r: [0, hash(i + j) * 0.5, 0], top: '#f3ecda' }); }
      k.add(box(3.6, 0.045, 1.9), roof[q], x, 2.86, -9.1, { r: [0.2, 0, 0] }); for (let i = 0; i < 9; i++) k.add(box(0.38, 0.16, 0.02), i % 2 ? '#f1e9d6' : roof[q], x - 1.6 + i * 0.4, 2.6, -8.15); l.add(ball(0.07, 10), '#fff0c4', x, 2.35, -9); lampGlow.push(glow('#ffc27a', 1.7, x, 2.35, -8.9, g));
    }
    [['পুরনো বই', '#b3122d', '#ffd23a'], ['দে বুক স্টল', '#14418b', '#ffe9a8'], ['গল্পের বই', '#f2b21c', '#7d1020'], ['টেস্ট পেপার', '#2f7d55', '#fff6d0']].forEach(([s, bg, ink], i) => pic(sign(s, bg, ink, 2.3, 0.5), 2.3, 0.5, (i - 1.5) * 3.7 + (i > 1 ? 0 : 0), 2.42, -8.13, 0, g, 0.18));
    const C = '#e3c98e', M = '#f4ead2'; k.add(box(26, 7.4, 6), C, 0, 3.7, -31, { top: '#bcae92' }).add(box(27, 0.5, 7), M, 0, 7.4, -30.8).add(box(11, 0.6, 3), M, 0, 7.9, -28.6); for (let i = 0; i < 4; i++) k.add(box(13 - i * 0.7, 0.26, 4.6 - i * 0.5), '#cfc3ab', 0, 0.13 + i * 0.26, -27.2 - i * 0.2);
    for (let i = 0; i < 8; i++) k.add(cyl(0.34, 0.4, 6, 14), M, -4.9 + i * 1.4, 4.1, -27.4).add(box(0.95, 0.3, 0.95), M, -4.9 + i * 1.4, 7.2, -27.4); const tri = new T.Shape(); tri.moveTo(-6, 0); tri.lineTo(6, 0); tri.lineTo(0, 1.9); k.add(new T.ExtrudeGeometry(tri, { depth: 2.6, bevelEnabled: false }), M, 0, 8.1, -29.6).add(cyl(0.6, 0.6, 0.1, 20), '#fffdf4', 0, 8.8, -26.95, { r: [PI / 2, 0, 0] }).add(box(0.05, 0.4, 0.05), '#222', 0, 8.95, -26.85).add(box(0.28, 0.05, 0.05), '#222', 0.1, 8.8, -26.85);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (const y of [2, 5.1]) { const x = s * (6.6 + i * 1.75), on = hash(i + y + s) > 0.35; k.add(box(1.15, 2.1, 0.1), M, x, y, -27.96); (on ? l : k).add(box(0.85, 1.85, 0.1), on ? '#ffd592' : '#39445a', x, y, -27.9); }
    for (const [x, z, s] of [[-13, -19, 1.35], [12.4, -18, 1.4], [-20, -16, 1.3], [20, -17, 1.3]]) tree(k, x, z, s, '#2f5f3c', '#6f9f4c');
    k.mesh(paint, g, false); l.mesh(lit, g, false);
  }

  // Victoria: lawns, trees and the white marble memorial, lit up after dark
  const marble = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, emissive: '#ffcf94', emissiveIntensity: 0 }), kash = new T.Group();
  {
    const g = back.victoria, k = new Kit(), m = new Kit(), l = new Kit(), M = '#f4f0e6', S = '#d8d2c4', f = 0.56, z0 = -76;
    const add = (geo, c, x, y, z, o = {}) => m.add(geo, c, x * f, y * f, z0 + z * f, { ...o, s: Array.isArray(o.s) ? o.s.map(v => v * f) : f });
    add(box(74, 1.8, 34), S, 0, 0.9, 0); add(box(60, 1.4, 28), S, 0, 2.4, 0); add(box(46, 9, 16), M, 0, 7.6, -1); add(box(47, 0.7, 17), M, 0, 12.2, -1); add(box(11, 12.5, 20), M, 0, 9, 1); add(box(12, 0.8, 21), M, 0, 15.4, 1);
    const dome = (r, x, y, z, q = 1) => { add(turn([[1, 0], [1.02, 0.16], [0.98, 0.42], [0.86, 0.72], [0.64, 0.98], [0.34, 1.15], [0.15, 1.2], [0.15, 1.42], [0.2, 1.46], [0.05, 1.66], [0.001, 1.9]].map(([a, b]) => [a * r, b * r * q]), 28), M, x, y, z); };
    for (const s of [-1, 1]) { add(box(12, 11.5, 13), M, s * 22, 8.6, 1); add(box(13, 0.7, 14), M, s * 22, 14.6, 1); for (const d of [-1, 1]) { const x = s * 22 + d * 4.6, z = 6; for (let i = 0; i < 6; i++) add(cyl(0.22, 0.22, 2.6, 6), M, x + Math.cos(i * PI / 3) * 1.4, 16.2, z + Math.sin(i * PI / 3) * 1.4); add(cyl(1.8, 1.8, 0.4, 14), M, x, 17.6, z); dome(1.6, x, 17.7, z); } for (let i = 0; i < 9; i++) add(cyl(0.34, 0.38, 6.4, 10), S, s * (6.9 + i * 1.15), 7, 8.2); add(box(11, 0.8, 1.6), M, s * 11.4, 10.6, 8.2); add(box(9.6, 6.2, 0.3), '#a89c88', s * 11.4, 7, 7.2); }
    add(cyl(4.4, 4.4, 0.6, 28), '#a89c88', 0, 9.6, 11.02, { r: [PI / 2, 0, 0], s: [0.72, 1, 0.8] }); add(box(6.4, 6.4, 0.6), '#a89c88', 0, 6.4, 11.02); add(cyl(3.4, 3.4, 0.5, 28), '#ffdf9c', 0, 9.4, 11.3, { r: [PI / 2, 0, 0], s: [0.7, 1, 0.75] }); add(box(4.8, 6, 0.5), '#ffdf9c', 0, 6.2, 11.3);
    add(cyl(8.4, 8.8, 2.4, 32), M, 0, 16.6, -1); add(cyl(6.9, 6.9, 5.4, 32), '#cfc8b8', 0, 20, -1); for (let i = 0; i < 20; i++) add(cyl(0.36, 0.36, 5, 8), M, Math.cos(i / 20 * PI * 2) * 7.5, 20, -1 + Math.sin(i / 20 * PI * 2) * 7.5); add(cyl(8.2, 8, 0.8, 32), M, 0, 22.9, -1); dome(7.6, 0, 23.2, -1, 0.94);
    add(cyl(0.3, 0.7, 2.2, 8), '#3a3630', 0, 38.2, -1); add(box(2.6, 0.3, 0.3), '#3a3630', 0, 39, -1, { r: [0, 0, 0.25] });
    m.mesh(marble, g, false);
    const lawn = new T.Mesh(new T.PlaneGeometry(150, 62), new T.MeshStandardMaterial({ color: '#5d8a3f', roughness: 0.95 })); lawn.rotation.x = -PI / 2; lawn.position.set(0, -0.06, -41.2); lawn.receiveShadow = true; g.add(lawn); const walk = new T.Mesh(new T.PlaneGeometry(6, 58), new T.MeshStandardMaterial({ color: '#c69a78', roughness: 0.95 })); walk.rotation.x = -PI / 2; walk.position.set(0, -0.04, -39); g.add(walk);
    for (const s of [-1, 1]) { const pool = new T.Mesh(new T.PlaneGeometry(9, 24), new T.MeshStandardMaterial({ color: '#7f93a8', roughness: 0.12, metalness: 0.5 })); pool.rotation.x = -PI / 2; pool.position.set(s * 9, -0.03, -46); g.add(pool); for (let i = 0; i < 7; i++) tree(k, s * (15.5 + hash(i) * 5), -17 - i * 6.5, 1.1 + hash(i + s) * 0.4, '#2f6a3a', '#76a94c', 8); for (let i = 0; i < 6; i++) k.add(new T.ConeGeometry(0.7, 2.3, 9), '#2d5c38', s * 4.3, 1.1, -14 - i * 7, { top: '#5f9246' }); }
    // railing, gate piers and a balloon man
    for (const s of [-1, 1]) { k.add(box(20, 0.45, 0.35), '#e4ddcb', s * 13, 0.22, -10.3).add(box(20, 0.07, 0.07), '#22252c', s * 13, 1.5, -10.3); for (let i = 0; i < 62; i++) k.add(box(0.035, 1.15, 0.035), '#22252c', s * (3.2 + i * 0.32), 1, -10.3); k.add(box(0.95, 2.7, 0.95), '#efe8d7', s * 2.7, 1.35, -10.3).add(box(1.2, 0.18, 1.2), '#efe8d7', s * 2.7, 2.75, -10.3); l.add(ball(0.24, 14), '#fff2d2', s * 2.7, 3.12, -10.3); lampGlow.push(glow('#ffd9a0', 1.1, s * 2.7, 3.12, -10.2, g)); }
    for (let i = 0; i < 17; i++) { const x = -5.9 + (hash(i) - 0.5) * 1.3, y = 2.7 + hash(i * 3) * 1.1, z = -9.3 + (hash(i * 5) - 0.5) * 0.7; k.add(ball(0.21, 12), pick(['#e23b3b', '#f4c22b', '#2f8fd8', '#e85fa0', '#3fb36a', '#f08a2c'], i * 2.3), x, y, z, { s: [1, 1.18, 1] }); bar(k, '#d9d4c8', [-5.9, 1.4, -9.3], [x, y - 0.22, z], 0.008); }
    k.mesh(paint, g, false); l.mesh(lit, g, false);
    const w = new Kit(); for (let i = 0; i < 90; i++) { const x = (hash(i) - 0.5) * 40, z = -11 - hash(i * 3) * 5, h = 1.1 + hash(i * 7) * 0.7; if (Math.abs(x) < 3.4) continue; w.add(cyl(0.012, 0.018, h, 4), '#a9b06a', x, h / 2, z, { r: [0, 0, (hash(i * 5) - 0.5) * 0.3] }).add(ball(0.1, 6), '#fbf7ee', x + (hash(i * 5) - 0.5) * -0.3 * h * 0.5, h + 0.12, z, { s: [0.75, 3.2, 0.75], r: [0, 0, (hash(i * 5) - 0.5) * 0.6] }); } w.mesh(paint, kash, false); g.add(kash); // autumn's white kash grass
  }

  // ---- festival lights: every bulb is a point that blinks in turn
  const ledU = { t: { value: 0 }, k: { value: 1 }, on: { value: 1 } }, ledMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: ledU,
    vertexShader: 'attribute vec3 color; attribute vec2 ph; uniform float t, k, on; varying vec3 c; void main(){ float b = .28 + .72 * smoothstep(.35, .65, abs(fract(ph.x - t * ph.y) * 2. - 1.)); c = color * b * on; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = max(3., .3 * k / -p.z); }',
    fragmentShader: 'varying vec3 c; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c * (smoothstep(.42, .16, d) * 1.5 + .55 * pow(max(0., 1. - d), 2.)), 1.); }' });
  function leds(list, to) { const g = new T.BufferGeometry(), C = new T.Color(); g.setAttribute('position', new T.Float32BufferAttribute(list.flatMap(l => l.p), 3)); g.setAttribute('color', new T.Float32BufferAttribute(list.flatMap(l => C.set(l.c).toArray()), 3)); g.setAttribute('ph', new T.Float32BufferAttribute(list.flatMap(l => [l.f, l.v ?? 0.5]), 2)); const m = new T.Points(g, ledMat); m.frustumCulled = false; to.add(m); return m; }
  const RUNS = [[[-13, 4, -9.85], [-4.1, 4, -9.85], 3, 42], [[4.1, 4, -9.85], [13, 4, -9.85], 3, 42], [[-12, 4.42, 2.62], [12, 4.42, 2.62], 10, 120], ...Array.from({ length: 7 }, (_, r) => [[-3.9, 4.35, -10.4 - r * 2.6], [3.9, 4.35, -10.4 - r * 2.6], 1, 26])]; // along the far houses, along the balcony behind the thela, and across the lane
  const strings = cols => RUNS.flatMap(([a, b, swags, n], r) => Array.from({ length: n + 1 }, (_, i) => ({ p: sag(a, b, 0, i / n).map((v, j) => j === 1 ? v - Math.sin(i / n * swags % 1 * PI) * (swags > 1 ? 0.32 : 0.7) : v), c: cols[(i + r) % cols.length], f: i / 9 + r * 0.3 })));
  const fest = { 9: new T.Group(), 10: new T.Group(), 11: new T.Group() }; for (const m in fest) scene.add(fest[m]);
  leds(strings(['#ff3b3b', '#ffc21f', '#38d07a', '#3aa0ff', '#ff5fb8']), fest[9]); leds(strings(['#ffb347', '#ffd98a', '#ffa02e']), fest[10]); leds(strings(['#ff4646', '#54e08a', '#fff0c8']), fest[11]);
  { // paper stars for Christmas
    const k = new Kit(), s = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.17 : 0.42, a = i * PI / 5 + PI / 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const star = new T.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.05, bevelSegments: 1 });
    [[-3, 3.7, -10.3, '#ff5a4a'], [-1, 3.35, -10.3, '#ffd34a'], [1.5, 3.4, -10.3, '#ff5a4a'], [3.1, 3.6, -12.9, '#7ee0a0'], [-6.4, 3.85, -9.7, '#ffd34a'], [6.3, 3.85, -9.7, '#ff8a4a'], [-2.2, 4, 2.55, '#ffd34a'], [2.6, 4, 2.55, '#ff5a4a']].forEach(([x, y, z, c]) => { k.add(star, c, x, y, z); lampGlow.push(glow(c, 1.8, x, y, z + 0.2, fest[11])); }); k.mesh(lit, fest[11], false);
  }

  // October's pandal: a gate of cloth and bamboo covered in Chandannagar lights
  {
    const g = back.puja, k = new Kit(), l = new Kit(), W = '#f6eee0', R = '#c1142f', Y = '#f2b21c', L = [], z = -12;
    for (const s of [-1, 1]) {
      for (const [x, h, r] of [[3.4, 5.4, 0.42], [5.6, 4.6, 0.36], [7.8, 3.9, 0.32]]) { k.add(cyl(r, r * 1.1, h, 18), W, s * x, h / 2, z); for (let i = 0; i < h / 0.6; i++) k.add(ring(r * 1.04, 0.05, 18), i % 2 ? R : Y, s * x, 0.35 + i * 0.6, z, { r: [PI / 2, 0, 0] }); k.add(ball(r * 1.35, 14), Y, s * x, h + 0.2, z, { s: [1, 0.8, 1] }).add(new T.ConeGeometry(r * 0.7, 0.9, 12), R, s * x, h + 0.85, z); for (let i = 0; i < 40; i++) L.push({ p: [s * x + Math.sin(i * 0.55) * r * 1.12, 0.3 + i * h / 40, z + Math.abs(Math.cos(i * 0.55)) * r * 1.12 + 0.05], c: i % 2 ? '#ff4d4d' : '#ffd23a', f: i / 10, v: 0.9 }); }
      k.add(box(4.6, 3.2, 0.3), R, s * 5.7, 1.6, z - 0.2).add(box(4.7, 0.3, 0.5), Y, s * 5.7, 3.3, z - 0.15); for (let i = 0; i < 5; i++) k.add(cyl(0.34, 0.34, 0.1, 16), W, s * (4.2 + i * 0.75), 2.1, z, { r: [PI / 2, 0, 0], s: [1, 1, 1.5] });
      for (let i = 0; i < 26; i++) for (let j = 0; j < 9; j++) { const u = (i / 25 - 0.5) * 4.2, v = 0.5 + j * 0.3, q = Math.sin(u * 3 + s) * 0.5 + 0.5; if (Math.abs(v - 0.5 - q * 2.4) < 0.42) L.push({ p: [s * (5.7 + u), v, z + 0.02], c: ['#38d07a', '#3aa0ff', '#ff5fb8'][(i + j) % 3], f: i / 8 + j / 12, v: 0.6 }); }
    }
    k.add(ring(2.95, 0.34, 40, PI), W, 0, 3.4, z).add(ring(2.95, 0.12, 40, PI), R, 0, 3.4, z + 0.3).add(box(7.6, 0.4, 0.9), Y, 0, 6.5, z).add(box(5.4, 0.9, 0.8), W, 0, 7.1, z).add(box(5.7, 0.2, 0.95), R, 0, 7.6, z).add(ball(1.15, 22), Y, 0, 8, z, { s: [1, 1.1, 0.7] }).add(cyl(0.1, 0.24, 0.8, 10), R, 0, 9.5, z);
    const hall = tex(512, 600, (c, w, h) => { // inside: painted scallops, a chandelier, banana plants and a mangal ghat
      const r = c.createRadialGradient(w / 2, h * 0.52, 20, w / 2, h * 0.52, 420); r.addColorStop(0, '#ffdc8a'); r.addColorStop(0.35, '#f0882e'); r.addColorStop(0.75, '#a3182c'); r.addColorStop(1, '#4a0f24'); fill(c, r, 0, 0, w, h);
      for (let q = 0; q < 5; q++) { const R = 218 - q * 34; c.strokeStyle = ['#ffd23a', '#fff3d6', '#c1142f', '#ffd23a', '#fff3d6'][q]; c.lineWidth = 7; c.beginPath(); c.arc(w / 2, h * 0.6, R, PI, 0); c.stroke(); for (let i = 0; i <= 14 - q; i++) { const a = PI + i / (14 - q) * PI; dot(c, q % 2 ? '#ffd23a' : '#fff3d6', w / 2 + Math.cos(a) * (R - 15), h * 0.6 + Math.sin(a) * (R - 15), 9); } }
      fill(c, '#7a1022', 0, h * 0.86, w, h * 0.14); for (let i = 0; i < 13; i++) { dot(c, '#8a4a1c', 28 + i * 38, h * 0.9, 12, 6); dot(c, '#ffe9a0', 28 + i * 38, h * 0.875, 5, 11); }
      for (const s of [-1, 1]) { fill(c, '#6d8f3a', w / 2 + s * 196 - 6, h * 0.5, 12, h * 0.38); for (let i = 0; i < 6; i++) dot(c, i % 2 ? '#4c8a2b' : '#7db03e', w / 2 + s * 196 + Math.cos(i * 1.05) * 34, h * 0.5 + Math.sin(i * 1.05) * 24, 46, 12, i * 1.05); }
      dot(c, '#c98a2a', w / 2, h * 0.79, 46, 38); fill(c, '#c98a2a', w / 2 - 22, h * 0.7, 44, 26); fill(c, '#e8b04a', w / 2 - 32, h * 0.695, 64, 9); for (let i = 0; i < 5; i++) dot(c, '#3f8f2e', w / 2 + (i - 2) * 17, h * 0.665, 9, 25, (i - 2) * 0.35); dot(c, '#8a5a2c', w / 2, h * 0.625, 24, 27); dot(c, '#c1142f', w / 2, h * 0.79, 9, 13);
      c.strokeStyle = '#ffe9a0'; c.lineWidth = 3; c.beginPath(); c.moveTo(w / 2, 0); c.lineTo(w / 2, 90); c.stroke(); for (let q = 0; q < 3; q++) for (let i = 0; i <= 8 - q * 2; i++) dot(c, '#fff6d2', w / 2 + (i - (8 - q * 2) / 2) * 20, 100 + q * 22 + Math.abs(i - (8 - q * 2) / 2) * -4, 7);
    });
    { const m = new T.Mesh(new T.PlaneGeometry(5.6, 6.4), new T.MeshBasicMaterial({ map: hall, fog: false })); m.position.set(0, 3.1, z - 0.6); g.add(m); }
    for (let r = 0; r < 4; r++) for (let i = 0; i <= 44; i++) { const a = i / 44 * PI, R0 = 2.68 + r * 0.2; L.push({ p: [Math.cos(a) * R0, 3.4 + Math.sin(a) * R0, z + 0.42], c: ['#ffd23a', '#ff4d4d', '#fff2cf', '#3aa0ff'][r], f: i / 11 * (r % 2 ? 1 : -1), v: 0.8 }); }
    for (let i = 0; i < 26; i++) for (let j = 0; j < 9; j++) { const a = i / 25 * PI, R0 = 3.7 + j * 0.27; if (Math.sin(a) * R0 + 3.4 < 4.2) continue; L.push({ p: [Math.cos(a) * R0, 3.4 + Math.sin(a) * R0 * 0.95, z + 0.45], c: ['#ff5fb8', '#ffd23a', '#38d07a'][j % 3], f: j / 9 + (i % 2) * 0.5, v: 1.1 }); }
    k.mesh(paint, g, false); l.mesh(lit, g, false); leds(L, g); const kk = new Kit(), ll = new Kit(); [[-13.5, 5.4, 3, '#c98f6b', 2], [13.5, 5.4, 3, '#d3b27a', 4], [-19.5, 5.4, 2, '#8fae9f', 1], [19.5, 5.4, 2, '#b86f5e', 5]].forEach(([x, w, f, c, id]) => house(kk, ll, x, w, f, c, id, -12.4)); kk.mesh(paint, g, false); ll.mesh(lit, g, false);
    const D = []; for (const s of [-1, 1]) for (let i = 0; i < 22; i++) for (let j = 0; j < 16; j++) D.push({ p: [s * (10.9 + i * 0.25), 7.9 - j * 0.3 - (i % 3) * 0.1, -12.1], c: i % 4 ? '#ffc56a' : '#9fc4ff', f: j / 16 + (i % 5) / 5, v: 0.35 }); leds(D, g);
    pic(sign('শারদীয়া', '#c1142f', '#ffe27a', 4.6, 0.8), 4.6, 0.8, 0, 7.1, z + 0.46, 0, g, 0.5);
  }
  const gateLight = new T.PointLight('#ffb65a', 60, 16, 1.6); gateLight.position.set(0, 4.2, -9.6); back.puja.add(gateLight);

  // ---- traffic: yellow Ambassador taxis and a tram
  function ambassador() {
    const g = new T.Group(), k = new Kit(), m = new Kit(), Y = '#f7b400', D = '#1b1920';
    k.add(soft(4.1, 0.56, 1.56, 0.2), Y, 0, 0.68, 0).add(soft(1.3, 0.34, 1.28, 0.15), Y, -1.2, 0.98, 0).add(soft(1, 0.3, 1.32, 0.14), Y, 1.5, 0.95, 0).add(soft(2.05, 0.66, 1.34, 0.22), '#27313d', 0.18, 1.22, 0).add(soft(1.75, 0.2, 1.28, 0.09), Y, 0.2, 1.53, 0, { top: '#ffcf45' });
    for (const x of [-0.72, 0.28, 1.12]) k.add(box(0.1, 0.5, 1.36), Y, x, 1.24, 0); k.add(box(4, 0.1, 1.585), '#1d4e9e', 0, 0.76, 0).add(soft(0.46, 0.16, 0.2, 0.04), '#fff6d0', 0.1, 1.71, 0); for (const z of [-0.5, 0.5]) k.add(ball(0.14, 12), '#fff6dc', -2.02, 0.8, z);
    for (const x of [-1.98, 2]) m.add(soft(0.12, 0.13, 1.6, 0.05), '#d3d8de', x * 1.04, 0.44, 0); m.add(box(0.06, 0.26, 0.62), '#d3d8de', -2.05, 0.74, 0);
    for (const x of [-1.25, 1.3]) for (const z of [-0.7, 0.7]) { k.add(cyl(0.32, 0.32, 0.2, 16), D, x, 0.32, z, { r: [PI / 2, 0, 0] }); m.add(cyl(0.17, 0.17, 0.23, 12), '#d3d8de', x, 0.32, z, { r: [PI / 2, 0, 0] }); }
    k.mesh(paint, g, false); m.mesh(steel, g, false); for (const z of [-0.5, 0.5]) glow('#fff0c8', 1.1, -2.15, 0.8, z, g); g.position.y = -0.12; scene.add(g); return g;
  }
  const taxis = [ambassador(), ambassador(), ambassador()]; taxis[2].rotation.y = PI;
  const tramSide = on => tex(1024, 200, (g, w, h) => { if (on) fill(g, '#000', 0, 0, w, h); else { fill(g, '#f0e6cd', 0, 0, w, h); fill(g, '#a8252f', 0, 122, w, 78); fill(g, '#f2b21c', 0, 118, w, 7); fill(g, '#a8252f', 0, 0, w, 12); } for (let i = 0; i < 10; i++) { const x = 20 + i * 100, s = g.createLinearGradient(0, 24, 0, 110); s.addColorStop(0, '#fff0c6'); s.addColorStop(1, on ? '#c28a48' : '#d8ab6c'); fill(g, on ? '#000' : '#5a4030', x - 4, 20, 88, 94); fill(g, s, x, 24, 80, 86); for (const o of [22, 56]) if (hash(i * 3 + o) > 0.3) { const f = pick(['#33283c', '#4b3040', '#2c3548', '#5a3a34'], i + o); dot(g, f, x + o, 70, 11, 13); fill(g, f, x + o - 15, 84, 30, 26); } fill(g, on ? '#000' : '#5a4030', x + 38, 24, 3, 86); } if (!on) word(g, 'কলকাতা ট্রাম', w / 2, 172, 40, '#ffe9b0', 'Galada'); });
  const coach = new T.MeshStandardMaterial({ map: tramSide(false), emissiveMap: tramSide(true), emissive: '#ffffff', emissiveIntensity: 0.3, roughness: 0.55 }), tram = new T.Group();
  { const k = new Kit(); for (const s of [-1, 1]) { const x = s * 4.25; k.add(soft(8.1, 2.15, 1.9, 0.16), '#f0e6cd', x, 1.62, 0).add(soft(8.2, 0.34, 2, 0.14), '#8c8474', x, 2.82, 0).add(box(5.5, 0.3, 1.1), '#6f685c', x, 3.05, 0).add(box(7, 0.45, 1.6), '#221f26', x, 0.42, 0); const p = new T.Mesh(new T.PlaneGeometry(7.9, 1.95), coach); p.position.set(x, 1.64, 0.962); tram.add(p); } bar(k, '#2a2730', [3.2, 3.1, 0], [0.6, 4.9, 0], 0.05); k.mesh(paint, tram, false); for (const z of [-0.55, 0.55]) glow('#fff2cf', 1.4, -8.5, 1, z, tram); tram.position.set(60, -0.12, -5.4); scene.add(tram); const w = new Kit(); w.add(box(60, 0.02, 0.02), '#17151b', 0, 4.82, -5.4); w.mesh(paint, scene, false); }

  // ---- what stands behind the thela, seen from the road: three shutters. The middle one is the shop you are saving for.
  let won = false;
  const shutters = tex(1536, 400, (g, w, h) => { [['শ্রীগুরু মিষ্টান্ন', '#f2b21c', '#7d1020', '#6f8f86'], won ? ['ফুচকা ঘর', '#b3122d', '#ffd23a', 0] : ['', '#d9cdb4', '#b3122d', '#8a94a0'], ['নিউ টেলার্স', '#14418b', '#ffe9a8', '#8c7f74']].forEach(([s, bg, ink, sh], i) => { const x = i * 512; fill(g, '#5e4a40', x, 0, 512, h); if (sh) for (let y = 0; y < 16; y++) { fill(g, sh, x + 20, 122 + y * 18, 472, 15); fill(g, 'rgba(0,0,0,.28)', x + 20, 134 + y * 18, 472, 4); } else { const r = g.createLinearGradient(0, 122, 0, h); r.addColorStop(0, '#fff0c0'); r.addColorStop(1, '#f0a850'); fill(g, r, x + 20, 122, 472, h - 122); fill(g, '#b3122d', x + 20, 300, 472, 100); for (let j = 0; j < 40; j++) dot(g, '#d9962e', x + 60 + (j % 14) * 30, 290 - Math.floor(j / 14) * 24, 14); } fill(g, bg, x + 10, 10, 492, 104); g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(x + 18, 18, 476, 88); word(g, s, x + 256, 84, 62, ink, i === 1 ? 'Atma' : 'Galada', 0, 450); }); });
  const chawl = new T.Group(); scene.add(chawl); let shopFront, toLet;
  {
    const k = new Kit(), l = new Kit(), row = new T.Group(); // two storeys of balcony over the shops
    k.add(box(28, 9.5, 0.4), '#d6a873', 0, 4.75, 3.9).add(box(28, 0.6, 0.5), '#7d4a3e', 0, 0.3, 3.8).add(box(28, 0.18, 1.2), '#f0e4cb', 0, 3.5, 3.3).add(box(28, 0.09, 0.09), '#2f6b4a', 0, 4.46, 2.76); for (let i = 0; i < 120; i++) k.add(box(0.03, 0.88, 0.03), '#2f6b4a', -14 + i * 0.235, 4.03, 2.76); for (let i = -4; i <= 4; i++) k.add(box(0.16, 0.5, 0.8), '#f0e4cb', i * 3.2, 3.22, 3.4);
    for (let i = -4; i <= 4; i++) { const x = i * 2.9 + 0.7, on = hash(i + 9) > 0.35; k.add(box(1.5, 2.3, 0.12), '#f0e4cb', x, 5.05, 3.67); (on ? l : k).add(box(1.05, 2, 0.1), on ? '#ffcf8c' : '#232b3a', x, 5.05, 3.62); for (const s of [-1, 1]) k.add(box(0.5, 2, 0.05), '#2f6b4a', x + s * 0.72, 5.05, 3.5, { r: [0, s * 0.7, 0] }); }
    ['#d8402f', '#f3ede0', '#2f74bd', '#efb23a', '#f3ede0', '#cb4f7f'].forEach((c, i) => k.add(soft(0.44, 0.66 + (i % 3) * 0.16, 0.03, 0.012), c, -4.6 + i * 0.56, 4.1 - (i % 3) * 0.08, 2.66));
    k.mesh(paint, chawl, false); l.mesh(lit, chawl, false); shopFront = pic(shutters, 12.6, 3.28, 0, 1.76, 3.66, PI, chawl); toLet = pic(tex(512, 250, (g, w, h) => { fill(g, '#fbf6e6', 0, 0, w, h); g.strokeStyle = '#b3122d'; g.lineWidth = 12; g.strokeRect(8, 8, w - 16, h - 16); word(g, 'দোকান ভাড়া', w / 2, 100, 78, '#b3122d', 'Atma'); word(g, 'Shop to let', w / 2, 158, 42, '#14418b', '"Hind Siliguri"'); word(g, 'advance ₹1,00,000', w / 2, 212, 44, '#14418b', '"Hind Siliguri"'); }), 1.7, 0.83, -0.98, 2.02, 3.6, PI, chawl, 0.12);
  }
  const park = new T.Group(); scene.add(park); // behind you at Victoria and the pandal: railings and trees
  { const k = new Kit(); k.add(box(40, 0.45, 0.35), '#e4ddcb', 0, 0.22, 3.4).add(box(40, 0.07, 0.07), '#22252c', 0, 1.5, 3.4); for (let i = 0; i < 124; i++) k.add(box(0.035, 1.15, 0.035), '#22252c', -20 + i * 0.32, 1, 3.4); for (let i = 0; i < 12; i++) tree(k, -17 + i * 3.1, 7 + (i % 3) * 3.4, 1.15 + hash(i) * 0.5, '#2f6a3a', '#76a94c', 9); k.mesh(paint, park, false); const lawn = new T.Mesh(new T.PlaneGeometry(90, 40), new T.MeshStandardMaterial({ color: '#567f3c', roughness: 0.95 })); lawn.rotation.x = -PI / 2; lawn.position.set(0, -0.05, 24); park.add(lawn); }

  // ---- the thela
  const TOP = 0.93, thela = new T.Group(), canopy = new T.Group(), wheels = [], bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]); scene.add(thela); thela.add(canopy);
  const BOX = V(0, TOP, -0.27), BOWLAT = V(-0.325, TOP, 0.21), POTS = [V(0.055, TOP, 0.21), V(0.4, TOP, 0.21)], WATER = 0.262;
  const frontBoard = tex(1024, 236, (g, w, h) => {
    const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#c91830'); s.addColorStop(1, '#a00f26'); fill(g, s, 0, 0, w, h); g.strokeStyle = '#ffc62a'; g.lineWidth = 7; g.strokeRect(13, 13, w - 26, h - 26); g.lineWidth = 2.5; g.strokeRect(25, 25, w - 50, h - 50);
    for (const x of [96, w - 96]) { for (let i = 0; i < 9; i++) dot(g, i % 3 ? '#fff4d8' : '#ffc62a', x + Math.cos(i / 9 * PI * 2) * 30, h / 2 + Math.sin(i / 9 * PI * 2) * 30, 19, 9, i / 9 * PI * 2); dot(g, '#14418b', x, h / 2, 14); dot(g, '#ffc62a', x, h / 2, 6); }
    word(g, 'জিভে জল আনা ফুচকা', w / 2, h * 0.66, 88, '#ffd23a', 'Galada', '#5a0610', 760);
  });
  const nameTex = tex(1024, 250, (g, w, h) => { const s = g.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#ffd34a'); s.addColorStop(1, '#f7ae16'); fill(g, s, 0, 0, w, h); g.strokeStyle = '#14418b'; g.lineWidth = 12; g.strokeRect(12, 12, w - 24, h - 24); word(g, 'ফুচকা', w / 2, h * 0.75, 190, '#14418b', 'Atma', '#fff3cf'); });
  const stripes = tex(256, 64, (g, w, h) => { for (let i = 0; i < 8; i++) fill(g, i % 2 ? '#f8f0dc' : '#d62438', i * 32, 0, 32, h); }, [1.75, 1]);
  let plate = 8, theirs = 8;
  const slateTex = n => tex(256, 256, (g, w, h) => { fill(g, '#7a4a2a', 0, 0, w, h); fill(g, '#22262e', 16, 16, w - 32, h - 32); word(g, '২০ টাকায়', w / 2, 92, 46, '#ffd86a', '"Hind Siliguri"'); word(g, bn(n()) + 'টা', w / 2, 196, 96, '#fffdf2', 'Atma'); });
  const slate = slateTex(() => plate), rivalSlate = slateTex(() => theirs);
  {
    const k = new Kit(), m = new Kit(), B = '#14418b', Y = '#ffc629', R = '#b5121b';
    k.add(soft(2.16, 0.1, 1.22, 0.02), '#8a5733', 0, 0.84, 0); m.add(box(2.06, 0.016, 1.12), '#98a1a8', 0, TOP - 0.02, 0);
    for (const z of [-0.6, 0.6]) k.add(soft(2.2, 0.13, 0.05, 0.015), B, 0, 0.86, z).add(box(2.2, 0.022, 0.056), Y, 0, 0.9, z); for (const x of [-1.08, 1.08]) k.add(soft(0.05, 0.13, 1.2, 0.015), B, x, 0.86, 0).add(box(0.056, 0.022, 1.2), Y, x, 0.9, 0).add(box(0.03, 0.36, 1.12), B, x * 0.985, 0.62, 0);
    for (const z of [-0.42, 0.42]) k.add(soft(1.2, 0.055, 0.055, 0.02), '#9b6a3c', 1.45, 0.8, z); k.add(soft(0.05, 0.05, 0.9, 0.02), '#9b6a3c', 2, 0.8, 0);
    for (const x of [-0.72, 0.72]) for (const z of [-0.53, 0.53]) { const w = new Kit(), n = new Kit(), g = new T.Group(); w.add(ring(0.335, 0.03), '#17151a'); n.add(ring(0.3, 0.012), '#c9ced4').add(cyl(0.035, 0.035, 0.12, 10), '#c9ced4', 0, 0, 0, { r: [PI / 2, 0, 0] }); for (let i = 0; i < 9; i++) n.add(cyl(0.004, 0.004, 0.6, 4), '#dfe3e6', 0, 0, 0, { r: [0, 0, i / 9 * PI] }); w.mesh(paint, g); n.mesh(steel, g, false); g.position.set(x, 0.365, z); thela.add(g); wheels.push(g); }
    m.add(cyl(0.02, 0.02, 1.1, 8), '#6a6d75', -0.72, 0.365, 0, { r: [PI / 2, 0, 0] }).add(cyl(0.02, 0.02, 1.1, 8), '#6a6d75', 0.72, 0.365, 0, { r: [PI / 2, 0, 0] });
    for (const x of [-1.02, 1.02]) for (const z of [-0.56, 0.56]) k.add(cyl(0.024, 0.024, 2, 8), Y, x, 1.9, z); for (const z of [-0.56, 0.56]) k.add(cyl(0.018, 0.018, 2.1, 6), Y, 0, 2.86, z, { r: [0, 0, PI / 2] });
    // under the cart: the blue commercial gas cylinder, a stove and a water drum
    k.add(cyl(0.17, 0.17, 0.5, 18), '#1f56a5', 0.28, 0.36, 0.1).add(ball(0.17, 16), '#1f56a5', 0.28, 0.6, 0.1, { s: [1, 0.5, 1] }).add(cyl(0.06, 0.06, 0.09, 10), '#c9b06a', 0.28, 0.72, 0.1).add(ring(0.15, 0.018, 20), '#1f56a5', 0.28, 0.12, 0.1, { r: [PI / 2, 0, 0] }).add(cyl(0.2, 0.18, 0.44, 18), '#2f8fd8', -0.28, 0.3, 0.1).add(cyl(0.21, 0.21, 0.04, 18), '#f3f6f8', -0.28, 0.54, 0.1);
    // the ends of the counter: masala tins, gondhoraj limes, chillies, a stack of sal-leaf bowls and a cane basket of spare shells
    [['#b5331c', 0.76, -0.4], ['#5a3a22', 0.9, -0.4], ['#2f2a2c', 0.76, -0.25], ['#c98a2a', 0.9, -0.25]].forEach(([c, x, z]) => { m.add(cyl(0.058, 0.056, 0.1, 18), '#e3e7ea', x, TOP + 0.05, z); k.add(cyl(0.052, 0.052, 0.012, 16), c, x, TOP + 0.1, z).add(ball(0.03, 8), c, x, TOP + 0.102, z, { s: [1, 0.45, 1] }); });
    m.add(turn([[0.15, 0.04], [0.11, 0.008], [0.001, 0.008]], 26), '#eef1f3', 0.86, TOP, 0.02); for (let i = 0; i < 9; i++) k.add(ball(0.034, 10), i % 4 ? '#6f9f35' : '#93bd4a', 0.86 + (hash(i) - 0.5) * 0.14, TOP + 0.045 + (i > 5 ? 0.045 : 0), 0.02 + (hash(i + 0.3) - 0.5) * 0.14, { s: [1, 1.12, 1] }); for (let i = 0; i < 6; i++) k.add(cyl(0.004, 0.012, 0.12, 6), i % 3 ? '#3f8f2e' : '#c2281a', 0.8 + i * 0.022, TOP + 0.03, 0.16 + hash(i) * 0.03, { r: [PI / 2, 0, hash(i) * 0.8] });
    for (let i = 0; i < 11; i++) k.add(turn([[0.012, 0], [0.06, 0.012], [0.098, 0.058], [0.102, 0.058]], 16), i % 2 ? '#93a04c' : '#828f40', 0.86, TOP + 0.004 + i * 0.014, 0.4, { r: [0, i * 0.7, 0], top: '#c3cc7a' });
    for (let i = 0; i < 5; i++) k.add(ring(0.2 - i * 0.004, 0.018, 26), i % 2 ? '#c99a56' : '#a9793a', -0.84, TOP + 0.02 + i * 0.032, -0.16, { r: [PI / 2, 0, 0] }); k.add(cyl(0.185, 0.17, 0.02, 20), '#b98a48', -0.84, TOP + 0.012, -0.16);
    // glass box: a steel frame and thin glass
    const w = 0.92, h = 0.33, d = 0.4, F = '#dfe4e8'; for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) m.add(box(0.014, h, 0.014), F, BOX.x + x, TOP + h / 2, BOX.z + z); for (const y of [0.008, h]) { for (const z of [-d / 2, d / 2]) m.add(box(w, 0.014, 0.014), F, BOX.x, TOP + y, BOX.z + z); for (const x of [-w / 2, w / 2]) m.add(box(0.014, 0.014, d), F, BOX.x + x, TOP + y, BOX.z); } m.add(box(w, 0.008, d), '#b9c0c6', BOX.x, TOP + 0.004, BOX.z);
    const glass = new T.MeshStandardMaterial({ color: '#e6f3f8', transparent: true, opacity: 0.13, roughness: 0.06, metalness: 0.2, envMapIntensity: 1.8, side: T.DoubleSide, depthWrite: false }), pane = new Kit(); pane.add(box(w, h, 0.004), '#fff', BOX.x, TOP + h / 2, BOX.z - d / 2).add(box(0.004, h, d), '#fff', BOX.x - w / 2, TOP + h / 2, BOX.z).add(box(0.004, h, d), '#fff', BOX.x + w / 2, TOP + h / 2, BOX.z); const pm = pane.mesh(glass, thela, false); pm.renderOrder = 3; pm.receiveShadow = false;
    // the mash bowl
    m.add(turn([[0.001, 0.012], [0.12, 0.014], [0.165, 0.055], [0.186, 0.105], [0.198, 0.108], [0.178, 0.05], [0.13, 0.002], [0.001, 0.001]], 40), '#e6eaed', BOWLAT.x, TOP, BOWLAT.z);
    k.mesh(paint, thela); m.mesh(steel, thela);
    const c = new Kit(); c.add(cyl(0.004, 0.004, 0.34, 4), '#1d1a22', 0.92, 2.42, -0.72).add(ball(0.05, 10), '#f4e04a', 0.92, 2.33, -0.72, { s: [1, 1.2, 1] }); for (let i = 0; i < 6; i++) c.add(cyl(0.004, 0.013, 0.13, 6), i === 5 ? '#c2281a' : '#3f8f2e', 0.92 + (i % 2 ? 0.045 : -0.045), 2.25 - i * 0.028, -0.72, { r: [0, 0, i % 2 ? 1.2 : -1.2] }); // lime and chillies against the evil eye
    for (let i = 0; i <= 64; i++) c.add(ball(0.034, 7), i % 4 ? '#ff8f12' : '#ffc62e', -1.08 + i * 2.16 / 64, 2.86 - Math.sin(i / 16 % 1 * PI) * 0.14, -0.87);
    c.add(soft(1.5, 0.42, 0.05, 0.015), B, 0, 3.13, -0.8).mesh(paint, canopy);
    pic(nameTex, 1.44, 0.352, 0, 3.13, -0.829, PI, canopy, 0.12); pic(frontBoard, 2.1, 0.44, 0, 0.6, -0.602, PI, thela); pic(slate, 0.3, 0.3, 0.86, 1.1, -0.585, PI, thela);
    const back2 = new T.Mesh(box(0.31, 0.31, 0.02), paint.clone()); back2.material.vertexColors = false; back2.material.color.set('#5d3a22'); back2.position.set(0.86, 1.1, -0.573); thela.add(back2);
    const roof = new T.PlaneGeometry(2.62, 1.75, 24, 14), P = roof.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setZ(i, 0.09 * Math.cos(x * 3.1) * Math.cos(y * 1.6) - y * 0.1 + Math.sin(x * 9 + y * 5) * 0.008); } roof.computeVertexNormals();
    const cloth = new T.MeshStandardMaterial({ map: stripes, side: T.DoubleSide, roughness: 0.8 }), rm = new T.Mesh(roof, cloth); rm.rotation.x = -PI / 2; rm.position.set(0, 2.9, 0); rm.castShadow = rm.receiveShadow = true; canopy.add(rm);
    const f = new Kit(), sc = new T.Shape(); sc.moveTo(-0.0936, 0); sc.lineTo(-0.0936, -0.12); sc.absarc(0, -0.12, 0.0936, PI, 0, false); sc.lineTo(0.0936, 0); const one = new T.ShapeGeometry(sc, 10);
    for (let i = 0; i < 14; i++) for (const [z, y] of [[-0.876, 2.82], [0.876, 2.99]]) f.add(one, i % 2 ? '#f8f0dc' : '#d62438', -1.31 + (i + 0.5) * 0.1872, y, z); const fm = paint.clone(); fm.side = T.DoubleSide; f.mesh(fm, canopy);
  }
  // yesterday's paper under the pots, with a few wet rings
  { const p = pic(tex(640, 420, (g, w, h) => { fill(g, '#e9e4d4', 0, 0, w, h); word(g, 'সান্ধ্য কলকাতা', 176, 58, 46, '#2b2830', 'Galada'); fill(g, '#2b2830', 20, 74, w - 40, 4); word(g, 'গ্যাসের দাম আবার বাড়ল', 160, 112, 24, '#2b2830', '"Hind Siliguri"'); for (let c = 0; c < 5; c++) for (let i = 0; i < 25; i++) if (!(c === 0 && i < 3)) fill(g, 'rgba(43,40,48,.45)', 22 + c * 121, 96 + i * 12.5, 104 - (i * 7 + c * 13) % 34, 4); fill(g, '#a39d8f', 386, 110, 226, 120); for (const [x, y, r] of [[210, 250, 74], [410, 320, 66], [520, 90, 40]]) { g.strokeStyle = 'rgba(120,96,40,.2)'; g.lineWidth = 9; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); } for (let i = 0; i < 9; i++) dot(g, 'rgba(120,110,40,.16)', hash(i) * w, hash(i + 0.5) * h, 14 + hash(i * 2) * 30); }), 1.12, 0.62, 0.03, TOP - 0.008, 0.255, 0, thela); p.rotation.set(-PI / 2, 0, 0.05); }
  // the QR stand and its talking box, once you own them
  const qr = new T.Group(); thela.add(qr);
  { const k = new Kit(); k.add(soft(0.19, 0.25, 0.014, 0.006), '#f7f9fb', -0.66, TOP + 0.15, 0.36, { r: [-0.25, 0, 0] }).add(soft(0.12, 0.09, 0.09, 0.02), '#2a6fd6', -0.84, TOP + 0.045, 0.38).add(ball(0.012, 8), '#55e08a', -0.84, TOP + 0.075, 0.426); k.mesh(paint, qr); const p = pic(tex(128, 168, (g, w, h) => { fill(g, '#fff', 0, 0, w, h); for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) { const c = (a, b) => x >= a && x < a + 7 && y >= b && y < b + 7, e = c(0, 0) || c(14, 0) || c(0, 14), u = x % 14, v = y % 14; if (e ? u === 0 || u === 6 || v === 0 || v === 6 || u > 1 && u < 5 && v > 1 && v < 5 : hash(x * 23 + y) > 0.5) fill(g, '#14418b', 12 + x * 5, 12 + y * 5, 5, 5); } word(g, 'UPI', w / 2, 150, 30, '#b3122d', '"Hind Siliguri"'); }), 0.17, 0.223, -0.66, TOP + 0.152, 0.369, 0, qr); p.rotation.x = -0.25; }
  // big umbrella over the customers
  const tarp = new T.Group(); thela.add(tarp);
  { const k = new Kit(), R = 1.55, seg = 12, wedge = new T.ConeGeometry(R, 0.5, seg, 1, true, 0, PI * 2 / seg); for (let i = 0; i < seg; i++) k.add(wedge, ['#14418b', '#ffc629', '#c1142f', '#f8f0dc'][i % 4], 0, 0, 0, { r: [0, i / seg * PI * 2, 0] }); const m = paint.clone(); m.side = T.DoubleSide; k.mesh(m, tarp); const p = new Kit(); p.add(cyl(0.022, 0.022, 2.7, 8), '#e6ebf0', 0, -1.2, 0); p.mesh(steel, tarp); tarp.position.set(1.3, 2.75, -1.75); tarp.rotation.z = -0.05; }
  // the bulb, and a candle for the power cut
  const lamp = new T.Group(); lamp.position.set(-0.3, 2.8, -0.42); thela.add(lamp);
  { const k = new Kit(); k.add(cyl(0.006, 0.006, 0.36, 5), '#1d1a22', 0, -0.18, 0).add(cyl(0.03, 0.03, 0.07, 10), '#33303a', 0, -0.38, 0); k.mesh(paint, lamp); }
  const glass = new T.Mesh(ball(0.06, 16), new T.MeshBasicMaterial({ color: '#fff0c4', toneMapped: false })); glass.position.y = -0.46; lamp.add(glass); bulb.position.y = -0.5; lamp.add(bulb); fillIn.position.set(0, 1.75, 0.5); thela.add(fillIn); const bulbGlow = glow('#ffb55a', 1.1, 0, -0.46, 0, lamp);
  const candle = new T.Group(), flame = new T.PointLight('#ff9a3c', 0, 6, 1.2); candle.position.set(0.66, TOP, 0.0); thela.add(candle); flame.position.set(-0.3, 0.75, 0.1); candle.add(flame); const flameGlow = glow('#ffb04a', 0.5, 0, 0.17, 0, candle);
  { const k = new Kit(); k.add(cyl(0.018, 0.02, 0.12, 10), '#f7f1e2', 0, 0.06, 0); k.mesh(paint, candle); const l = new Kit(); l.add(ball(0.013, 8), '#ffd98a', 0, 0.145, 0, { s: [1, 2, 1] }); l.mesh(new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), candle, false); }

  // ---- aloo makha: mashed potato with chana, chilli and coriander. It sinks as you use it.
  const mashed = new T.Group(); mashed.position.set(BOWLAT.x, TOP + 0.03, BOWLAT.z); thela.add(mashed);
  { const k = new Kit(), g = new T.SphereGeometry(0.163, 30, 14, 0, PI * 2, 0, PI / 2), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), n = 1 + 0.07 * Math.sin(x * 60 + z * 30) * Math.cos(z * 55 - y * 40) + 0.03 * Math.sin(x * 130 + y * 90); P.setXYZ(i, x * n, y * n * 0.72, z * n); } g.computeVertexNormals(); k.add(g, '#b98230', 0, 0, 0, { top: '#e6b95c' });
    for (let i = 0; i < 90; i++) { const a = hash(i) * PI * 2, e = Math.acos(hash(i * 3) * 0.92), r = 0.168, x = Math.cos(a) * Math.sin(e) * r, z = Math.sin(a) * Math.sin(e) * r, y = Math.cos(e) * r * 0.73, q = i % 5; k.add(q === 0 ? ball(0.014, 7) : box(0.016, 0.004, 0.009), ['#8a5a2a', '#3f8f2e', '#5aa83a', '#c2281a', '#4c9a2c'][q], x, y, z, { r: q ? [hash(i) * 0.6, hash(i * 7) * 3, hash(i * 5) * 0.6] : [0, 0, 0] }); } k.mesh(paint, mashed); }
  const masher = new T.Group(); thela.add(masher); { const m = new Kit(), k = new Kit(); m.add(cyl(0.011, 0.011, 0.3, 8), '#dfe4e8', 0, 0.19, 0).add(cyl(0.055, 0.055, 0.014, 20), '#dfe4e8', 0, 0.035, 0); k.add(cyl(0.02, 0.024, 0.14, 10), '#7a4a26', 0, 0.38, 0); m.mesh(steel, masher); k.mesh(paint, masher); }

  // ---- the pots: tok jol in the red-cloth matka, mishti jol in the yellow one
  const water = (a, b) => ({ t: { value: 0 }, R: { value: 0.12 }, lit: { value: 1 }, a: { value: new T.Color(a) }, b: { value: new T.Color(b) }, rip: { value: new T.Vector4(0, 0, 9, 0) } });
  const pots = [['#7d8a3a', '#2f2c12', '#c1142f', '#ef4b5e'], ['#a8662a', '#3a1a0a', '#f0a81c', '#ffd35e']].map(([a, b, cloth, hi], i) => {
    const g = new T.Group(), k = new Kit(), u = water(a, b); g.position.copy(POTS[i]); g.scale.setScalar(i ? 0.84 : 0.9);
    k.add(turn([[0.001, 0.002], [0.09, 0.004], [0.15, 0.05], [0.178, 0.12], [0.166, 0.2], [0.13, 0.245], [0.133, 0.275], [0.15, 0.29], [0.148, 0.3], [0.13, 0.298], [0.12, 0.28], [0.118, 0.24]], 44), '#b4643a', 0, 0, 0, { top: '#cf8252' });
    const wrap = turn([[0.13, 0.012], [0.168, 0.06], [0.19, 0.12], [0.182, 0.175], [0.16, 0.208], [0.15, 0.2]], 60), P = wrap.attributes.position; for (let j = 0; j < P.count; j++) { const x = P.getX(j), z = P.getZ(j), an = Math.atan2(z, x), n = 1 + 0.022 * Math.sin(an * 14 + P.getY(j) * 40) + 0.012 * Math.sin(an * 31); P.setX(j, x * n); P.setZ(j, z * n); } wrap.computeVertexNormals(); k.add(wrap, cloth, 0, 0, 0, { top: hi });
    for (const s of [-1, 1]) k.add(ball(0.03, 10), cloth, s * 0.03, 0.17, 0.176, { s: [1.3, 0.8, 0.8], top: hi }).add(new T.ConeGeometry(0.03, 0.1, 8), cloth, s * 0.035, 0.115, 0.185, { r: [0.1, 0, s * 0.35], top: hi }); k.add(ball(0.022, 9), hi, 0, 0.172, 0.186);
    const mat = paint.clone(); mat.side = T.DoubleSide; k.mesh(mat, g);
    const m = new T.Mesh(new T.CircleGeometry(0.12, 40), new T.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 p; uniform float t, R, lit; uniform vec3 a, b; uniform vec4 rip;
        float h(vec2 q){ return fract(sin(dot(q, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 q){ vec2 i = floor(q), f = fract(q); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main(){ float r = length(p) / R, d = length(p - rip.xy), wave = sin(d * 170. - rip.z * 26.) * exp(-rip.z * 2.4) * exp(-d * 10.); vec2 q = p + wave * .006;
          float w = n(q * 30. + t * .3) * .6 + n(q * 70. - t * .4) * .4; vec3 c = mix(b, a, w * .8 + .1);
          for (int k = 0; k < 2; k++) { vec2 g = q * (k == 0 ? 78. : 130.) + vec2(t * .12, -t * .08) + float(k) * 5.; vec2 i = floor(g); float x = h(i); vec2 o = i + .5 + .3 * vec2(h(i + 3.) - .5, h(i + 9.) - .5); if (x > .62) c = mix(c, x > .86 ? vec3(.62, .12, .05) : vec3(.18, .42, .08), smoothstep(.3, .16, length(g - o)) * .85); }
          c += wave * .3 + vec3(1., .85, .6) * smoothstep(.6, .92, n(q * 11. + vec2(t * .2, 0.))) * .28; c *= mix(1., .45, smoothstep(.72, 1., r)) * lit; gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` })); m.rotation.x = -PI / 2; m.position.y = WATER; g.add(m); thela.add(g);
    const halo = new T.Mesh(ring(0.158, 0.009, 40), new T.MeshBasicMaterial({ color: i ? '#ffd23a' : '#ff5a5a', transparent: true, opacity: 0.9, toneMapped: false })); halo.rotation.x = PI / 2; halo.position.y = 0.3; g.add(halo);
    return { g, u, halo };
  });

  // ---- puchkas: one shell drawn many times, and the aloo that goes in it
  const crust = tex(128, 64, (g, w, h) => { fill(g, '#fff', 0, 0, w, h); for (let i = 0; i < 260; i++) { const k = 150 + Math.round(hash(i) * 105); g.globalAlpha = 0.5; dot(g, `rgb(${k},${k - 8},${k - 18})`, hash(i + 0.2) * w, hash(i + 0.6) * h, 1.5 + hash(i + 0.8) * 5, 1 + hash(i + 0.1) * 3); } g.globalAlpha = 1; });
  const NS = 230, shellGeo = new T.SphereGeometry(0.041, 15, 11); { const P = shellGeo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = 1 + 0.045 * Math.sin(x * 150 + y * 60) * Math.cos(z * 140 - y * 50); P.setXYZ(i, x * k, y * k * 0.93, z * k); } shellGeo.computeVertexNormals(); }
  const shells = new T.InstancedMesh(shellGeo, new T.MeshStandardMaterial({ map: crust, bumpMap: crust, bumpScale: 1.2, roughness: 0.42 }), NS); shells.setColorAt(0, new T.Color()); shells.castShadow = shells.receiveShadow = true; shells.frustumCulled = false; scene.add(shells);
  const fills = new T.InstancedMesh(new T.SphereGeometry(0.026, 9, 6), new T.MeshStandardMaterial({ color: '#dba744', roughness: 0.8 }), 24); fills.frustumCulled = false; scene.add(fills);
  const HEAP = []; for (let l = 0; l < 4; l++) { const nx = 11 - l, nz = 4 - (l > 1 ? 1 : 0) - (l > 2 ? 1 : 0); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const q = l * 97 + i * 13 + j; HEAP.push([BOX.x + (i - (nx - 1) / 2) * 0.08 + (hash(q) - 0.5) * 0.02, TOP + 0.05 + l * 0.062 + hash(q + 1) * 0.012, BOX.z + (j - (nz - 1) / 2) * 0.086 + (hash(q + 2) - 0.5) * 0.02]); } }
  const SPARE = []; for (let i = 0; i < 46; i++) { const l = i < 22 ? 0 : i < 37 ? 1 : 2, a = i * 2.4, r = [0.15, 0.11, 0.06][l] * Math.sqrt(hash(i) * 0.8 + 0.2); SPARE.push([-0.84 + Math.cos(a) * r, TOP + 0.09 + l * 0.055 + hash(i * 3) * 0.02, -0.16 + Math.sin(a) * r]); }
  let flights = [];

  // Shibu-da's stall across the road, with his own slate
  const rivalAt = new T.Group(); rivalAt.position.set(5.6, 0, -8.75); scene.add(rivalAt);
  { const k = new Kit(); k.add(cyl(0.34, 0.27, 0.72, 16), '#b98a48', 0, 0.36, 0); for (let i = 0; i < 6; i++) k.add(ring(0.31 + i * 0.006, 0.014, 18), '#8f6530', 0, 0.08 + i * 0.12, 0, { r: [PI / 2, 0, 0] }); k.add(cyl(0.52, 0.48, 0.07, 22), '#a9793a', 0, 0.75, 0); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 0.4 * Math.sqrt(1 - i / 46); k.add(ball(0.05, 7), '#d9962e', Math.cos(a) * r, 0.83 + i / 46 * 0.3, Math.sin(a) * r, { top: '#f0c063' }); } k.add(cyl(0.13, 0.1, 0.22, 14), '#c1142f', 0.36, 0.9, 0.2); k.mesh(paint, rivalAt, false); pic(rivalSlate, 0.5, 0.5, -0.05, 0.42, 0.42, 0, rivalAt, 0.25); }

  // ---- people: one body drawn many times. The walk, the arms and the mood happen in the shader.
  const SKIN = 1, SHIRT = 2, LOWER = 3, HAIR = 4, EXTRA = 5, bit = p => 1 << p - 9; // parts from 9 up are optional
  const LONG = 10, BEARD = 11, SPECS = 12, BAG = 13, SAREE = 14, CAP = 15, GAMCHA = 16, LEAFBOWL = 17, UMBRELLA = 18, OPEN = 19, CHEEKS = 20, SHAWL = 21, BINDI = 22;
  fine = 3;
  const body = (() => {
    const k = new Kit(), W = '#fff', p = (part, tone, o = {}) => ({ part, tone, ...o });
    k.add(soft(0.38, 0.5, 0.235, 0.085), W, 0, 0.9, 0, p(0, SHIRT)).add(cyl(0.055, 0.065, 0.12, 10), '#e4dcd8', 0, 1.17, 0, p(0, SKIN));
    k.add(ball(0.168, 22), W, 0, 1.365, 0, p(1, SKIN, { s: [0.95, 1.1, 0.97] })).add(ball(0.023, 8), '#f0dcd4', 0, 1.352, 0.163, p(1, SKIN)); for (const s of [-1, 1]) { k.add(ball(0.034, 8), '#ecd6cc', s * 0.16, 1.355, 0, p(1, SKIN, { s: [0.6, 1.1, 1] })).add(ball(0.022, 10), '#161014', s * 0.062, 1.392, 0.147, p(1, 0, { s: [1, 1.35, 0.6] })).add(ball(0.006, 6), '#ffffff', s * 0.062 + 0.007, 1.402, 0.162, p(1, 0)); k.add(soft(0.062, 0.015, 0.018, 0.006), W, s * 0.063, 1.442, 0.146, p(s < 0 ? 2 : 3, HAIR)); }
    k.add(ring(0.042, 0.009, 12, PI), '#6b2320', 0, 1.292, 0.148, p(4, 0, { r: [0.15, 0, PI] }));
    for (const s of [-1, 1]) {
      const L = s < 0 ? 5 : 6, A = s < 0 ? 7 : 8; k.add(soft(0.155, 0.38, 0.175, 0.05), W, s * 0.092, 0.52, 0, p(L, LOWER)).add(soft(0.14, 0.34, 0.155, 0.045), W, s * 0.092, 0.22, 0, p(L, LOWER)).add(soft(0.13, 0.08, 0.25, 0.035), '#241c20', s * 0.092, 0.04, 0.035, p(L, 0));
      k.add(soft(0.115, 0.28, 0.125, 0.05), W, s * 0.236, 1.0, 0, p(A, SHIRT)).add(soft(0.085, 0.26, 0.09, 0.04), W, s * 0.236, 0.76, 0, p(A, SKIN)).add(ball(0.05, 8), W, s * 0.236, 0.625, 0, p(A, SKIN));
    }
    const cap = new T.SphereGeometry(0.178, 20, 9, 0, PI * 2, 0, PI * 0.53); k.add(cap, W, 0, 1.385, -0.012, p(9, HAIR, { r: [-0.52, 0, 0], s: [0.97, 1.1, 1] })).add(cap, W, 0, 1.36, -0.026, p(9, HAIR, { r: [-1.05, 0, 0], s: [0.96, 1, 1.02] }));
    k.add(soft(0.27, 0.42, 0.09, 0.045), W, 0, 1.2, -0.135, p(LONG, HAIR)).add(ball(0.075, 10), W, 0, 1.49, -0.17, p(LONG, HAIR));
    for (const s of [-1, 1]) k.add(ball(0.036, 8), W, s * 0.03, 1.318, 0.158, p(BEARD, HAIR, { s: [1.15, 0.42, 0.5], r: [0, 0, s * -0.25] })).add(ring(0.04, 0.005, 14), '#1c1820', s * 0.062, 1.392, 0.164, p(SPECS, 0)); k.add(box(0.03, 0.006, 0.006), '#1c1820', 0, 1.396, 0.168, p(SPECS, 0));
    k.add(soft(0.3, 0.42, 0.17, 0.06), W, 0, 0.95, -0.2, p(BAG, EXTRA)).add(soft(0.22, 0.16, 0.05, 0.02), '#cfcfcf', 0, 0.88, -0.3, p(BAG, EXTRA)); for (const s of [-1, 1]) k.add(soft(0.05, 0.36, 0.03, 0.012), '#d6d6d6', s * 0.115, 1.0, 0.118, p(BAG, EXTRA));
    k.add(cyl(0.165, 0.245, 0.66, 18), W, 0, 0.4, 0, p(SAREE, LOWER, { s: [1, 1, 0.86] })).add(soft(0.16, 0.6, 0.262, 0.03), W, 0.03, 0.95, 0.004, p(SAREE, EXTRA, { r: [0, 0, 0.55] })).add(cyl(0.249, 0.252, 0.05, 18), '#fff', 0, 0.1, 0, p(SAREE, EXTRA, { s: [1, 1, 0.86] })); k.add(ball(0.015, 8), '#c2182b', 0, 1.452, 0.163, p(BINDI, 0));
    // the monkey cap: Kolkata's answer to 14 degrees
    { const gap = 0.72, q = { s: [0.99, 1.12, 1.02] }; k.add(new T.SphereGeometry(0.184, 20, 6, 0, PI * 2, 0, 0.98), W, 0, 1.367, -0.004, p(CAP, EXTRA, q)).add(new T.SphereGeometry(0.184, 24, 6, PI / 2 + gap, PI * 2 - gap * 2, 0.9, 1.35), W, 0, 1.367, -0.004, p(CAP, EXTRA, q)).add(new T.SphereGeometry(0.184, 20, 5, 0, PI * 2, 2.2, 0.7), W, 0, 1.367, 0, p(CAP, EXTRA, q)).add(cyl(0.12, 0.15, 0.13, 16), W, 0, 1.15, 0, p(CAP, EXTRA)).add(ball(0.045, 9), '#f2ead8', 0, 1.59, -0.02, p(CAP, 0)).add(new T.TorusGeometry(0.168, 0.012, 6, 20), '#f2ead8', 0, 1.455, 0, p(CAP, 0, { r: [PI / 2 + 0.12, 0, 0] })); }
    // the vendor's red-checked gamcha over one shoulder
    for (let i = 0; i < 5; i++) for (const z of [0.128, -0.128]) k.add(box(0.12, 0.088, 0.018), i % 2 ? '#f7efe2' : '#fff', 0.115, 0.79 + i * 0.086, z, p(GAMCHA, i % 2 ? 0 : EXTRA)); k.add(soft(0.13, 0.03, 0.28, 0.012), W, 0.115, 1.17, 0, p(GAMCHA, EXTRA));
    // a sal-leaf bowl in the left hand
    k.add(turn([[0.002, -0.002], [0.055, 0.008], [0.092, 0.046], [0.096, 0.05], [0.09, 0.05], [0.05, 0.014], [0.002, 0.004]], 9), '#7c8a3e', -0.2, 0.6, 0.075, p(LEAFBOWL, 0, { r: [-1.16, 0, 0.1], top: '#a3ad58' }));
    k.add(new T.ConeGeometry(0.46, 0.17, 9, 1, true), W, -0.12, 1.93, 0.02, p(UMBRELLA, EXTRA)).add(new T.ConeGeometry(0.455, 0.15, 9, 1, true), '#777', -0.12, 1.93, 0.02, p(UMBRELLA, EXTRA)).add(cyl(0.01, 0.01, 0.85, 6), '#3a3640', -0.12, 1.58, 0.1, p(UMBRELLA, 0));
    k.add(ball(0.05, 16), '#4a0f14', 0, 1.282, 0.143, p(OPEN, 0, { s: [0.95, 1.12, 0.5] })).add(ball(0.032, 10), '#e0707a', 0, 1.262, 0.158, p(OPEN, 0, { s: [1, 0.6, 0.45] })).add(soft(0.056, 0.014, 0.012, 0.004), '#fffaf0', 0, 1.318, 0.158, p(OPEN, 0));
    for (const s of [-1, 1]) k.add(ball(0.066, 12), W, s * 0.088, 1.31, 0.1, p(CHEEKS, SKIN, { s: [1, 0.95, 0.85] }));
    k.add(soft(0.47, 0.36, 0.31, 0.13), W, 0, 1.0, 0, p(SHAWL, EXTRA)).add(soft(0.12, 0.5, 0.05, 0.02), W, 0.1, 0.86, 0.15, p(SHAWL, EXTRA, { r: [0, 0, 0.1] }));
    return k.geo(true);
  })();
  const MAX = 48, folkGeo = new T.InstancedBufferGeometry(), I = {};
  for (const k in body.attributes) folkGeo.setAttribute(k, body.attributes[k]);
  for (const [n, z] of [['iPos', 4], ['iAct', 4], ['iBits', 2], ['iSkin', 3], ['iTop', 3], ['iLow', 3], ['iHair', 3], ['iAcc', 3]]) { I[n] = new T.InstancedBufferAttribute(new Float32Array(MAX * z), z).setUsage(T.DynamicDrawUsage); folkGeo.setAttribute(n, I[n]); }
  const folkMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, side: T.DoubleSide });
  folkMat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float part, tone; attribute vec4 iPos, iAct; attribute vec2 iBits; attribute vec3 iSkin, iTop, iLow, iHair, iAcc;
      bool has(float q){ return mod(floor(iBits.x / exp2(q - 9.) + .001), 2.) > .5; }
      vec2 swing(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(v.x * c + v.y * s, v.y * c - v.x * s); } // y,z: positive swings forward
      vec3 pos, nor; void joint(float y, float a){ pos.yz = swing(pos.yz - vec2(y, 0.), a) + vec2(y, 0.); nor.yz = swing(nor.yz, a); }`)
      .replace('#include <color_vertex>', 'vColor = color * (tone < .5 ? vec3(1.) : tone < 1.5 ? iSkin : tone < 2.5 ? iTop : tone < 3.5 ? iLow : tone < 4.5 ? iHair : iAcc);')
      .replace('#include <beginnormal_vertex>', `// iAct: step, walking 0..1, arm (0 down, 1 eating, 2 waving), mood -1..1
        pos = position; nor = normal; float P = part, ph = iAct.x, wk = iAct.y, arm = iAct.z, mood = iAct.w, sd = (P == 5. || P == 7. || P == 17.) ? -1. : 1., st = sin(ph) * sd;
        float show = P < 8.5 ? 1. : has(P) ? 1. : 0.; bool saree = has(14.), brolly = has(18.);
        if (P == 4. && (has(19.) || has(20.))) show = has(19.) ? 0. : 1.;
        if (P == 20.) pos.y += sin(ph * 5.) * .008;
        if (P == 2. || P == 3.) { float s = P == 2. ? -1. : 1., a = -s * min(mood, 0.) * .55; vec2 c = vec2(s * .063, 1.442 + mood * .008); pos.xy = mat2(cos(a), -sin(a), sin(a), cos(a)) * (pos.xy - c) + c; }
        if (P == 4.) { pos.y = 1.292 + (pos.y - 1.292) * (abs(mood) < .12 ? .12 : mood) - min(mood, 0.) * -.03; if (has(20.)) pos.x *= .55 + .25 * sin(ph * 5.); }
        if (P == 5. || P == 6.) { if (saree) show = pos.y < .1 ? 1. : 0.; if (pos.y < .37) joint(.37, -wk * .8 * max(0., sin(ph * 1. + (sd > 0. ? 0. : 3.14159) - 1.2))); joint(.68, st * .62 * wk); }
        if (P == 14. && pos.y < .7) pos.z += (.7 - pos.y) * wk * .16 * sin(ph) * sign(pos.x);
        if (P == 7. || P == 8. || P == 17.) { bool left = P != 8.; float up = left ? (brolly ? .9 : has(17.) ? .46 : 0.) : min(arm, 1.) * (2. - max(arm, 1.)), wv = left ? 0. : max(0., arm - 1.);
          if (P == 17. && brolly) show = 0.;
          float el = .22 + up * (left ? 1.5 : 1.65) + wv * (.5 + sin(ph * 3.) * .35), sh = -st * .5 * wk * (1. - up) + up * .62 + wv * 2.35; if (pos.y < .87) joint(.87, el); joint(1.1, sh); if (P == 8.) pos.x -= up * .1; else if (has(17.) && !brolly) pos.x += .07; }
        if (P > .5 && P < 4.5 || P > 8.5 && P < 12.5 || P == 15. || P == 19. || P == 20. || P == 22.) pos.yz = swing(pos.yz - vec2(1.18, 0.), sin(ph * .7) * .03 + wk * .04 - (has(19.) ? .1 : 0.)) + vec2(1.18, 0.);
        pos.y += (P == 5. || P == 6. || P == 14.) ? 0. : abs(cos(ph)) * .028 * wk + sin(ph * .5) * .004; pos *= show * iBits.y;
        { float c = cos(iPos.w), s = sin(iPos.w); pos.xz = vec2(pos.x * c + pos.z * s, pos.z * c - pos.x * s); nor.xz = vec2(nor.x * c + nor.z * s, nor.z * c - nor.x * s); }
        vec3 objectNormal = nor;`).replace('#include <begin_vertex>', 'vec3 transformed = pos + iPos.xyz;');
  };
  const folk = new T.Mesh(folkGeo, folkMat); folk.frustumCulled = false; folk.receiveShadow = false; scene.add(folk);
  const feet = new T.InstancedMesh(new T.PlaneGeometry(0.75, 0.6).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: soften, color: '#0a0610', transparent: true, opacity: 0.62, depthWrite: false }), MAX); feet.frustumCulled = false; scene.add(feet);

  const lin = h => new T.Color(h).toArray(), BRIGHT = ['#d8402f', '#efb23a', '#2c8f7a', '#2f74bd', '#cb4f7f', '#7a4fb0', '#e8763a', '#f3ede0'];
  const WHO = { para: ['saree', 'uncle', 'office', 'student', 'kid', 'saree', 'kurta'], college: ['student', 'student', 'student', 'office', 'student'], victoria: ['student', 'saree', 'office', 'kurta', 'kid', 'student'], puja: ['kurta', 'saree', 'saree', 'student', 'kid', 'uncle', 'kurta'] };
  let month = 0, place = 'para', sky = {}; // sky: what the date brings. wet, cold, hot, fest, dol, dress
  function look(id, kind = pick(WHO[place], id * 1.7)) {
    const f = kind === 'kurta' || kind === 'saree' || kind === 'student' && hash(id * 5) > 0.5 || kind === 'kid' && hash(id * 5) > 0.5, cold = sky.cold, L = { skin: pick(['#a06a45', '#b87d54', '#cc9468', '#dcab80', '#8d5a3a'], id * 2.3), hair: '#17100f', top: pick(BRIGHT, id * 3.1), low: pick(['#28344f', '#3a3c46', '#5d4a3b', '#24476f'], id * 4.7), acc: pick(BRIGHT, id * 6.1), bits: bit(9) | (f ? bit(LONG) : 0) };
    if (kind === 'office') { L.top = pick(['#f3f5f9', '#bcd3ec', '#e9dcc3', '#9fb7cf', '#d7c3da'], id * 3.1); L.bits |= bit(BAG) | (hash(id * 8) > 0.5 ? bit(SPECS) : 0) | (hash(id * 9) > 0.5 ? bit(BEARD) : 0); L.acc = pick(['#2b2f3a', '#3b4a63', '#5a2f2a'], id); }
    if (kind === 'student') L.bits |= bit(BAG) | (hash(id * 8) > 0.72 ? bit(SPECS) : 0);
    if (kind === 'saree') { L.bits |= bit(SAREE) | bit(BINDI); const w = sky.dress === 'puja' && hash(id) > 0.35; L.low = L.top = w ? '#f7f2e6' : pick(['#a8213c', '#1f7a6b', '#c4541d', '#5b3a94', '#d49a1d', '#1f5fa8'], id * 3.1); if (w) { L.top = '#c1142f'; L.acc = '#c1142f'; } } // white with a red border for the Puja
    if (kind === 'uncle') { L.top = pick(['#f3f1e8', '#e4d6b8', '#a9b8a0'], id); L.bits |= bit(BEARD) | bit(SPECS); L.hair = '#8f8c8c'; }
    if (kind === 'you') Object.assign(L, { skin: '#a86f45', top: '#f4f1e6', low: '#38547a', acc: '#d0243a', bits: bit(9) | bit(BEARD) | bit(GAMCHA) }); if (kind === 'montu') Object.assign(L, { skin: '#a06a45', top: '#f0a81c', low: '#38404f', acc: '#2f74bd', bits: bit(9) | bit(GAMCHA) }); if (kind === 'shibu') Object.assign(L, { skin: '#9a6440', top: '#7a9a8c', low: '#4a4a52', hair: '#6d6a6a', bits: bit(9) | bit(BEARD) });
    if (kind === 'dida') Object.assign(L, { skin: '#c08a60', top: '#f7f4ec', low: '#f7f4ec', acc: '#5b7fb5', hair: '#e8e6e4', bits: bit(9) | bit(LONG) | bit(SAREE) | bit(SPECS) });
    if (cold && !['you', 'montu', 'dida', 'shibu'].includes(kind)) { const q = hash(id * 11); if (kind === 'uncle' || kind === 'kid' && q > 0.4 || q > 0.86) { L.bits |= bit(CAP); L.bits &= ~(bit(LONG) | bit(9)); L.acc = pick(['#7a2434', '#2c4a7a', '#3f5f3a', '#c1142f', '#5a4a7a'], id * 7); } else if (q > 0.45 && kind !== 'student' && kind !== 'office') { L.bits |= bit(SHAWL); if (kind !== 'saree') L.acc = pick(['#8a3a3a', '#3f5f7a', '#6a5a3a', '#7a4a7a'], id * 7); } }
    if (sky.dress === 'yellow' && (f || kind === 'saree') && hash(id * 13) > 0.2 && kind !== 'dida') { L.top = L.low = pick(['#f2b90f', '#ffd23f', '#e8a200'], id * 5); L.acc = '#c1142f'; if (kind === 'student') L.bits = L.bits & ~bit(BAG) | bit(SAREE) | bit(BINDI); } // Saraswati Puja
    for (const k of ['skin', 'hair', 'top', 'low', 'acc']) L[k] = lin(L[k]); L.size = kind === 'kid' ? 0.76 + hash(id * 7) * 0.08 : kind === 'dida' ? 0.92 : kind === 'you' || kind === 'montu' ? 1.05 : (f ? 0.95 : 1) + hash(id * 7) * 0.06; return L;
  }
  const crowd = new Map(), still2 = (id, kind, x, z, h) => ({ L: look(id, kind), x, z, h, ph: id, walk: 0, arm: 0, mood: 0.8 }), you = still2(1, 'you', 0, 0.92, PI), montu = still2(2, 'montu', 1.36, 0.02, -2.3), shibu = still2(3, 'shibu', 5.6, -9.35, 0);
  let gap = 0.48, extras = 0;
  const spot = i => [(i - 1.5) * gap, -1.12], backSpot = i => [((i % 3) - 1) * gap * 1.12 + (i > 2 ? gap * 0.4 : -gap * 0.12), i > 2 ? -2.3 : -1.74];
  function enter(c) { const far = hash(c.id * 3.3) > 0.45, s = hash(c.id) > 0.5 ? 1 : -1, p = { id: c.id, L: look(c.id), x: far ? 3.6 + (hash(c.id * 5) - 0.5) * 2 : s * 7, z: far ? -8.8 : -2.1 - hash(c.id * 2) * 0.4, h: 0, ph: hash(c.id) * 9, walk: 1, arm: 0, mood: 0.7, sp: far ? 5 + hash(c.id * 4) : 3.8 }; p.go = [p.x, p.z]; crowd.set(c.id, p); return p; }
  function stroll(any) { const id = -(++extras), s = hash(id) > 0.5 ? 1 : -1, z = place === 'puja' ? -8.6 - hash(id * 2) * 2.4 : -8.5 - hash(id * 2) * 0.9; crowd.set(id, { id, L: look(-id * 1.3), x: any ? (hash(id * 4) - 0.5) * 22 : -s * 13, z, go: [s * 13, z], out: 1, h: 0, ph: hash(id) * 6, walk: 1, arm: 0, mood: 0.5, sp: 0.9 + hash(id * 5) * 0.7 }); }
  const leave = (p, fast) => { const s = hash(p.id * 1.9) > 0.5 ? 1 : -1; Object.assign(p, { out: 1, go: [s * (6.8 + hash(p.id)), -2 - hash(p.id * 3) * 0.6], via: p.z > -1.6 ? [p.x + s * 0.5, -2] : 0, sp: fast ? 5 : 2.6 }); }; // step back, then off along the footpath

  // ---- droplets, crumbs and colour in the air
  const NP = 130, puffs = Array.from({ length: NP }, () => ({ l: 0 })), pg = new T.BufferGeometry(), pa = { position: 3, tint: 4, size: 1 }; let np = 0;
  for (const k in pa) pg.setAttribute(k, pa[k] = new T.BufferAttribute(new Float32Array(NP * pa[k]), pa[k]).setUsage(T.DynamicDrawUsage));
  const haze = new T.Points(pg, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 } }, vertexShader: 'attribute vec4 tint; attribute float size; varying vec4 c; uniform float k; void main(){ c = tint; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = size * k / -p.z; }', fragmentShader: 'varying vec4 c; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c.rgb, c.a * pow(max(0., 1. - d), 1.6)); }' })); haze.frustumCulled = false; haze.renderOrder = 5; scene.add(haze);
  const puff = (x, y, z, o) => { puffs[np = (np + 1) % NP] = { x, y, z, vx: (Math.random() - 0.5) * 0.12, vy: 0.42, vz: (Math.random() - 0.5) * 0.12, g: 0, l: 1, d: 1.5, s: 0.16, grow: 0.5, a: 0.2, c: [1, 0.94, 0.86], ...o }; };
  const spray = (x, y, z, n, c, o) => { for (let i = 0; i < n; i++) puff(x, y, z, { s: 0.02, grow: 0, a: 1, vx: (Math.random() - 0.5) * 0.8, vz: (Math.random() - 0.5) * 0.8, vy: 0.7 + Math.random() * 0.6, g: 5, d: 0.42, c, ...o }); };

  const rain = (() => { const N = 700, p = new Float32Array(N * 6), e = new Float32Array(N * 2); for (let i = 0; i < N; i++) { let x, z; do { x = (Math.random() - 0.5) * 17; z = -10 + Math.random() * 12; } while (Math.abs(x) < 1.4 && z > -1 && z < 1); const y = Math.random() * 8; p.set([x, y, z, x, y, z], i * 6); e[i * 2 + 1] = 1; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('e', new T.BufferAttribute(e, 1)); const m = new T.LineSegments(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 } }, vertexShader: 'attribute float e; uniform float t; varying float a; void main(){ vec3 p = position; p.y = mod(p.y - t * 9., 8.) + e * .34; p.x += e * .035; a = .12 + e * .3; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }', fragmentShader: 'varying float a; void main(){ gl_FragColor = vec4(.82, .87, .96, a); }' })); m.frustumCulled = false; scene.add(m); return m; })();

  // ---- camera: 0 is the poster view from the road, 1 is behind the counter
  let W = 1, H = 1, view = 0, want = 0, pad = [0, 0], G = null, up = {}, T01 = 0.45, T1 = 0.45, time = 0, shake = 0, power = 1;
  const eye = V(0, 0, 0), at = V(0, 0, 0);
  function aim() {
    const A = W / H, tall = clamp((1.25 - A) / 0.75, 0, 1), k = ease(view), fw = W - pad[0], fh = H - pad[1];
    cam.aspect = A; cam.fov = lerp(lerp(38, 46, tall), lerp(56, 68, tall), k); const t = Math.tan(cam.fov * PI / 360);
    const d = Math.max(3 / (2 * t * A * fw / W), lerp(3.6, 2.3, tall) / (2 * t * fh / H)) + 0.9, tallness = 2 * t * (d - 0.9) * fh / H; // metres of thela that fit above the khata
    const p0 = V(0.34, 0.06, -0.94).multiplyScalar(d).add(V(0, 1.55, 0)), p2 = V(0, lerp(2.2, 2.36, tall), lerp(1.95, 1.62, tall)), p1 = V(4.4, 3, 0.6);
    eye.copy(p0).multiplyScalar((1 - k) ** 2).addScaledVector(p1, 2 * k * (1 - k)).addScaledVector(p2, k * k); at.set(0, lerp(Math.max(1.72, 3.42 - tallness / 2), lerp(1.44, 1.46, tall), k), lerp(0, -0.74, k)); canopy.position.y = k * 1.3;
    if (shake) { eye.y += Math.sin(time * 71) * shake; eye.x += Math.sin(time * 53) * shake; }
    cam.position.copy(eye); cam.lookAt(at); cam.setViewOffset(W, H, pad[0] / 2 * (1 - k), pad[1] / 2 * (1 - k), W, H); cam.updateMatrixWorld();
    gap = clamp(t * A * 2.86 * 0.5, 0.44, 0.62); const near = k > 0.96; chawl.visible = !near && (place === 'para' || place === 'college'); park.visible = !near && !chawl.visible; back[place].visible = k > 0.2; haze.material.uniforms.k.value = ledU.k.value = H * gl.getPixelRatio() / (2 * t);
  }
  const tmp = V(0, 0, 0);
  function px(x, y, z) { tmp.set(x, y, z).project(cam); return [(tmp.x + 1) / 2 * W, (1 - tmp.y) / 2 * H, tmp.z < 1]; }

  // ---- draw one frame
  const M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), S3 = V(1, 1, 1), C = new T.Color(), GOLDEN = ['#e0a040', '#d8922f', '#e6ad52', '#cf8426'].map(h => new T.Color(h)), SOGGY = new T.Color('#8f6a3a'); let ns = 0, nf = 0, still = 0, level = 1, press = 0;
  const shell = (x, y, z, i, r = 0, s = 1, full) => { if (ns >= NS) return; M4.compose(tmp.set(x, y, z), Q.setFromEuler(E.set(r * 1.3, r * 2.1 + i, r * 0.7)), S3.setScalar(s)); shells.setMatrixAt(ns, M4); shells.setColorAt(ns++, GOLDEN[i & 3]); if (full && nf < 24) { M4.compose(tmp.set(x, y + 0.027 * s, z), Q.identity(), S3.set(s, s * 0.7, s)); fills.setMatrixAt(nf++, M4); } };
  // a puchka's trip: box, mash, pot, the customer's leaf bowl, then the mouth
  const LEG = [0, 0.12, 0.17, 0.29, 0.34, 0.5, 0.6, 0.72];
  function trip(f) {
    const t = f.t, p = f.p, B = POTS[f.pot], q = [[f.x0, TOP + 0.26, BOX.z], [BOWLAT.x, TOP + 0.17, BOWLAT.z], [BOWLAT.x, TOP + 0.17, BOWLAT.z], [B.x, TOP + 0.33, B.z], [B.x, TOP + 0.23, B.z], [p.x - 0.1, 1.02 * p.L.size, p.z + 0.3], [p.x - 0.1, 1.03 * p.L.size, p.z + 0.3], [p.x, 1.29 * p.L.size, p.z + 0.2]];
    let i = 0; while (i < 6 && t > LEG[i + 1]) i++; const u = clamp((t - LEG[i]) / (LEG[i + 1] - LEG[i]), 0, 1), hop = [0.1, 0, 0.09, 0, 0.24, 0, 0.02][i]; if (f.bad && i >= 5) { const w = t - LEG[5]; return [lerp(p.x - 0.1, p.x + 0.25, Math.min(1, w * 2)), 1.02 + w * 0.5 - w * w * 9, p.z + 0.42]; }
    return q[i].map((v, j) => lerp(v, q[i + 1][j], u) + (j === 1 ? Math.sin(u * PI) * hop : 0));
  }
  let bell = 0, rang = 0;
  function frame(dt) {
    time += dt; const S = G?.S, playing = G && (!G.over || view > 0.55);
    view = calm ? want : clamp(view + Math.sign(want - view) * dt / 1.5, Math.min(view, want), Math.max(view, want)); shake = Math.max(0, shake - dt * 0.05); aim();

    // the evening, the season and the festival
    T01 = playing ? clamp(0.5 + (clockOf(G) - SUNSET[G.d]) / 2.6, 0, 1) : lerp(T01, T1, Math.min(1, dt * 2)); const wet = sky.wet, cold = month > 9 || month < 2, K = SKY[wet ? 'rain' : cold ? 'winter' : month > 7 ? 'autumn' : 'summer'], night = clamp((T01 - 0.3) / 0.5, 0, 1);
    const cut = playing && sky.hot && G.t > 24 && G.t < 35; power = lerp(power, cut ? 0 : 1, Math.min(1, dt * 14)); // load-shedding on the hottest evenings
    skyU.t.value = time; mixCol(skyU.top.value, K[0], T01); mixCol(skyU.mid.value, K[1], T01); mixCol(skyU.low.value, K[2], T01); skyU.cloud.value = wet ? 1 : cold ? 0.22 : month > 7 ? 0.6 : 0.38; skyU.night.value = night;
    scene.fog.color.copy(skyU.low.value).lerp(skyU.mid.value, 0.4); scene.fog.near = wet ? 9 : cold ? 12 : 22; scene.fog.far = wet ? 110 : cold ? 150 : 210; mixCol(sun.color, SUN, T01); mixCol(hemi.color, HEMI, T01); hemi.groundColor.set('#7a5a48').multiplyScalar(1 - night * 0.55);
    sun.intensity = (wet ? 0.5 : cold ? 0.85 : 1) * lerp(3.4, lerp(0.3, 0.5, view), night); hemi.intensity = lerp(wet ? 2 : 1.75, lerp(0.7, 1.2, view), night) * lerp(0.62, 1, power); const flick = 1 + Math.sin(time * 23) * 0.012; bulb.intensity = lerp(3, 8, night) * flick * power; fillIn.intensity = lerp(3.2, 2.6, night) * view * lerp(0.25, 1, power); bulbGlow.material.opacity = lerp(0.5, 0.95, night) * power; glass.material.color.setScalar(lerp(0.2, 1, power)); lamp.rotation.z = Math.sin(time * 1.3) * 0.035;
    candle.visible = !!sky.hot; flame.intensity = (1 - power) * 3 * (1 + Math.sin(time * 17) * 0.1 + Math.sin(time * 41) * 0.06); flameGlow.material.opacity = 0.3 + (1 - power) * 0.7;
    lit.color.setScalar(lerp(0.34, 1.12, night) * lerp(0.14, 1, power)); marble.emissiveIntensity = night * 0.42; coach.emissiveIntensity = lerp(0.12, 1.05, night); lampGlow.forEach(g => { g.material.opacity = night * 0.85 * power; }); for (const [m, r] of wetGround) { m.roughness = wet ? 0.24 : r; m.envMapIntensity = wet ? lerp(1.3, 0.7, night) : 0.35; } gl.toneMappingExposure = lerp(1.05, 1.22, night);
    ledU.t.value = time; ledU.on.value = lerp(0.55, 1, night) * power; gateLight.intensity = lerp(18, 60, night); rain.visible = wet; rain.material.uniforms.t.value = time; tarp.visible = !!up.tarp && wet; qr.visible = !!up.qr; pots[1].g.visible = !!up.mishti;
    if (still-- <= 0) { still = 8; gl.shadowMap.needsUpdate = true; }

    // traffic, except at the pandal, where the road is closed, and in the poster view, whose camera stands in the road
    const open = place !== 'puja' && view > 0.45; taxis.forEach((g, i) => { const x = (time * 6.6 + i * 41) % 108; g.position.x = i === 2 ? x - 30 : 30 - x; g.position.z = i === 2 ? -7.1 : -3.72; g.visible = open && Math.abs(g.position.x) < 29; });
    { const x = 44 - (time * 3.4 + 30) % 150; tram.position.x = x; tram.visible = open && place !== 'victoria' && x > -34; if (tram.visible && x < 16 && x > 12 && !bell) rang = bell = 1; if (x < 0) bell = 0; }

    // the counter: heap, mash, pots
    ns = nf = 0; const share = playing ? G.stock / Math.max(1, G.had) : 1, n = playing ? Math.min(HEAP.length, Math.ceil(HEAP.length * Math.min(1, share * 1.15)), G.stock) : HEAP.length; for (let i = 0; i < n; i++) shell(...HEAP[i], i, hash(i) * 3); if (share > 0.45) for (let i = 0; i < SPARE.length; i++) shell(...SPARE[i], i, hash(i) * 5);
    level = lerp(level, playing ? G.bowl / BOWL : 1, Math.min(1, dt * 10)); mashed.scale.set(0.8 + level * 0.2, 0.16 + level * 0.84, 0.8 + level * 0.2); mashed.position.y = TOP + 0.018 + level * 0.028; press = lerp(press, playing && G.mash > 0 ? 1 : 0, Math.min(1, dt * 14)); masher.position.set(BOWLAT.x + 0.05 * (1 - press) + Math.sin(time * 9) * 0.05 * press, TOP + 0.05 + level * 0.09 + press * Math.abs(Math.sin(time * 13)) * 0.07, BOWLAT.z - 0.03 + Math.cos(time * 9) * 0.04 * press); masher.rotation.set(lerp(-0.35, 0.12, press), 0, lerp(-0.5, 0.08, press));
    const pot = playing ? G.pot : 0; pots.forEach((o, i) => { o.u.t.value = time; o.u.rip.value.z += dt; o.u.lit.value = lerp(1.05, 0.9, night) * lerp(0.35, 1, power); o.halo.visible = !!up.mishti && playing && i === pot; o.halo.material.opacity = 0.65 + Math.sin(time * 6) * 0.3; });
    flights = flights.filter(f => { const a = f.t; f.t += dt; if (a < 0.31 && f.t >= 0.31) { const B = POTS[f.pot]; pots[f.pot].u.rip.value.set((Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.05, 0, 0); spray(B.x, TOP + WATER + 0.03, B.z, 6, f.pot ? [0.62, 0.36, 0.14] : [0.5, 0.56, 0.22]); } if (!f.bad && a < 0.72 && f.t >= 0.72) { spray(f.p.x, 1.27 * f.p.L.size, f.p.z + 0.2, 7, [0.95, 0.72, 0.34], { s: 0.016, vy: 0.3 + Math.random() * 0.3 }); f.p.gulp = time; } return f.t < (f.bad ? 1.1 : 0.74); });
    for (const f of flights) { const [x, y, z] = trip(f); shell(x, y, z, f.i, f.t < 0.5 ? f.t * 7 : 0, f.t < 0.1 ? 0.7 + f.t * 3 : 1, f.t > 0.14); if (f.t > 0.34 && f.t < 0.5 && Math.random() < 0.5) puff(x, y - 0.03, z, { s: 0.014, grow: 0, a: 0.9, vy: -0.2, g: 4, d: 0.3, c: f.pot ? [0.62, 0.36, 0.14] : [0.5, 0.56, 0.22] }); }
    if (!playing) crowd.forEach(p => { if (p.fed) shell(p.x + Math.sin(p.h - 0.5) * 0.31 * p.L.size, 1.03 * p.L.size, p.z + Math.cos(p.h - 0.5) * 0.31 * p.L.size, 2, 0, 1, 1); });
    shells.count = ns; fills.count = nf; shells.instanceMatrix.needsUpdate = shells.instanceColor.needsUpdate = fills.instanceMatrix.needsUpdate = true;
    if (sky.dol && Math.random() < dt * 7) { const x = (Math.random() - 0.5) * 9; puff(x, 1 + Math.random() * 1.4, -2.4 - Math.random() * 4, { s: 0.5, grow: 1.6, a: 0.42, d: 2.4, vy: 0.3, c: pick([[0.95, 0.2, 0.45], [1, 0.75, 0.1], [0.2, 0.7, 0.35], [0.3, 0.45, 0.95], [0.75, 0.25, 0.85]], time) }); } // Dol: colour in the air

    // the crowd
    if (playing) { G.front.forEach((c, i) => { const p = c && crowd.get(c.id); if (!p) return; p.go = spot(i); const ready = c.eat <= 0 && (c.n > 0 && c.st === 'eat' || c.st === 'fau'); p.ready = ready; p.chew = c.eat > 0 && c.st === 'eat' && p.gulp != null; p.mood = clamp((c.p - 0.3) * 2.4, -1, 1); p.arm = c.st === 'fau' ? 2 : c.p < 0.28 && ready ? 2 : flights.some(f => f.p === p && f.t > 0.56) ? 1 : 0; p.bowl = 1; }); G.back.forEach((c, i) => { const p = crowd.get(c.id); if (p) { p.go = backSpot(i); p.mood = clamp((c.p - 0.3) * 2, -1, 0.6); } }); }
    let nn = 0; const put = p => {
      if (nn >= MAX) return; const L = p.L, q = nn * 4, r = nn * 3, brolly = wet && !tarp.visible && p.id && hash(p.id * 2.7) > 0.45 ? bit(UMBRELLA) : 0; I.iPos.array.set([p.x, p.y || 0, p.z, p.h], q); I.iAct.array.set([p.ph, p.walk, p.a ?? p.arm, p.m ?? p.mood], q);
      I.iBits.array.set([L.bits | brolly | (p.bowl && !p.out ? bit(LEAFBOWL) : 0) | (p.ready && p.here ? bit(OPEN) : 0) | (p.chew || p.fed && !playing ? bit(CHEEKS) : 0), L.size], nn * 2); I.iSkin.array.set(L.skin, r); I.iTop.array.set(L.top, r); I.iLow.array.set(L.low, r); I.iHair.array.set(L.hair, r); I.iAcc.array.set(L.acc, r); M4.makeTranslation(p.x, (p.y || 0) + 0.012, p.z); feet.setMatrixAt(nn++, M4);
    };
    for (const [id, p] of crowd) {
      if (p.wait > 0 && p.here) { p.wait -= dt; if (p.wait <= 0) leave(p); }
      const g = p.via || p.go, dx = g[0] - p.x, dz = g[1] - p.z, d = Math.hypot(dx, dz), mv = Math.min(d, p.sp * dt); if (d > 0.02) { p.x += dx / d * mv; p.z += dz / d * mv; } else if (p.via) p.via = 0; else if (p.out) { crowd.delete(id); continue; }
      if (d > 0.12 && p.z > -3) for (const q of crowd.values()) { const ox = p.x - q.x, oz = p.z - q.z, f = (0.4 / (Math.hypot(ox, oz) || 1) - 1) * 0.6; if (q !== p && f > 0) { p.x += (ox + oz * 0.8) * f; p.z = Math.min(-1.1, p.z + (oz - ox * 0.8) * f); } } // walk round people, all on the same side, not through them
      p.y = p.z < -2.8 && p.z > -8.1 ? -0.12 : 0;
      const face = d > 0.12 ? Math.atan2(dx, dz) : p.face ?? Math.atan2(-p.x, 2.2 - p.z), dh = Math.atan2(Math.sin(face - p.h), Math.cos(face - p.h)); p.h += dh * Math.min(1, dt * 9); p.walk = lerp(p.walk, d > 0.12 ? 1 : 0, Math.min(1, dt * 10)); p.ph += dt * (p.walk > 0.4 ? 3.1 * p.sp : 3); p.here = d < 0.2;
      p.a = lerp(p.a ?? 0, p.arm, Math.min(1, dt * 12)); p.m = lerp(p.m ?? 0.6, p.mood, Math.min(1, dt * 5)); put(p);
    }
    if (view < 0.5) { you.ph += dt * 3; you.arm = calm ? 0 : clamp(Math.sin(time * 0.8) * 3 - 1.6, 0, 1); put(you); }
    if (up.montu) { montu.ph += dt * 4; montu.arm = lerp(montu.arm, playing && G.t < (montu.till || 0) ? 1 : 0, Math.min(1, dt * 10)); put(montu); }
    if (place !== 'puja') { shibu.ph += dt * 3; shibu.arm = clamp(Math.sin(time * 1.7) * 2, 0, 1); put(shibu); }
    const most = place === 'puja' ? 20 : place === 'victoria' ? 9 : 7; if (extrasNow() < most && Math.random() < dt * (place === 'puja' ? 2.4 : 0.8)) stroll();
    folkGeo.instanceCount = feet.count = nn; for (const k in I) I[k].needsUpdate = true; feet.instanceMatrix.needsUpdate = true;

    puffs.forEach((q, i) => { if (q.l > 0) { q.l -= dt / q.d; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; } const on = q.l > 0; pa.position.setXYZ(i, on ? q.x : 0, on ? q.y : -9, on ? q.z : 0); pa.size.setX(i, on ? q.s + (1 - q.l) * q.grow : 0); if (on) pa.tint.setXYZW(i, ...q.c.map(v => v * (1 - night * 0.25)), q.a * Math.min(1, q.l * 1.6) * Math.min(1, (1 - q.l) * 9 + (q.g ? 1 : 0))); }); for (const k in pa) pa[k].needsUpdate = true;
    gl.render(scene, cam);
  }
  const extrasNow = () => { let n = 0; for (const id of crowd.keys()) if (id < 0) n++; return n; };

  // ---- what the game tells us
  function event(e) {
    const c = e.c, p = c && crowd.get(c.id);
    if (e.k === 'come') return enter(c);
    if (e.k === 'long') { const q = enter(c), s = q.x > 0 ? 1 : -1; Object.assign(q, { go: [s * (gap * 2.3 + hash(c.id) * 0.4), -2.2], wait: 1.3, mood: -0.5 }); return q; }
    if (e.k === 'left') { p.mood = -1; p.arm = 0; p.ready = p.chew = 0; leave(p); }
    else if (e.k === 'sold') { Object.assign(p, { mood: c.joy > 0.6 ? 1 : 0.1, wait: 0.35, arm: 0, ready: 0, chew: 0 }); }
    else if (e.k === 'give' || e.k === 'early' || e.k === 'wrong') { flights.push({ p, t: 0, i: Math.floor(Math.random() * 99), pot: G.pot, x0: BOX.x + clamp(p.x * 0.5, -0.36, 0.36), bad: e.k !== 'give' }); if (e.k !== 'give') { shake = 0.008; p.mood = -0.8; } }
    else if (e.k === 'mashed' && e.montu) montu.till = G.t + 0.7;
    return p;
  }
  function size(right = 0, bottom = 0) { const b = cv.parentNode.getBoundingClientRect(); W = Math.max(1, b.width); H = Math.max(1, b.height); pad = [right, bottom]; gl.setSize(W, H, false); }
  let ratio = Math.min(devicePixelRatio || 1, 2); gl.setPixelRatio(ratio);
  return {
    frame, event, size, px, calm, crowd, rang() { const r = rang; rang = 0; return r; },
    set(o) {
      if ('m' in o) { month = o.m; sky = o; } if ('spot' in o) place = o.spot; if ('up' in o) up = o.up; if ('view' in o) want = o.view; if ('T' in o) T1 = o.T;
      if ('G' in o) { G = o.G; if (G && !G.over) { crowd.clear(); flights = []; for (let i = 0; i < (place === 'puja' ? 16 : 5); i++) stroll(1); } }
      if ('m' in o || 'spot' in o) { for (const s in back) back[s].visible = false; for (const m in fest) fest[m].visible = +m === sky.fest && (place === 'para' || place === 'college'); kash.visible = month === 8 || month === 9; rivalAt.visible = place !== 'puja'; }
      if (o.n && o.n !== plate) { plate = o.n; slate.paint(); } if (o.rival && o.rival !== theirs) { theirs = o.rival; rivalSlate.paint(); } if ('won' in o && o.won !== won) { won = o.won; shutters.paint(); shopFront.material.emissiveIntensity = won ? 0.35 : 0; toLet.visible = !won; }
    },
    cheaper() { if (ratio > 1) { ratio = Math.max(1, ratio - 0.35); gl.setPixelRatio(ratio); size(...pad); return true; } }, // for slow phones
    headPx: p => px(p.x, 1.66 * p.L.size, p.z), facePx: p => px(p.x, 1.15 * p.L.size, p.z), bowlPx: () => px(BOWLAT.x, TOP + 0.12, BOWLAT.z), potPx: i => px(POTS[i].x, TOP + 0.2, POTS[i].z), potTagPx: i => px(POTS[i].x + (i ? 0.03 : -0.01), TOP, POTS[i].z + 0.31), bowlTagPx: () => px(BOWLAT.x + 0.03, TOP, BOWLAT.z + 0.31), boxPx: () => px(BOX.x, TOP + 0.33, BOX.z + 0.2),
    // people standing about for the poster, with Dida keeping an eye on things
    idle() { crowd.clear(); flights = []; [['office', -1.32, -0.86, 1], ['saree', 1.62, -0.9, 1], ['student', -1.72, -1.3, 1], ['kid', -2.2, -0.62, 0]].forEach(([k, x, z, fed], i) => crowd.set('i' + i, { id: 0, L: look(i + 11 + (sky.d || 0) * 4, k), x, z, go: [x, z], h: Math.atan2(-x, 2.2 - z), ph: i * 2, walk: 0, arm: 0, mood: 0.9, sp: 1, fed, bowl: fed })); crowd.set('dida', { id: 0, L: look(4, 'dida'), x: 2.35, z: 0.75, go: [2.35, 0.75], face: PI - 0.35, h: PI - 0.35, ph: 1, walk: 0, arm: 0, mood: 0.7, sp: 1 }); for (let i = 0; i < 4; i++) stroll(1); },
  };
})();
