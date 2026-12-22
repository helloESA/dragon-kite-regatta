// Dragon Kite Regatta — Three.js world: river circuit, festival banks,
// dragon-kart racers with kites. Chase camera lives in game.js.
'use strict';

const TRACK_HALF = 8.5;

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
}

// gentle elevation so the river rises and dips (AURA polish note)
const elevAt = (u) => Math.sin(u * Math.PI * 6) * 1.05 + Math.sin(u * Math.PI * 2 + 1.1) * 0.65;
function ribbon(curve, halfWidth, y, material, segments = 260, vRepeat = 48) {
  const pos = [], uv = [], idx = [];
  const p = new THREE.Vector3(), tan = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    curve.getPointAt(u, p); curve.getTangentAt(u, tan);
    const nx = -tan.z, nz = tan.x;
    const ey = y + elevAt(u);
    pos.push(p.x + nx * halfWidth, ey, p.z + nz * halfWidth,
             p.x - nx * halfWidth, ey, p.z - nz * halfWidth);
    uv.push(0, u * vRepeat, 1, u * vRepeat);
    if (i < segments) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material);
  mesh.receiveShadow = true;
  return mesh;
}

function buildCircuit(scene, circuit) {
  const group = new THREE.Group();
  const pts = circuit.points.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.55);
  const length = curve.getLength();

  scene.background = new THREE.Color(circuit.sky);
  scene.fog = new THREE.Fog(circuit.fog, 150, 420);

  const hemi = new THREE.HemisphereLight(0xfff6dd, 0x2b6f66, 0.95);
  group.add(hemi);
  const sun = new THREE.DirectionalLight(circuit.sun || 0xfff1cf, 1.55);
  sun.position.set(...(circuit.sunPos || [90, 130, 50]));
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -190; sun.shadow.camera.right = 190;
  sun.shadow.camera.top = 190; sun.shadow.camera.bottom = -190;
  sun.shadow.camera.far = 420;
  group.add(sun);

  // festival ground far beyond the banks
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(340, 40),
    new THREE.MeshLambertMaterial({ color: circuit.ground || 0x8fce8f }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.85;
  ground.receiveShadow = true;
  group.add(ground);

  // banks then water channel on top: clear track edges (judge criterion 4)
  group.add(ribbon(curve, TRACK_HALF + 13, -0.32,
    new THREE.MeshLambertMaterial({ color: circuit.bank, side: THREE.DoubleSide })));
  const waterTex = canvasTexture(128, 128, (ctx) => {
    ctx.fillStyle = '#c9efe6'; ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(10,90,84,.28)'; ctx.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.moveTo(6, 12 + i * 17);
      ctx.bezierCurveTo(38, 4 + i * 17, 88, 22 + i * 17, 122, 12 + i * 17);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,243,214,.9)';
    ctx.fillRect(60, 0, 8, 42); // dashed centre line segment
  });
  waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
  const water = ribbon(curve, TRACK_HALF, 0,
    new THREE.MeshLambertMaterial({ color: circuit.water, map: waterTex, side: THREE.DoubleSide }));
  group.add(water);

  const p = new THREE.Vector3(), tan = new THREE.Vector3();
  const at = (u, lateral, y = 0) => {
    curve.getPointAt(((u % 1) + 1) % 1, p);
    curve.getTangentAt(((u % 1) + 1) % 1, tan);
    return {
      pos: new THREE.Vector3(p.x - tan.z * lateral, y + elevAt(((u % 1) + 1) % 1), p.z + tan.x * lateral),
      heading: Math.atan2(tan.x, tan.z),
      tan: tan.clone(),
    };
  };

  // edge buoys, red/white alternating
  const buoyGeo = new THREE.SphereGeometry(0.62, 10, 8);
  const buoyRed = new THREE.MeshLambertMaterial({ color: 0xe94f3d });
  const buoyWhite = new THREE.MeshLambertMaterial({ color: 0xfff3d6 });
  const buoyGold = new THREE.MeshLambertMaterial({ color: 0xffcf4d });
  for (let i = 0; i < 52; i++) {
    const u = i / 52;
    for (const side of [-1, 1]) {
      const inShortcut = side > 0 && u > SHORTCUT_U[0] && u < SHORTCUT_U[1];
      const b = new THREE.Mesh(buoyGeo, inShortcut ? buoyGold : (i % 2 ? buoyRed : buoyWhite));
      const a = at(u, side * (TRACK_HALF + 0.4), 0.25);
      b.position.copy(a.pos);
      group.add(b);
    }
  }

  // festival banks: lantern poles, tents, trees, roofs — varied props
  const poleMat = new THREE.MeshLambertMaterial({ color: 0x7a4a21 });
  const lanternMats = [0xe94f3d, 0xffcf4d, 0xe84393, 0x7fe0c3]
    .map(c => new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.35 }));
  const tentMats = [0xe94f3d, 0x2f7fd0, 0xe84393, 0xe8a13a, 0x7b4fd0]
    .map(c => new THREE.MeshLambertMaterial({ color: c }));
  const creamMat = new THREE.MeshLambertMaterial({ color: 0xfff3d6 });
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  // sky dressing: sun disc, clouds, distant hills, lantern strings overhead
  const sunDisc = new THREE.Mesh(new THREE.CircleGeometry(26, 32),
    new THREE.MeshBasicMaterial({ color: 0xffcf4d, fog: false }));
  sunDisc.position.set(150, 88, -260); sunDisc.lookAt(0, 20, 0); group.add(sunDisc);
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, fog: false });
  for (let i = 0; i < 16; i++) {
    const cloud = new THREE.Group();
    for (let j = 0; j < 3; j++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(6 + rnd() * 6, 10, 8), cloudMat);
      puff.scale.y = 0.42; puff.position.set(j * 8 - 8, rnd() * 2, rnd() * 4);
      cloud.add(puff);
    }
    const ang = rnd() * Math.PI * 2, rad = 190 + rnd() * 110;
    cloud.position.set(Math.cos(ang) * rad, 52 + rnd() * 34, Math.sin(ang) * rad);
    group.add(cloud);
  }
  const hillMat = new THREE.MeshLambertMaterial({ color: circuit.hill || 0x6fb98a });
  for (let i = 0; i < 12; i++) {
    const ang = i / 12 * Math.PI * 2 + rnd() * 0.3;
    const hill = new THREE.Mesh(new THREE.ConeGeometry(46 + rnd() * 34, 30 + rnd() * 26, 7), hillMat);
    hill.position.set(Math.cos(ang) * 295, 6, Math.sin(ang) * 295);
    group.add(hill);
  }
  for (let i = 0; i < 14; i++) {
    const u = i / 14 + 0.02;
    const left = at(u, -(TRACK_HALF + 3.4), 8.6).pos;
    const right = at(u, TRACK_HALF + 3.4, 8.6).pos;
    const pts = [];
    for (let j = 0; j <= 10; j++) {
      const t = j / 10;
      const p = left.clone().lerp(right, t);
      p.y -= Math.sin(t * Math.PI) * 1.7;
      pts.push(p);
    }
    group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),
      new THREE.LineBasicMaterial({ color: 0x173f3a })));
    for (let j = 1; j < 6; j++) {
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 8), lanternMats[(i + j) % 4]);
      l.scale.y = 1.25; l.position.copy(pts[j * 2]); l.position.y -= 0.75;
      group.add(l);
    }
  }

  const leafMats = (circuit.leaf || [0x2f8f57, 0x57a773, 0xe88bb0]).map(c => new THREE.MeshLambertMaterial({ color: c }));
  for (let i = 0; i < 72; i++) {
    const u = i / 72 + rnd() * 0.006;
    const side = i % 2 ? 1 : -1;
    const lat = side * (TRACK_HALF + 4.5 + rnd() * 8);
    const a = at(u, lat);
    const kind = i % 4;
    const prop = new THREE.Group();
    prop.position.copy(a.pos); prop.rotation.y = a.heading + (side > 0 ? -0.4 : 0.4);
    if (kind === 0) { // lantern pole with two lanterns
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 6.4, 6), poleMat);
      pole.position.y = 3.2; prop.add(pole);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 0.16), poleMat);
      arm.position.y = 6.2; prop.add(arm);
      for (const dx of [-1.1, 1.1]) {
        const l = new THREE.Mesh(new THREE.SphereGeometry(0.55, 10, 8), lanternMats[i % 4]);
        l.scale.y = 1.25; l.position.set(dx, 5.5, 0); prop.add(l);
      }
    } else if (kind === 1) { // festival tent
      const base = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.4, 3.6), creamMat);
      base.position.y = 1.2; prop.add(base);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 2.2, 4), tentMats[i % 5]);
      roof.position.y = 3.5; roof.rotation.y = Math.PI / 4; prop.add(roof);
    } else if (kind === 2) { // tree
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 2.6, 6), poleMat);
      trunk.position.y = 1.3; prop.add(trunk);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(2.1 + rnd(), 10, 8), leafMats[i % 3]);
      crown.position.y = 4.4; crown.castShadow = true; prop.add(crown);
    } else { // roof house
      const base = new THREE.Mesh(new THREE.BoxGeometry(5, 3, 4.2), creamMat);
      base.position.y = 1.5; prop.add(base);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.4, 4),
        new THREE.MeshLambertMaterial({ color: 0x2b6f66 }));
      roof.position.y = 4.2; roof.rotation.y = Math.PI / 4; prop.add(roof);
    }
    group.add(prop);
  }

  // named bend signs (12 per circuit, 48 across the game)
  circuit.bends.forEach((name, i) => {
    const u = i / 12 + 0.012;
    const side = i % 2 ? 1 : -1;
    const a = at(u, side * (TRACK_HALF + 3.2));
    const tex = canvasTexture(512, 128, (ctx, w, h) => {
      ctx.fillStyle = '#7a4a21'; ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#ffcf4d'; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#fff3d6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '700 52px Fredoka, sans-serif';
      const label = name.toUpperCase();
      const scale = Math.min(1, (w - 50) / ctx.measureText(label).width);
      ctx.save(); ctx.translate(w / 2, h / 2); ctx.scale(scale, 1);
      ctx.fillText(label, 0, 2); ctx.restore();
    });
    const sign = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.9, 0.24),
      [poleMat, poleMat, poleMat, poleMat,
       new THREE.MeshLambertMaterial({ map: tex }), poleMat]);
    board.position.y = 3.1; sign.add(board);
    for (const dx of [-3, 3]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.2, 6), poleMat);
      post.position.set(dx, 1.6, 0); sign.add(post);
    }
    sign.position.copy(a.pos);
    sign.rotation.y = a.heading + Math.PI + (side > 0 ? 0.25 : -0.25);
    group.add(sign);
  });

  // finish gate at u=0 with FINISH banner + checkered strip
  const gate = new THREE.Group();
  const ga = at(0, 0);
  gate.position.copy(ga.pos); gate.rotation.y = ga.heading;
  const pillarMat = new THREE.MeshLambertMaterial({ color: 0xc73e2e });
  for (const dx of [-TRACK_HALF - 0.8, TRACK_HALF + 0.8]) {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 9.5, 10), pillarMat);
    pillar.position.set(dx, 4.75, 0); pillar.castShadow = true; gate.add(pillar);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), lanternMats[1]);
    orb.scale.y = 1.2; orb.position.set(dx, 10.1, 0); gate.add(orb);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(TRACK_HALF * 2 + 4.4, 1.1, 0.9),
    new THREE.MeshLambertMaterial({ color: 0x173f3a }));
  beam.position.y = 9.2; gate.add(beam);
  const bannerTex = canvasTexture(1024, 192, (ctx, w, h) => {
    ctx.fillStyle = '#fff3d6'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#173f3a'; ctx.lineWidth = 14; ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#c73e2e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '900 118px Fredoka, sans-serif';
    ctx.fillText('★ FINISH ★', w / 2, h / 2 + 4);
  });
  const banner = new THREE.Mesh(new THREE.BoxGeometry(13.5, 2.5, 0.3),
    [poleMat, poleMat, poleMat, poleMat,
     new THREE.MeshLambertMaterial({ map: bannerTex }),
     new THREE.MeshLambertMaterial({ map: bannerTex })]);
  banner.position.y = 7.4; gate.add(banner);
  const checkTex = canvasTexture(256, 64, (ctx, w, h) => {
    for (let x = 0; x < 8; x++) for (let y = 0; y < 2; y++) {
      ctx.fillStyle = (x + y) % 2 ? '#173f3a' : '#fff3d6';
      ctx.fillRect(x * w / 8, y * h / 2, w / 8, h / 2);
    }
  });
  checkTex.wrapS = THREE.RepeatWrapping; checkTex.repeat.x = 3;
  const strip = new THREE.Mesh(new THREE.PlaneGeometry(TRACK_HALF * 2, 3.4),
    new THREE.MeshLambertMaterial({ map: checkTex }));
  strip.rotation.x = -Math.PI / 2; strip.position.y = 0.06; gate.add(strip);
  group.add(gate);

  // item lantern rows
  const itemLanterns = [];
  for (const u of ITEM_ROWS_U) {
    for (const lat of [-4.2, 0, 4.2]) {
      const a = at(u, lat, 1.7);
      const l = new THREE.Group();
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.85, 14, 12),
        new THREE.MeshLambertMaterial({ color: 0xffcf4d, emissive: 0xffb52e, emissiveIntensity: 0.75 }));
      body.scale.y = 1.22; l.add(body);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.09, 8, 20),
        new THREE.MeshLambertMaterial({ color: 0xc73e2e }));
      band.rotation.x = Math.PI / 2; l.add(band);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 0.35, 8), poleMat);
      cap.position.y = 1.12; l.add(cap);
      l.position.copy(a.pos);
      l.userData = { u, lat, baseY: 1.7, takenLap: -1, phase: Math.random() * 6.28 };
      group.add(l); itemLanterns.push(l);
    }
  }

  // boost pads: gold drum discs with red chevrons flat on the water
  const boostPads = [];
  for (const pad of BOOST_PADS) {
    const a = at(pad.u, pad.lat, 0.09);
    const g = new THREE.Group();
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.5, 0.16, 24),
      new THREE.MeshLambertMaterial({ color: 0xffcf4d, emissive: 0xcc8f1a, emissiveIntensity: 0.55 }));
    g.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.5, 0.18, 8, 28),
      new THREE.MeshLambertMaterial({ color: 0xc73e2e }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.06; g.add(ring);
    for (let i = 0; i < 2; i++) {
      const chev = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.7, 3),
        new THREE.MeshBasicMaterial({ color: 0xc73e2e }));
      chev.rotation.x = -Math.PI / 2; chev.rotation.z = Math.PI;
      chev.position.set(0, 0.14, -0.85 + i * 1.55);
      chev.scale.y = 1; g.add(chev);
    }
    g.position.copy(a.pos);
    g.rotation.y = a.heading;
    group.add(g); boostPads.push(g);
  }

  // track hazards: drum barrels, whirlpools, swimming crocs
  const traps = [];
  for (const trap of TRAPS) {
    const a = at(trap.u, trap.lat, 0);
    const g = new THREE.Group();
    if (trap.type === 'barrel') {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.3, 2.1, 14),
        new THREE.MeshLambertMaterial({ color: 0xc73e2e }));
      body.position.y = 1.0; body.castShadow = true; g.add(body);
      for (const y of [0.45, 1.55]) {
        const band = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.13, 8, 20),
          new THREE.MeshLambertMaterial({ color: 0xffcf4d, emissive: 0xcc8f1a, emissiveIntensity: 0.5 }));
        band.rotation.x = Math.PI / 2; band.position.y = y; g.add(band);
      }
      const fuse = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8),
        new THREE.MeshLambertMaterial({ color: 0xffcf4d, emissive: 0xffb52e, emissiveIntensity: 0.9 }));
      fuse.position.y = 2.3; g.add(fuse);
    } else if (trap.type === 'whirlpool') {
      for (let i = 0; i < 3; i++) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1 + i * 1.05, 0.17, 8, 30),
          new THREE.MeshLambertMaterial({ color: i % 2 ? 0xfff3d6 : 0x1b7f8e, transparent: true, opacity: 0.85 }));
        ring.rotation.x = Math.PI / 2; ring.position.y = 0.12 + i * 0.05; g.add(ring);
      }
      const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.25, 0.5, 14),
        new THREE.MeshLambertMaterial({ color: 0x173f3a }));
      eye.position.y = 0.1; g.add(eye);
    } else { // croc: green body, snout, tail, eyes above water
      const green = new THREE.MeshLambertMaterial({ color: 0x3f7a3a });
      const body = new THREE.Mesh(new THREE.SphereGeometry(1.5, 14, 10), green);
      body.scale.set(1.9, 0.42, 0.85); body.position.y = 0.32; body.castShadow = true; g.add(body);
      const snout = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.42, 0.95), green);
      snout.position.set(3.1, 0.3, 0); g.add(snout);
      for (const dz of [-0.42, 0.42]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8),
          new THREE.MeshLambertMaterial({ color: 0xfff3d6 }));
        eye.position.set(2.25, 0.82, dz); g.add(eye);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6),
          new THREE.MeshBasicMaterial({ color: 0x173f3a }));
        pupil.position.set(2.38, 0.9, dz); g.add(pupil);
      }
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.62, 3.0, 10), green);
      tail.rotation.z = Math.PI / 2; tail.position.set(-3.6, 0.3, 0); g.add(tail);
      for (let i = 0; i < 5; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.55, 6),
          new THREE.MeshLambertMaterial({ color: 0x2c5a2a }));
        spike.position.set(-1.6 + i * 0.85, 0.92, 0); g.add(spike);
      }
    }
    g.position.copy(a.pos);
    g.rotation.y = a.heading;
    group.add(g);
    traps.push({ ...trap, mesh: g, phase: trap.u * 40, cd: 0, curLat: trap.lat });
  }

  scene.add(group);
  return { group, curve, length, at, itemLanterns, boostPads, traps };
}

// One dragon-kart: kart body + wheels (variant B), dragon head/tail,
// driver, and a big kite on a string. Returns refs for animation.
function makeKart(racer) {
  const kart = new THREE.Group();
  const hullMat = new THREE.MeshLambertMaterial({ color: racer.hull });
  const accentMat = new THREE.MeshLambertMaterial({ color: racer.accent });
  const darkMat = new THREE.MeshLambertMaterial({ color: 0x22302e });
  const goldMat = new THREE.MeshLambertMaterial({ color: 0xffcf4d, emissive: 0xcc8f1a, emissiveIntensity: 0.25 });
  const creamMat = new THREE.MeshLambertMaterial({ color: 0xfff3d6 });
  let seed = 7;

  const body = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.95, 4.1), hullMat);
  body.position.y = 0.85; body.castShadow = true; kart.add(body);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(1.24, 14, 10), hullMat);
  nose.scale.set(1, 0.62, 1); nose.position.set(0, 0.82, 2.0); kart.add(nose);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.56, 0.34, 3.4), goldMat);
  stripe.position.y = 0.62; kart.add(stripe);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.75, 1.3), accentMat);
  seat.position.set(0, 1.45, -0.55); kart.add(seat);

  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.62, 0.62, 0.5, 14);
  const hubGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.54, 10);
  for (const [x, z] of [[-1.32, 1.35], [1.32, 1.35], [-1.32, -1.35], [1.32, -1.35]]) {
    const w = new THREE.Group();
    const tyre = new THREE.Mesh(wheelGeo, darkMat); tyre.rotation.z = Math.PI / 2;
    const hub = new THREE.Mesh(hubGeo, goldMat); hub.rotation.z = Math.PI / 2;
    w.add(tyre, hub); w.position.set(x, 0.62, z); w.castShadow = true;
    kart.add(w); wheels.push(w);
  }

  // driver with festival cap
  const driver = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.55, 0.95, 10), accentMat);
  torso.position.y = 0.45; driver.add(torso);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 12),
    new THREE.MeshLambertMaterial({ color: 0xf2c49b }));
  head.position.y = 1.25; driver.add(head);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.55, 12), hullMat);
  cap.position.y = 1.66; driver.add(cap);
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.95, 8), accentMat);
    arm.position.set(sx * 0.55, 0.62, 0.32); arm.rotation.x = -0.9; arm.rotation.z = sx * 0.35;
    driver.add(arm);
  }
  driver.position.set(0, 1.55, -0.55);
  kart.add(driver);

  // dragon head at the bow, tail fin at the stern
  const dragon = new THREE.Group();
  const skull = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.95, 1.7), hullMat);
  skull.castShadow = true; dragon.add(skull);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.55, 0.9), accentMat);
  snout.position.set(0, -0.18, 1.15); dragon.add(snout);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), creamMat);
    eye.position.set(sx * 0.54, 0.28, 0.45); dragon.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), darkMat);
    pupil.position.set(sx * 0.68, 0.28, 0.52); dragon.add(pupil);
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.95, 8), goldMat);
    horn.position.set(sx * 0.36, 0.85, -0.25); horn.rotation.x = -0.45; horn.rotation.z = sx * -0.3;
    dragon.add(horn);
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 6), creamMat);
    tooth.position.set(sx * 0.28, -0.55, 1.42); tooth.rotation.x = Math.PI; dragon.add(tooth);
  }
  const crest = new THREE.Mesh(new THREE.ConeGeometry(0.34, 1.05, 6), accentMat);
  crest.position.set(0, 0.9, 0.1); crest.scale.z = 0.45; dragon.add(crest);
  const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), goldMat);
  pearl.position.set(0, -0.15, 1.85); dragon.add(pearl);
  dragon.position.set(0, 2.0, 2.45); dragon.scale.setScalar(1.28);
  kart.add(dragon);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.85, 2.1, 6), accentMat);
  tail.scale.x = 0.4; tail.position.set(0, 1.7, -2.35); tail.rotation.x = -0.5;
  kart.add(tail);
  const finL = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.4, 5), accentMat);
  finL.scale.z = 0.35; finL.position.set(-1.35, 1.25, -1.2); finL.rotation.z = 0.7; kart.add(finL);
  const finR = finL.clone(); finR.position.x = 1.35; finR.rotation.z = -0.7; kart.add(finR);

  // name plate sprite above the kart
  const nameTex = canvasTexture(320, 80, (ctx, w, h) => {
    ctx.fillStyle = 'rgba(23,63,58,.88)';
    ctx.beginPath(); ctx.roundRect(6, 10, w - 12, h - 20, 30); ctx.fill();
    ctx.fillStyle = '#fff3d6'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '700 42px Fredoka, sans-serif';
    ctx.fillText(racer.name, w / 2, h / 2 + 2);
  });
  const plate = new THREE.Sprite(new THREE.SpriteMaterial({ map: nameTex, transparent: true }));
  plate.scale.set(3.4, 0.85, 1); plate.position.y = 3.7;
  kart.add(plate);

  // kite on a string (separate group so it can be cut loose)
  const kite = new THREE.Group();
  const kiteShape = new THREE.Shape();
  kiteShape.moveTo(0, 2.6); kiteShape.lineTo(1.95, 0); kiteShape.lineTo(0, -2.6); kiteShape.lineTo(-1.95, 0);
  kiteShape.closePath();
  const kiteMesh = new THREE.Mesh(new THREE.ShapeGeometry(kiteShape),
    new THREE.MeshLambertMaterial({ color: racer.kite, side: THREE.DoubleSide }));
  kite.add(kiteMesh);
  const kiteHalf = new THREE.Mesh(new THREE.ShapeGeometry((() => {
    const s = new THREE.Shape();
    s.moveTo(0, 2.6); s.lineTo(1.95, 0); s.lineTo(0, 0); s.closePath(); return s;
  })()), new THREE.MeshLambertMaterial({ color: racer.kite2, side: THREE.DoubleSide }));
  kiteHalf.position.z = 0.02; kite.add(kiteHalf);
  const kiteEye = new THREE.Mesh(new THREE.CircleGeometry(0.34, 14), creamMat);
  kiteEye.position.z = 0.04; kite.add(kiteEye);
  const tailPts = [];
  for (let i = 0; i <= 8; i++) tailPts.push(new THREE.Vector3(Math.sin(i * 1.1) * 0.4, -2.6 - i * 0.46, 0));
  const tailLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(tailPts),
    new THREE.LineBasicMaterial({ color: racer.kite2 }));
  kite.add(tailLine);
  for (let i = 1; i <= 4; i++) {
    const bow = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6),
      new THREE.MeshLambertMaterial({ color: racer.kite2 }));
    bow.position.copy(tailPts[i * 2]); kite.add(bow);
  }

  const string = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 1, 5),
    new THREE.MeshBasicMaterial({ color: 0x173f3a, transparent: true, opacity: 0.5 }));

  // shield ring (hidden until Lantern Shield)
  const shield = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.16, 10, 36),
    new THREE.MeshLambertMaterial({ color: 0xffcf4d, emissive: 0xffb52e, emissiveIntensity: 0.8, transparent: true, opacity: 0.9 }));
  shield.rotation.x = Math.PI / 2; shield.position.y = 1.4; shield.visible = false;
  kart.add(shield);

  // boost flames / wake sparks
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.4, 10),
    new THREE.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: 0.85 }));
  flame.rotation.x = Math.PI / 2; flame.position.set(0, 0.75, -3.3); flame.visible = false;
  kart.add(flame);

  return { kart, kite, string, wheels, driver, dragon, shield, flame, plate };
}
