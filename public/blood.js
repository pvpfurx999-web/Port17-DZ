// public/blood.js — кровь как в CS2
// Одно попадание = один всплеск: туман + быстрые капли из точки попадания.
// Капли и «выходной» веер оставляют следы на стенах, ящиках и полу. Следы не исчезают до конца матча.
// Луж нет: на полу только мелкие брызги. Все следы рисуются 8 InstancedMesh (8 draw call), поэтому FPS не страдает.
(function () {
  const T = THREE;
  const PER_VARIANT = 1500;            // место под следы: 8 × 1500 = 12000 пятен (самые старые затираются последними)
  const NV = 8;
  const MAXD = 700, MAXM = 160;        // лимит летящих капель / облачков тумана
  const rnd = (a, b) => a + Math.random() * (b - a);

  let scene = null, boxes = [], inited = false;
  const variants = [];                 // {mesh, n}
  let dro, mist, uScale = { value: 1 };

  // ---------- процедурные текстуры пятен ----------
  function blob(g, x, y, r, a) {
    if (!(r > .3)) return;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(58,2,2,${a})`);
    gr.addColorStop(.55, `rgba(96,5,5,${a})`);
    gr.addColorStop(.88, `rgba(122,8,8,${a})`);
    gr.addColorStop(1, 'rgba(122,8,8,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  function lobes(g, cx, cy, R, n) {          // неровная лужица-клякса из пересекающихся кругов
    blob(g, cx, cy, R, 1);
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.283), d = R * rnd(.35, .85), r = R * rnd(.25, .6);
      blob(g, cx + Math.cos(a) * d, cy + Math.sin(a) * d, r, 1);
    }
  }
  function spike(g, cx, cy, ang, len, w) {   // конусный луч с каплей на конце
    const ex = cx + Math.cos(ang) * len, ey = cy + Math.sin(ang) * len, nx = -Math.sin(ang), ny = Math.cos(ang);
    g.fillStyle = 'rgba(104,6,6,1)'; g.beginPath();
    g.moveTo(cx + nx * w, cy + ny * w); g.lineTo(ex, ey); g.lineTo(cx - nx * w, cy - ny * w); g.closePath(); g.fill();
    blob(g, ex, ey, w * rnd(.7, 1.3), 1);
  }
  function satellites(g, cx, cy, R, n, rmax) {
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.283), d = R * rnd(1.1, 2.4);
      blob(g, cx + Math.cos(a) * d, cy + Math.sin(a) * d, rnd(1.2, rmax), 1);
    }
  }
  function makeTex(kind) {
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'), C = S / 2;
    g.clearRect(0, 0, S, S);
    if (kind === 0) {            // круглая клякса с мелкими брызгами вокруг
      lobes(g, C, C, 38, 7); satellites(g, C, C, 38, 14, 7);
    } else if (kind === 1) {     // веер мелких брызг (спрей)
      for (let i = 0; i < 70; i++) {
        const a = rnd(0, 6.283), d = Math.abs(rnd(-1, 1) + rnd(-1, 1)) * 85;
        blob(g, C + Math.cos(a) * d, C + Math.sin(a) * d, rnd(1.5, 7.5) * (1 - d / 150), 1);
      }
      blob(g, C, C, 10, 1);
    } else if (kind === 2) {     // стёк: капля с хвостом вниз (низ текстуры = направление стекания)
      const x0 = C + rnd(-4, 4);
      lobes(g, x0, C - 62, 22, 4);
      let y = C - 50, r = 11;
      while (y < C + 70) { blob(g, x0 + rnd(-1.5, 1.5), y, r, 1); y += r * .8; r = Math.max(3, r * .92); }
      blob(g, x0, C + 78, 8, 1); blob(g, x0 + rnd(-3, 3), C + 100, 4.5, 1); blob(g, x0, C + 112, 3, 1);
    } else if (kind === 3) {     // «звезда» от удара: центр + лучи с каплями
      lobes(g, C, C, 26, 5);
      const n = 18 + (Math.random() * 8 | 0);
      for (let i = 0; i < n; i++) spike(g, C, C, rnd(0, 6.283), rnd(40, 112), rnd(2.2, 6));
      satellites(g, C, C, 40, 16, 5);
    } else if (kind === 4) {     // средняя неровная клякса
      lobes(g, C, C, 48, 9);
      for (let i = 0; i < 8; i++) spike(g, C, C, rnd(0, 6.283), rnd(55, 95), rnd(3, 7));
      satellites(g, C, C, 48, 10, 6);
    } else if (kind === 5) {     // вытянутый шлепок (косое попадание): растянут по X
      for (let i = 0; i < 9; i++) blob(g, C + rnd(-60, 60), C + rnd(-12, 12), rnd(10, 26), 1);
      for (let i = 0; i < 10; i++) spike(g, C + rnd(-30, 30), C, rnd(-.35, .35) + (Math.random() < .5 ? 0 : Math.PI), rnd(50, 118), rnd(2, 4.5));
      satellites(g, C, C, 50, 8, 5);
    } else if (kind === 6) {     // скопление средних капель
      for (let i = 0; i < 12; i++) { const a = rnd(0, 6.283), d = rnd(0, 70); lobes(g, C + Math.cos(a) * d, C + Math.sin(a) * d, rnd(6, 17), 2); }
    } else {                     // россыпь точек
      for (let i = 0; i < 30; i++) { const a = rnd(0, 6.283), d = Math.sqrt(Math.random()) * 100; blob(g, C + Math.cos(a) * d, C + Math.sin(a) * d, rnd(2, 6), 1); }
    }
    // влажный блик (только по самой крови)
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(255,150,140,.20)'; g.beginPath(); g.ellipse(C + rnd(-45, 45) - 5, C + rnd(-45, 45) - 6, rnd(3, 9), rnd(2, 5), -.6, 0, 7); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter;
    t.anisotropy = window.MAXANISO || 4;
    return t;
  }

  // ---------- облака тумана и капли (Points с собственным шейдером) ----------
  function makePoints(max, col, soft) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(new Float32Array(max * 3), 3));
    geo.setAttribute('aSize', new T.BufferAttribute(new Float32Array(max), 1));
    geo.setAttribute('aAlpha', new T.BufferAttribute(new Float32Array(max), 1));
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { uScale, uCol: { value: new T.Color(col[0], col[1], col[2]) }, uSoft: { value: soft } },
      vertexShader: 'attribute float aSize;attribute float aAlpha;uniform float uScale;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=max(1.5,aSize*uScale/max(.1,-mv.z));vA=aAlpha;}',
      fragmentShader: 'uniform vec3 uCol;uniform float uSoft;varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;float a=smoothstep(1.,uSoft,d)*vA;if(a<.02)discard;gl_FragColor=vec4(uCol,a);}'
    });
    const pts = new T.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 3;
    return pts;
  }

  const D = { px: new Float32Array(MAXD * 3), vx: new Float32Array(MAXD * 3), life: new Float32Array(MAXD), sz: new Float32Array(MAXD), n: 0 };
  const M = { vx: new Float32Array(MAXM * 3), age: new Float32Array(MAXM), life: new Float32Array(MAXM), s0: new Float32Array(MAXM), s1: new Float32Array(MAXM), a0: new Float32Array(MAXM), n: 0 };

  // ---------- столкновение луча с миром: пол + ящики/стены (AABB) ----------
  const LO = [0, 0, 0], HI = [0, 0, 0], O = [0, 0, 0], DV = [0, 0, 0];
  const R = { t: 0, nx: 0, ny: 0, nz: 0 };
  function cast(ox, oy, oz, dx, dy, dz, maxT) {
    let best = maxT, nx = 0, ny = 0, nz = 0, hit = false;
    if (dy < -1e-9) { const t = -oy / dy; if (t >= 0 && t < best) { best = t; nx = 0; ny = 1; nz = 0; hit = true } }
    O[0] = ox; O[1] = oy; O[2] = oz; DV[0] = dx; DV[1] = dy; DV[2] = dz;
    for (let k = 0; k < boxes.length; k++) {
      const b = boxes[k];
      LO[0] = b[0] - b[2] / 2; HI[0] = b[0] + b[2] / 2; LO[1] = b[6] || 0; HI[1] = b[4]; LO[2] = b[1] - b[3] / 2; HI[2] = b[1] + b[3] / 2;
      let tmin = 0, tmax = best, ax = -1, sg = 0, ok = true;
      for (let i = 0; i < 3; i++) {
        const o = O[i], d = DV[i];
        if (Math.abs(d) < 1e-9) { if (o < LO[i] || o > HI[i]) { ok = false; break } continue }
        let t1 = (LO[i] - o) / d, t2 = (HI[i] - o) / d, s = d > 0 ? -1 : 1;
        if (t1 > t2) { const q = t1; t1 = t2; t2 = q }
        if (t1 > tmin) { tmin = t1; ax = i; sg = s }
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) { ok = false; break }
      }
      if (ok && ax >= 0 && tmin < best) { best = tmin; nx = ax === 0 ? sg : 0; ny = ax === 1 ? sg : 0; nz = ax === 2 ? sg : 0; hit = true }
    }
    if (hit) { R.t = best; R.nx = nx; R.ny = ny; R.nz = nz }
    return hit;
  }

  // ---------- следы (декали) ----------
  const mtx = new T.Matrix4(), col = new T.Color();
  let vi = 0;
  // p — точка на поверхности, n — нормаль поверхности, (hx,hy,hz) — куда «тянется» пятно (направление брызг),
  // size — размер, aspect — вытянутость, kind — вид пятна (0..7), drip — доля стекания вниз
  function decal(px, py, pz, n0, n1, n2, hx, hy, hz, size, aspect, kind, drip) {
    const s = snap && snap(px, py, pz, n0, n1, n2); if (s) [px, py, pz, n0, n1, n2] = s;
    const V = variants[kind], m = V.mesh, i = V.n % PER_VARIANT; V.n++;
    // «вниз по текстуре» = направление тяги в плоскости поверхности
    let tx = hx, ty = hy - drip, tz = hz;
    const dn = tx * n0 + ty * n1 + tz * n2; tx -= n0 * dn; ty -= n1 * dn; tz -= n2 * dn;
    let tl = Math.hypot(tx, ty, tz);
    if (tl < 1e-4) { const a = rnd(0, 6.283); tx = Math.cos(a); ty = 0; tz = Math.sin(a); const d2 = tx * n0 + tz * n2; tx -= n0 * d2; tz -= n2 * d2; ty -= n1 * d2; tl = Math.hypot(tx, ty, tz) || 1 }
    tx /= tl; ty /= tl; tz /= tl;
    // y-ось пятна = -t (хвост смотрит по t), x-ось = y × n
    const yx = -tx, yy = -ty, yz = -tz;
    const xx = yy * n2 - yz * n1, xy = yz * n0 - yx * n2, xz = yx * n1 - yy * n0;
    const K = 2.7; // рисунок занимает лишь часть квадрата текстуры, поэтому квад больше заявленного размера пятна
    const sx = size * aspect * K, sy = size * K;
    mtx.set(xx * sx, yx * sy, n0, px + n0 * .006,
            xy * sx, yy * sy, n1, py + n1 * .006,
            xz * sx, yz * sy, n2, pz + n2 * .006,
            0, 0, 0, 1);
    m.setMatrixAt(i, mtx);
    const k = rnd(.72, 1); col.setRGB(k, k * rnd(.85, 1), k * rnd(.85, 1)); m.setColorAt(i, col);
    if (m.count < PER_VARIANT) m.count = Math.min(PER_VARIANT, V.n);
    m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true;
  }

  // ---------- частицы ----------
  function addDrop(x, y, z, vx, vy, vz, size) {
    if (D.n >= MAXD) return;
    const i = D.n++, j = i * 3;
    D.px[j] = x; D.px[j + 1] = y; D.px[j + 2] = z; D.vx[j] = vx; D.vx[j + 1] = vy; D.vx[j + 2] = vz; D.life[i] = rnd(1.2, 2.2); D.sz[i] = size;
  }
  function addMist(x, y, z, vx, vy, vz, s0, s1, a0, life) {
    if (M.n >= MAXM) return;
    const i = M.n++, j = i * 3, P = mist.geometry.attributes.position.array;
    P[j] = x; P[j + 1] = y; P[j + 2] = z; M.vx[j] = vx; M.vx[j + 1] = vy; M.vx[j + 2] = vz;
    M.age[i] = 0; M.life[i] = life; M.s0[i] = s0; M.s1[i] = s1; M.a0[i] = a0;
  }
  // случайное направление внутри конуса вокруг (dx,dy,dz), cone — полуугол в радианах
  function cone(dx, dy, dz, cone) {
    let ax = Math.abs(dy) < .9 ? 0 : 1, ay = Math.abs(dy) < .9 ? 1 : 0, az = 0;
    let ux = ay * dz - az * dy, uy = az * dx - ax * dz, uz = ax * dy - ay * dx; const ul = Math.hypot(ux, uy, uz) || 1; ux /= ul; uy /= ul; uz /= ul;
    const vx = dy * uz - dz * uy, vy = dz * ux - dx * uz, vz = dx * uy - dy * ux;
    const th = cone * Math.sqrt(Math.random()), ph = rnd(0, 6.283), s = Math.sin(th), c = Math.cos(th), cp = Math.cos(ph) * s, sp = Math.sin(ph) * s;
    return [dx * c + ux * cp + vx * sp, dy * c + uy * cp + vy * sp, dz * c + uz * cp + vz * sp];
  }

  // ---------- публичный всплеск ----------
  // o: {x,y,z — точка попадания, dx,dy,dz — направление пули, h — попадание в голову, m — удар ножом}
  function burst(o) {
    if (!inited) return;
    let dx = +o.dx, dy = +o.dy, dz = +o.dz; const dl = Math.hypot(dx, dy, dz);
    if (!(dl > 0)) return; dx /= dl; dy /= dl; dz /= dl;
    const x = +o.x, y = +o.y, z = +o.z, pw = o.m ? .5 : (o.h ? 1.5 : 1), busy = D.n > 80;

    // 1) туман: короткое красное облачко у раны + вперёд по ходу пули
    for (let i = 0; i < Math.round((busy ? 2 : 7) * pw); i++) {
      const v = cone(dx, dy, dz, .3), s = rnd(.8, 3);
      addMist(x + dx * rnd(0, .15), y + dy * rnd(0, .15), z + dz * rnd(0, .15), v[0] * s, v[1] * s + .25, v[2] * s, rnd(.12, .2), rnd(.5, .9) * Math.sqrt(pw), rnd(.4, .6), rnd(.35, .65));
    }
    // 2) быстрые капли вперёд («выходная» струя) и назад (в сторону стрелка)
    const nF = Math.round((busy ? 10 : 34) * pw), nB = Math.round(3 * pw);
    for (let i = 0; i < nF; i++) { const v = cone(dx, dy, dz, .2), s = rnd(5, 15); addDrop(x, y, z, v[0] * s, v[1] * s + rnd(0, .4), v[2] * s, rnd(.018, .045)) }
    for (let i = 0; i < nB; i++) { const v = cone(-dx, -dy, -dz, .35), s = rnd(1, 3); addDrop(x, y, z, v[0] * s, v[1] * s + rnd(0, .6), v[2] * s, rnd(.012, .026)) }
    for (let i = 0; i < Math.round(1 * pw); i++) { const v = cone(0, 1, 0, 1.2), s = rnd(1, 2); addDrop(x, y, z, v[0] * s, v[1] * s, v[2] * s, rnd(.014, .03)) }

    // 3) мгновенные следы там, куда ударил веер: одно крупное пятно «позади» + мелкие вокруг
    const nFan = Math.round((busy ? 3 : 10) * pw);
    for (let i = 0; i < nFan; i++) {
      const v = i === 0 ? cone(dx, dy, dz, .04) : cone(dx, dy, dz, .2);
      if (!cast(x, y, z, v[0], v[1], v[2], i === 0 ? 7 : 6)) continue;
      const t = R.t, px = x + v[0] * t, py = y + v[1] * t, pz = z + v[2] * t;
      if (i === 0) {
        const sz = rnd(.34, .52) * Math.sqrt(pw) * Math.max(.45, 1.05 - t * .09);
        decal(px, py, pz, R.nx, R.ny, R.nz, v[0], v[1], v[2], sz, rnd(1, 1.35), [3, 4, 0, 5][Math.random() * 4 | 0], .15);
      } else {
        const sz = rnd(.07, .2) * (1 + t * .04);
        decal(px, py, pz, R.nx, R.ny, R.nz, v[0], v[1], v[2], sz, rnd(1, 1.6), [1, 7, 2, 6, 0][Math.random() * 5 | 0], R.ny > .5 ? 0 : .5);
      }
    }
    // небольшой «обратный» след на ближней поверхности за стрелком
    if (cast(x, y, z, -dx, -dy, -dz, 2.3) && Math.random() < .3 * Math.min(1, pw)) {
      const t = R.t; decal(x - dx * t, y - dy * t, z - dz * t, R.nx, R.ny, R.nz, -dx, -dy, -dz, rnd(.09, .2), rnd(1, 1.5), [1, 7, 6][Math.random() * 3 | 0], .4);
    }
  }

  // ---------- кадр ----------
  const G = -9.2;
  function update(dt, cam, ren) {
    if (!inited) return;
    // масштаб точек в пикселях: высота буфера / (2·tan(fov/2))
    const H = ren.getDrawingBufferSize(new T.Vector2()).y;
    uScale.value = H / (2 * Math.tan(cam.fov * Math.PI / 360));
    if (!D.n && !M.n) { dro.visible = mist.visible = false; return }
    dro.visible = mist.visible = true;
    // капли
    const P = dro.geometry.attributes.position.array, S = dro.geometry.attributes.aSize.array, A = dro.geometry.attributes.aAlpha.array;
    for (let i = 0; i < D.n;) {
      const j = i * 3;
      let vx = D.vx[j], vy = D.vx[j + 1] + G * dt, vz = D.vx[j + 2];
      const dr = 1 - .6 * dt; vx *= dr; vy *= dr; vz *= dr;
      const sx = vx * dt, sy = vy * dt, sz = vz * dt, px = D.px[j], py = D.px[j + 1], pz = D.px[j + 2];
      D.life[i] -= dt;
      let dead = D.life[i] <= 0;
      if (!dead && cast(px, py, pz, sx, sy, sz, 1)) {
        const hx = px + sx * R.t, hy = py + sy * R.t, hz = pz + sz * R.t, sp = Math.hypot(vx, vy, vz);
        const along = Math.abs(vx * R.nx + vy * R.ny + vz * R.nz) / (sp || 1);             // 1 = в упор, 0 = вскользь
        const base = D.sz[i] * rnd(2.6, 4.2) * (.8 + Math.min(sp, 10) * .05);
        const floor = R.ny > .5;
        decal(hx, hy, hz, R.nx, R.ny, R.nz, vx, vy, vz, floor ? Math.min(base, .085) : base, 1 + (1 - along) * 1.6,
          floor ? [7, 0, 1, 6][Math.random() * 4 | 0] : [1, 7, 2, 0, 6][Math.random() * 5 | 0], floor ? 0 : (sp < 4 ? .8 : .25));
        dead = true;
      }
      if (dead) { // убрать каплю: на её место ставим последнюю
        const l = --D.n;
        if (i !== l) { const k = l * 3; D.px[j] = D.px[k]; D.px[j + 1] = D.px[k + 1]; D.px[j + 2] = D.px[k + 2]; D.vx[j] = D.vx[k]; D.vx[j + 1] = D.vx[k + 1]; D.vx[j + 2] = D.vx[k + 2]; D.life[i] = D.life[l]; D.sz[i] = D.sz[l] }
        continue;
      }
      D.px[j] = px + sx; D.px[j + 1] = py + sy; D.px[j + 2] = pz + sz; D.vx[j] = vx; D.vx[j + 1] = vy; D.vx[j + 2] = vz;
      P[j] = D.px[j]; P[j + 1] = D.px[j + 1]; P[j + 2] = D.px[j + 2]; S[i] = D.sz[i]; A[i] = .95;
      i++;
    }
    for (let i = D.n; i < MAXD; i++) S[i] = 0;
    dro.geometry.attributes.position.needsUpdate = dro.geometry.attributes.aSize.needsUpdate = dro.geometry.attributes.aAlpha.needsUpdate = true;
    dro.geometry.setDrawRange(0, D.n);
    // туман
    const mp = mist.geometry.attributes.position.array, ms = mist.geometry.attributes.aSize.array, ma = mist.geometry.attributes.aAlpha.array;
    for (let i = 0; i < M.n;) {
      const j = i * 3; M.age[i] += dt;
      if (M.age[i] >= M.life[i]) {
        const l = --M.n;
        if (i !== l) { const k = l * 3; mp[j] = mp[k]; mp[j + 1] = mp[k + 1]; mp[j + 2] = mp[k + 2]; M.vx[j] = M.vx[k]; M.vx[j + 1] = M.vx[k + 1]; M.vx[j + 2] = M.vx[k + 2]; M.age[i] = M.age[l]; M.life[i] = M.life[l]; M.s0[i] = M.s0[l]; M.s1[i] = M.s1[l]; M.a0[i] = M.a0[l] }
        continue;
      }
      const u = M.age[i] / M.life[i], dr = 1 - 2.5 * dt;
      M.vx[j] *= dr; M.vx[j + 1] = M.vx[j + 1] * dr - .25 * dt; M.vx[j + 2] *= dr;
      mp[j] += M.vx[j] * dt; mp[j + 1] += M.vx[j + 1] * dt; mp[j + 2] += M.vx[j + 2] * dt;
      ms[i] = M.s0[i] + (M.s1[i] - M.s0[i]) * Math.sqrt(u); ma[i] = M.a0[i] * Math.pow(1 - u, 1.6);
      i++;
    }
    for (let i = M.n; i < MAXM; i++) ms[i] = 0;
    mist.geometry.attributes.position.needsUpdate = mist.geometry.attributes.aSize.needsUpdate = mist.geometry.attributes.aAlpha.needsUpdate = true;
    mist.geometry.setDrawRange(0, M.n);
  }

  function init(sc) {
    if (inited) return; scene = sc; inited = true;
    const geo = new T.PlaneGeometry(1, 1);
    for (let k = 0; k < NV; k++) {
      const mat = new T.MeshLambertMaterial({ map: makeTex(k), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      const mesh = new T.InstancedMesh(geo, mat, PER_VARIANT);
      mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.setColorAt(0, col.setRGB(1, 1, 1));
      scene.add(mesh); variants.push({ mesh, n: 0 });
    }
    dro = makePoints(MAXD, [.36, .02, .02], .55); mist = makePoints(MAXM, [.42, .03, .03], 0);
    dro.visible = mist.visible = false; scene.add(dro, mist);
  }
  // стереть всю кровь (начало нового матча / выход в лобби)
  function clear() {
    for (const V of variants) { V.n = 0; V.mesh.count = 0 }
    D.n = 0; M.n = 0;
  }
  let snap = null; function setSnap(f) { snap = f }
  function setWorld(list) { boxes = list || [] }

  window.Blood = { init, clear, setWorld, setSnap, burst, update, stats: () => ({ decals: variants.reduce((a, v) => a + Math.min(v.n, PER_VARIANT), 0), drops: D.n, mist: M.n }) };
})();
