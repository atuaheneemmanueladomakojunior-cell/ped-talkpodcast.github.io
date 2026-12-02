/* PED-Talk 3D listening gear. Isolated to the Home greeting row. */
(function () {
  'use strict';
  const KEY = 'pedtalk-gear-v2';
  const GEAR = [
    {id:'graphite',kind:'headphones',label:'Graphite',glow:'#2fbf71',glowRgb:'47,191,113',swatch:'#3a4048',body:0x2b3037,metal:.55,rough:.34,pad:0x15191c,accent:0xb9c0c8,mark:'R'},
    {id:'earbuds',kind:'earbuds',label:'White AirPods',glow:'#7fb6ff',glowRgb:'127,182,255',swatch:'#e8ecef'},
    {id:'earbuds-black',kind:'earbuds',label:'Black AirPods',glow:'#9ca3af',glowRgb:'156,163,175',swatch:'#17191d'},
    {id:'speaker',kind:'speaker',label:'Speaker',glow:'#ff9a3c',glowRgb:'255,154,60',swatch:'#2d3238'}
  ];
  const $ = id => document.getElementById(id);
  const card = document.querySelector('.home-greeting-row');
  const picker = $('homeGearPicker');
  const status = $('homeGearStatus');
  const canvas = $('homeGearStage');
  if (!card || !picker || !status || !canvas) return;

  // The first unlock is always the Starter Earbud (0–5 listening hours).
  let selection = {id:'earbuds',mode:'manual'};
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved && typeof saved === 'object' && GEAR.some(g => g.id === saved.id)) selection.id = saved.id;
  } catch (_) {}
  let lastHeadphone = GEAR.find(g => g.id === selection.id && g.kind === 'headphones')?.id || 'graphite';

  function getGear(id) { return GEAR.find(g => g.id === id) || null; }
  function saveSelection() {
    try { localStorage.setItem(KEY, JSON.stringify(selection)); } catch (_) {}
  }
  function renderPicker() {
    picker.replaceChildren();
    const indicator = document.createElement('span');
    indicator.className = 'gear-auto';
    indicator.setAttribute('aria-live', 'polite');
    indicator.textContent = selection.id === 'earbuds' || selection.id === 'earbuds-black' ? 'Starter Earbud · 0–5 listening hours' : 'Your selected listening gear';
    picker.append(indicator);
    // Both original earbud designs remain selectable within the Starter Earbud stage.
    for (const gear of GEAR.filter(item => item.kind === 'earbuds')) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'gear-choice';
      button.textContent = gear.label;
      button.setAttribute('aria-pressed', String(selection.id === gear.id));
      button.addEventListener('click', () => setGear(gear.id, 'manual'));
      picker.append(button);
    }
  }

  function setGear(id, mode, note) {
    const gear = getGear(id);
    if (!gear) return;
    selection.id = id;
    if (mode) selection.mode = mode;
    if (gear.kind === 'headphones') lastHeadphone = id;
    saveSelection();
    renderPicker();
    card.style.setProperty('--home-gear-glow', gear.glow);
    card.style.setProperty('--home-gear-glow-rgb', gear.glowRgb);
    if (stage && levelOneActive) stage.show(id);
    status.textContent = note || (selection.mode === 'auto' ? 'Auto-detect · showing ' + gear.label : 'Showing ' + gear.label + ' · drag sideways to rotate');
  }

  function matchOutput(label) {
    const name = String(label || '').toLowerCase();
    if (/airpod|bud|pods|tws|wf-/.test(name)) return 'earbuds';
    if (/(speaker|jbl|boat|boom|soundbar|charge|flip|echo)/.test(name) && !/speakerphone/.test(name)) return 'speaker';
    if (/b&o|beo|bang|olufsen/.test(name)) return 'gold';
    if (/sony|wh-/.test(name)) return 'crimson';
    if (/head(set|phone)|studio|bose|over|hands-free|bluetooth/.test(name)) return lastHeadphone;
    return null;
  }
  async function detectOutput(ask) {
    const media = navigator.mediaDevices;
    if (!media || !media.enumerateDevices) {
      status.textContent = 'This browser cannot name audio devices. Pick your gear above.';
      return;
    }
    if (ask && media.getUserMedia) {
      status.textContent = 'Allow audio access once so the browser can read device names…';
      try {
        const stream = await media.getUserMedia({audio:true});
        stream.getTracks().forEach(track => track.stop());
      } catch (_) {
        status.textContent = 'Permission was not granted. You can still choose your gear above.';
        return;
      }
    }
    try {
      const outputs = (await media.enumerateDevices()).filter(device => device.kind === 'audiooutput' && device.label);
      for (const output of outputs) {
        const label = output.label.replace(/^default\s*-\s*/i, '');
        const id = matchOutput(label);
        if (id) { setGear(id, 'auto', 'Connected output · ' + label); return; }
      }
      status.textContent = 'No named output found. Pick your gear above.';
    } catch (_) {
      status.textContent = 'Detection failed. Pick your gear above.';
    }
  }

  let stage = null, levelOneActive = false;
  function createStage() {
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!window.THREE) return null;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
    } catch (_) { return null; }
    renderer.setClearColor(0x000000,0);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32,1,.1,50);
    camera.position.set(0,.12,6.25);
    camera.lookAt(0,0,0);
    const room = new THREE.Scene();
    room.add(new THREE.Mesh(new THREE.BoxGeometry(24,24,24),new THREE.MeshBasicMaterial({color:0x14171a,side:THREE.BackSide})));
    function softbox(w,h,x,y,z,intensity,color) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color(color || 0xffffff).multiplyScalar(intensity),side:THREE.DoubleSide}));
      panel.position.set(x,y,z); panel.lookAt(0,0,0); room.add(panel);
    }
    softbox(9,5,0,9,3,7); softbox(4,9,-8,1,4,5); softbox(3,8,8,2,-3,4,0xdfeaff); softbox(10,3,0,-8,2,1.4,0xffe9cf); softbox(6,6,0,2,-9,2.5);
    let pmrem;
    try { pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(room,.035).texture; pmrem.dispose(); } catch (_) {}
    scene.add(new THREE.HemisphereLight(0xf4f7ff,0x27342d,1.05));
    const key = new THREE.DirectionalLight(0xffffff,1.05); key.position.set(3,5,6); key.castShadow = true; scene.add(key);
    const fill = new THREE.DirectionalLight(0xc8dcff,.62); fill.position.set(-5,1,4); scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff,.85); rim.position.set(1,3,-5); scene.add(rim);
    const pivot = new THREE.Group(); scene.add(pivot);
    const material = (color,metalness,roughness) => new THREE.MeshPhysicalMaterial({color,metalness,roughness,clearcoat:metalness < .7 ? .55 : .15,clearcoatRoughness:.22});
    function markTexture(letter) {
      const art = document.createElement('canvas'); art.width = art.height = 128;
      const context = art.getContext('2d');
      context.fillStyle = '#d6dde3'; context.font = '700 92px system-ui,sans-serif';
      context.textAlign = 'center'; context.textBaseline = 'middle'; context.fillText(letter,64,66);
      const texture = new THREE.CanvasTexture(art); texture.encoding = THREE.sRGBEncoding;
      return texture;
    }
    function makeHeadphones(spec) {
      const group = new THREE.Group();
      const shellMat = material(spec.body,spec.metal,spec.rough);
      const padMat = material(spec.pad,0,.85);
      const trimMat = material(spec.accent,.7,.3);
      const band = new THREE.Mesh(new THREE.TorusGeometry(1.1,.105,18,64,Math.PI),shellMat);
      band.position.y=.62; group.add(band);
      const cushion = new THREE.Mesh(new THREE.TorusGeometry(1.1,.145,18,64,Math.PI),padMat);
      cushion.rotation.z=Math.PI/2-.575; cushion.position.y=.62; group.add(cushion);
      [-1,1].forEach(side => {
        const cup = new THREE.Group();
        const profile = [[0,.17],[.42,.17],[.55,.13],[.61,.06],[.61,-.08],[.55,-.16],[.44,-.18],[0,-.18]].map(pair => new THREE.Vector2(pair[0],pair[1]));
        const shell = new THREE.Mesh(new THREE.LatheGeometry(profile,64),shellMat);
        shell.rotation.z=Math.PI/2; cup.add(shell);
        const face = new THREE.Mesh(new THREE.CylinderGeometry(.46,.46,.055,56),trimMat);
        face.rotation.z=Math.PI/2; face.position.x=side*.19; cup.add(face);
        if (spec.mark) {
          const mark = new THREE.Mesh(new THREE.CircleGeometry(.17,32),new THREE.MeshBasicMaterial({map:markTexture(spec.mark),transparent:true,depthWrite:false}));
          mark.rotation.y=side*Math.PI/2; mark.position.x=side*.225; cup.add(mark);
        }
        const rim = new THREE.Mesh(new THREE.TorusGeometry(.43,.035,14,48),trimMat);
        rim.rotation.y=Math.PI/2; rim.position.x=side*.225; cup.add(rim);
        const cushionRing = new THREE.Mesh(new THREE.TorusGeometry(.42,.16,20,48),padMat);
        cushionRing.rotation.y=Math.PI/2; cushionRing.position.x=-side*.22; cup.add(cushionRing);
        const foam = new THREE.Mesh(new THREE.CylinderGeometry(.37,.37,.045,40),material(0x0c0d0f,0,1));
        foam.rotation.z=Math.PI/2; foam.position.x=-side*.2; cup.add(foam);
        cup.position.set(side*1.2,0,0); group.add(cup);
        const hinge = new THREE.Mesh(new THREE.BoxGeometry(.16,.3,.2),shellMat);
        hinge.position.set(side*1.16,.55,0); group.add(hinge);
      });
      group.position.y=-.58;
      return group;
    }
    function makeEarbuds() {
      const group = new THREE.Group();
      const white = material(0xe8edf0,.12,.32);
      const caseBody = new THREE.Mesh(new THREE.CylinderGeometry(.8,.8,.5,56),white); group.add(caseBody);
      const lid = new THREE.Mesh(new THREE.SphereGeometry(.8,36,20,0,Math.PI*2,0,Math.PI/2),white); lid.scale.y=.4; lid.position.y=.25; group.add(lid);
      [-1,1].forEach(side => {
        const bud = new THREE.Group();
        const head = new THREE.Mesh(new THREE.SphereGeometry(.25,28,20),white); bud.add(head);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.58,20),white); stem.position.y=-.38; bud.add(stem);
        bud.position.set(side*.42,.95,0); bud.rotation.z=-side*.25; group.add(bud);
      });
      return group;
    }
    function makeSpeaker() {
      const group = new THREE.Group(), body = material(0x2c3036,.1,.9), ringMat = material(0xff9a3c,.45,.38);
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(.62,.62,1.9,56),body); tube.rotation.z=Math.PI/2; group.add(tube);
      [-1,1].forEach(side => {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(.64,.64,.12,48),material(0x15171a,.3,.5));
        cap.rotation.z=Math.PI/2; cap.position.x=side*.98; group.add(cap);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(.5,.035,14,48),ringMat);
        ring.rotation.y=Math.PI/2; ring.position.x=side*1.05; group.add(ring);
      });
      const strap = new THREE.Mesh(new THREE.TorusGeometry(.66,.05,14,48,Math.PI),ringMat); strap.position.y=.02; group.add(strap);
      return group;
    }
    const loaded = {};
    let currentId = 'level-zero', model = null, modelIsGlb = false;
    function disposeModel(object) {
      object.traverse(node => {
        if (node.geometry) node.geometry.dispose();
        if (node.material) (Array.isArray(node.material) ? node.material : [node.material]).forEach(mat => { if (mat.map) mat.map.dispose(); mat.dispose(); });
      });
    }
    function loadGlb(id) {
      if (!THREE.GLTFLoader) return;
      try {
        const modelFile = id === 'earbuds-black' ? 'earbuds-black.glb' : id + '.glb';
        new THREE.GLTFLoader().load('./models/'+modelFile, gltf => {
          const object = gltf.scene;
          // The source GLBs include studio backdrop planes. Keep the authored product meshes,
          // but remove only the backdrop so the earbuds float cleanly in the app's own scene.
          const backdrops = [];
          object.traverse(node => {
            if (node.name && /^(backdrop|background|studio[_ -]?background)$/i.test(node.name.trim())) backdrops.push(node);
          });
          backdrops.forEach(node => { if (node.parent) node.parent.remove(node); });
          // Normalize every authored GLB into the same display envelope. A single uniform
          // scale (never separate X/Y/Z scaling) keeps each model's original proportions.
          // Centering the measured bounds also prevents off-origin source files from appearing
          // larger or clipped simply because their pivot was authored elsewhere.
          const bounds = new THREE.Box3().setFromObject(object);
          const size = bounds.getSize(new THREE.Vector3());
          const center = bounds.getCenter(new THREE.Vector3());
          const longestAxis = Math.max(size.x, size.y, size.z);
          if (!Number.isFinite(longestAxis) || longestAxis <= 0) {
            console.warn('[PED-Talk gear] Skipping model with invalid dimensions:', id, size);
            return;
          }
          // Fit the product to the actual greeting-stage height, not a fixed global size.
          // This keeps compact earbuds elegant on phones and larger gear balanced on desktop.
          const stageHeight = Math.max(110, canvas.clientHeight || 150);
          const targetExtent = Math.min(2.55, Math.max(1.8, stageHeight * 0.0145));
          const uniformScale = targetExtent / longestAxis;
          object.position.sub(center);
          object.traverse(node => {
            if (!node.isMesh) return;
            node.castShadow = true; node.receiveShadow = true;
            const mats = Array.isArray(node.material) ? node.material : [node.material];
            mats.forEach(mat => { if (mat && 'envMapIntensity' in mat) mat.envMapIntensity = 1.15; });
          });
          const holder = new THREE.Group(); holder.add(object);
          holder.scale.setScalar(uniformScale);
          loaded[id] = holder;
          if (currentId === id) swap(id);
        }, undefined, () => { if (currentId === id) status.textContent = 'The 3D model could not load. Check your connection and refresh.'; });
      } catch (_) {}
    }
    window.PEDTalkShowLevelZero = () => { levelOneActive = false; stage && stage.show('level-zero'); };
    window.PEDTalkShowLevelOne = () => { levelOneActive = true; stage && stage.show(selection.id); };
    loadLevelZeroSeed();
    GEAR.forEach(gear => loadGlb(gear.id));
    function loadLevelZeroSeed() {
      if (!THREE.GLTFLoader) return;
      new THREE.GLTFLoader().load('./models/level-zero/sprouting_seed.glb', gltf => {
        const object = gltf.scene;
        // Warm, restrained studio reflections give the shell the layered
        // amber-to-espresso depth visible in the uploaded coffee reference.
        const seedWarmKey = new THREE.PointLight(0xC87835, 0.92, 6.0, 2);
        seedWarmKey.position.set(-1.55, 2.0, 2.6);
        object.add(seedWarmKey);
        const seedWarmFill = new THREE.PointLight(0x91451F, 0.34, 5.0, 2);
        seedWarmFill.position.set(1.8, -0.7, 2.2);
        object.add(seedWarmFill);
        const seedAmberRim = new THREE.PointLight(0xE0782C, 0.48, 5.2, 2);
        seedAmberRim.position.set(-2.1, -1.25, -1.7);
        object.add(seedAmberRim);
        // Colour-only treatment: retain the model geometry and every authored
        // material property; tint just the seed shell and young shoot.
        object.traverse(node => {
          if (!node.isMesh || !node.material) return;
          const part = (node.name || '').trim().toLowerCase();
          const mats = Array.isArray(node.material) ? node.material : [node.material];
          // Keep the seed clean and minimal: hide the authored spiral wisps and
          // both blue orbit rings, without touching the seed, crack or sprout.
          if (part.startsWith('wisp_') || mats.some(mat => /^ring_teal$/i.test(mat.name || ''))) {
            node.visible = false;
            return;
          }
          // The split/crack is a darker chocolate seam, not an orange light.
          // Keep it visibly deeper than the surrounding cocoa shell.
          if (part === 'seed_innerglow' || mats.some(mat => /crack[_ -]?glow/i.test(mat.name || ''))) {
            mats.forEach(mat => {
              mat.color.set('#100400');
              mat.emissive.set('#020000');
              mat.emissiveIntensity = 0.025;
              mat.roughness = 0.58;
              mat.metalness = 0.0;
            });
            return;
          }
          if (part === 'seed' || mats.some(mat => /seed[_ -]?shell/i.test(mat.name || ''))) {
            mats.forEach(mat => {
              // Deep Ghanaian cocoa-chocolate coat: dark brown body, deep espresso
              // undertones, and a restrained natural satin sheen. Keep
              // the authored shell geometry, UVs, maps and seam details intact.
              // Keep the shell cocoa-dark rather than reddish or caramel:
              // no orange cast, no bright lacquer or pale specular wash.
              if (mat.color) mat.color.set('#200A04');
              // The GLB's original shell emits bright white at 2.2 strength;
              // remove that wash so the studio reflections reveal the brown.
              if (mat.emissive) mat.emissive.set('#050100');
              if ('emissiveIntensity' in mat) mat.emissiveIntensity = 0.055;
              if ('roughness' in mat) mat.roughness = 0.46;
              if ('metalness' in mat) mat.metalness = 0.015;
              if ('clearcoat' in mat) mat.clearcoat = 0.28;
              if ('clearcoatRoughness' in mat) mat.clearcoatRoughness = 0.34;
              if ('specularIntensity' in mat) mat.specularIntensity = 1;
              if (mat.specularColor && mat.specularColor.set) mat.specularColor.set('#75452E');
              // Add a restrained, baked-in shader gradient: espresso shadows at
              // the base, rich cocoa through the body, and a warm roasted-cocoa
              // sheen near the crown. This changes colour only, never geometry.
              if (node.geometry && node.geometry.attributes && node.geometry.attributes.position) {
                if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
                const bounds = node.geometry.boundingBox;
                const minY = bounds ? bounds.min.y : -1;
                const maxY = bounds ? bounds.max.y : 1;
                mat.onBeforeCompile = shader => {
                  shader.uniforms.pedCocoaMinY = { value: minY };
                  shader.uniforms.pedCocoaMaxY = { value: maxY };
                  shader.vertexShader = shader.vertexShader
                    .replace('#include <common>', '#include <common>\nvarying float vPedCocoaHeight;')
                    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPedCocoaHeight = position.y;');
                  shader.fragmentShader = shader.fragmentShader
                    .replace('#include <common>', '#include <common>\nvarying float vPedCocoaHeight;\nuniform float pedCocoaMinY;\nuniform float pedCocoaMaxY;')
                    .replace('#include <color_fragment>', `#include <color_fragment>
                      float pedCocoaT = clamp((vPedCocoaHeight - pedCocoaMinY) / max(0.0001, pedCocoaMaxY - pedCocoaMinY), 0.0, 1.0);
                      vec3 pedCocoaGradient = mix(vec3(0.68, 0.53, 0.44), vec3(1.08, 0.88, 0.73), smoothstep(0.04, 0.96, pedCocoaT));
                      float pedCocoaSheen = pow(max(0.0, 1.0 - abs(pedCocoaT - 0.72) * 5.0), 5.0);
                      diffuseColor.rgb *= pedCocoaGradient * (1.0 + pedCocoaSheen * 0.075);
                    `);
                };
                mat.customProgramCacheKey = () => 'pedtalk-cocoa-gradient-v1';
              }
              mat.needsUpdate = true;
            });
          } else if (part === 'sprout' || part === 'plumule' || mats.some(mat => /^sprout$/i.test(mat.name || ''))) {
            mats.forEach(mat => {
              if (mat.color) mat.color.set('#3F914D');
              // Keep a restrained green glow while allowing the leaf colour to read.
              if (mat.emissive) mat.emissive.set('#123A1B');
              if ('emissiveIntensity' in mat) mat.emissiveIntensity = 0.16;
              mat.needsUpdate = true;
            });
          } else if (part.startsWith('wisp_') || mats.some(mat => /^wisp_/i.test(mat.name || ''))) {
            // The seven spiral spirit-like strands become vivid warm orange.
            mats.forEach(mat => {
              if (mat.color) mat.color.set('#FF8A24');
              if (mat.emissive) mat.emissive.set('#FF5A0A');
              if ('emissiveIntensity' in mat) mat.emissiveIntensity = 1.65;
              if ('roughness' in mat) mat.roughness = 0.34;
              mat.needsUpdate = true;
            });
          } else if (mats.some(mat => /^Ring_Teal$/i.test(mat.name || ''))) {
            // Replace the pale cyan/teal ring and halo with a saturated deep blue.
            mats.forEach(mat => {
              if (mat.color) mat.color.set('#020824');
              if (mat.emissive) mat.emissive.set('#06145E');
              if ('emissiveIntensity' in mat) mat.emissiveIntensity = 0.72;
              mat.needsUpdate = true;
            });
          }
        });
        // Remove only the giant ground plane. Keep the authored rings, orbit halo,
        // seed, inner glow, sprout and all seven wisps.
        const floorNodes = [];
        object.traverse(node => {
          if (node.isMesh && /^floor$/i.test((node.name || '').trim())) floorNodes.push(node);
        });
        floorNodes.forEach(node => { if (node.parent) node.parent.remove(node); });
        object.updateMatrixWorld(true);
        const bounds = new THREE.Box3().setFromObject(object);
        const size = bounds.getSize(new THREE.Vector3());
        const center = bounds.getCenter(new THREE.Vector3());
        const longestAxis = Math.max(size.x, size.y, size.z);
        if (!Number.isFinite(longestAxis) || longestAxis <= 0) return;
        // Fit the complete visible composition to the portrait stage using one
        // uniform scale. Bounds are measured after removing the 80 x 80 floor.
        const stageHeight = Math.max(150, canvas.clientHeight || 180);
        const targetExtent = Math.min(2.45, Math.max(2.05, stageHeight * 0.0145));
        object.position.sub(center);
        const holder = new THREE.Group();
        holder.add(object);
        holder.scale.setScalar(targetExtent / longestAxis);
        loaded['level-zero'] = holder;
        if (currentId === 'level-zero') swap('level-zero');
      }, undefined, () => {
        if (currentId === 'level-zero') status.textContent = 'The Level 0 seed model could not load. Refresh and try again.';
      });
    }
    function build(id) {
      currentId = id;
      if (loaded[id]) return loaded[id].clone(true);
      return new THREE.Group();
    }
    function swap(id) {
      if (model) { pivot.remove(model); if (!modelIsGlb) disposeModel(model); }
      modelIsGlb = !!loaded[id];
      model = build(id); pivot.add(model);
    }
    let rotation = -.7, velocity = 0, dragging = false, lastX = 0, samples = [], intro = null, scale = 1, targetScale = 1, pending = null, previousTime = 0;
    function startIntro() { intro = reducedMotion ? null : {elapsed:0,from:rotation}; }
    function pointerDown(event) {
      dragging = true; intro = null; velocity = 0; lastX = event.clientX;
      samples = [{time:performance.now(),x:event.clientX}];
      try { canvas.setPointerCapture(event.pointerId); } catch (_) {}
    }
    function pointerMove(event) {
      if (!dragging) return;
      const dx = event.clientX-lastX; lastX = event.clientX; rotation += dx*.012;
      const now = performance.now(); samples.push({time:now,x:event.clientX});
      while (samples.length > 2 && now-samples[0].time > 90) samples.shift();
    }
    function pointerUp() {
      if (!dragging) return;
      dragging = false; velocity = 0;
      const now = performance.now(), first = samples[0], last = samples[samples.length-1];
      if (first && last && last.time > first.time && now-last.time < 70) {
        velocity = (last.x-first.x)/((last.time-first.time)/1000)*.012;
        velocity = Math.max(-32,Math.min(32,velocity));
      }
    }
    canvas.addEventListener('pointerdown',pointerDown);
    canvas.addEventListener('pointermove',pointerMove);
    canvas.addEventListener('pointerup',pointerUp);
    canvas.addEventListener('pointercancel',pointerUp);
    function resize() {
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width,height,false);
      camera.aspect = width/height; camera.updateProjectionMatrix();
    }
    if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
    else window.addEventListener('resize',resize);
    resize();
    function frame(time) {
      requestAnimationFrame(frame);
      const dt = Math.min((time-previousTime)/1000 || 0,.05); previousTime = time;
      if (intro && !dragging) {
        intro.elapsed += dt;
        const progress = Math.min(intro.elapsed/2.4,1);
        rotation = intro.from + Math.PI*2*(1-Math.pow(1-progress,3));
        if (progress >= 1) intro = null;
      } else if (!dragging) {
        if (Math.abs(velocity) > .02) { rotation += velocity*dt; velocity *= Math.exp(-dt*2.2); }
        else velocity = 0;
        // Reverse the visible spin direction: one full turn every 24 seconds.
        // Negative Y is the opposite direction from the previous preview.
        if (currentId === 'level-zero' && !reducedMotion) rotation -= dt*(Math.PI*2/24);
      }
      // A very gentle vertical hover, moving the complete seed and sprout together.
      pivot.position.y = currentId === 'level-zero' && !reducedMotion ? Math.sin(time*0.00115)*0.085 : 0;
      pivot.rotation.y = rotation; pivot.rotation.x = .14;
      scale += (targetScale-scale)*.22; pivot.scale.setScalar(Math.max(scale,.001));
      if (pending && scale < .06) { swap(pending); pending = null; targetScale = 1; startIntro(); }
      renderer.render(scene,camera);
    }
    requestAnimationFrame(frame);
    return {
      show(id) {
        if (!model) { swap(id); scale=.001; targetScale=1; startIntro(); return; }
        pending = id; targetScale=.001;
        window.setTimeout(() => { if (pending === id && scale > .06) { swap(id); pending=null; targetScale=1; startIntro(); } },400);
      }
    };
  }

  stage = createStage();
  if (!stage) {
    canvas.hidden = true;
    const fallback = document.createElement('span');
    fallback.className = 'home-gear-no-gl';
    fallback.textContent = '3D unavailable on this device';
    card.append(fallback);
  }
  selection.mode = 'auto';
  if (stage) setGear(selection.id,'manual','Starter Earbud · first listening stage');
  else {
    renderPicker();
    card.style.setProperty('--home-gear-glow',getGear(selection.id).glow);
    card.style.setProperty('--home-gear-glow-rgb',getGear(selection.id).glowRgb);
    status.textContent = '3D unavailable. You can still choose a listening gear above.';
  }
  // Gear progression is based on listening hours, not automatic hardware detection.

})();
