/** Three.js 场景：默认正俯视玩法视角，可切换 3D 浏览模式旋转查看牌堆。 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Board, Tile, isBlocked } from './board';
import { CELL, LAYER_HEIGHT, TILE_TYPES, Theme } from './config';
import { createIconCanvas } from './icons';

type Tween = {
  mesh: THREE.Object3D;
  t: number;
  dur: number;
  fromY: number;
  toY: number;
  kind: 'pick' | 'restore';
  onDone?: () => void;
};

type Particle = { mesh: THREE.Mesh; vx: number; vy: number; vz: number; life: number; max: number };
type MaterialSet = {
  baseNormal: THREE.MeshStandardMaterial;
  baseDim: THREE.MeshStandardMaterial;
  iconNormal: THREE.MeshStandardMaterial;
  iconDim: THREE.MeshStandardMaterial;
};
export type ViewMode = 'top' | 'orbit';

interface Hooks { onPick: (id: number) => void }

/** 圆角矩形牌座：挤出 + 倒角，做出卡牌厚度。 */
function makeTileBaseGeometry(): THREE.BufferGeometry {
  const w = CELL * 0.99;
  const r = 0.17;
  const x = -w / 2;
  const y = -w / 2;
  const shape = new THREE.Shape();
  shape.moveTo(x + r, y);
  shape.lineTo(x + w - r, y); shape.quadraticCurveTo(x + w, y, x + w, y + r);
  shape.lineTo(x + w, y + w - r); shape.quadraticCurveTo(x + w, y + w, x + w - r, y + w);
  shape.lineTo(x + r, y + w); shape.quadraticCurveTo(x, y + w, x, y + w - r);
  shape.lineTo(x, y + r); shape.quadraticCurveTo(x, y, x + r, y);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.2, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2, steps: 1, curveSegments: 5,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

export class SceneView {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly topCamera: THREE.OrthographicCamera;
  readonly orbitCamera: THREE.PerspectiveCamera;

  private tileGroup = new THREE.Group();
  private demoGroup = new THREE.Group();
  private decorGroup = new THREE.Group();
  private particleGroup = new THREE.Group();
  private tileMeshes = new Map<number, THREE.Mesh>();
  private sets = new Map<number, MaterialSet>();
  private tweens: Tween[] = [];
  private particles: Particle[] = [];
  private tileGeometry = makeTileBaseGeometry();
  private iconGeometry = new THREE.PlaneGeometry(CELL * 0.88, CELL * 0.88).rotateX(-Math.PI / 2);
  private grassMat!: THREE.MeshStandardMaterial;
  private darkMat!: THREE.MeshStandardMaterial;
  private soilMat!: THREE.MeshStandardMaterial;
  private pathMat!: THREE.MeshStandardMaterial;
  private treeMat!: THREE.MeshStandardMaterial;
  private treeLightMat!: THREE.MeshStandardMaterial;
  private trunkMat!: THREE.MeshStandardMaterial;
  private rockMat!: THREE.MeshStandardMaterial;
  private fenceMat!: THREE.MeshStandardMaterial;
  private flowerMat!: THREE.MeshStandardMaterial;
  private stemMat!: THREE.MeshStandardMaterial;

  private sheep = new THREE.Group();
  private sheepBaseY = 0.35;
  private sheepJumpY = 0;
  private sheepVel = 0;
  private sheepMood: 'idle' | 'happy' | 'sad' = 'idle';
  private moodUntil = 0;

  private clock = new THREE.Clock();
  private time = 0;
  private viewMode: ViewMode = 'top';
  private orbitYaw = 0;
  private orbitPitch = 0.88;
  private orbitRadius = 19;
  private dragging = false;
  private lastPointer = { x: 0, y: 0 };
  private hintId = -1;
  private hintUntil = 0;
  private hoverId = -1;
  private dealAnims: Array<{ mesh: THREE.Mesh; delay: number; t: number; fromY: number; toY: number }> = [];
  private shakes: Array<{ mesh: THREE.Mesh; t: number }> = [];
  private pitchAnim = 1;
  private lastOrbitInput = 0;
  private raycaster = new THREE.Raycaster();
  private running = true;

  constructor(private canvas: HTMLCanvasElement, private theme: Theme, private hooks: Hooks) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // 正俯视：正交相机，屏幕上方对应 -Z，看起来就是原作的平面牌阵。
    this.topCamera = new THREE.OrthographicCamera(-6.3, 6.3, 4.7, -4.7, 0.1, 100);
    this.topCamera.up.set(0, 0, -1);
    this.topCamera.position.set(0, 26, 0);
    this.topCamera.lookAt(0, 0, 0);

    this.orbitCamera = new THREE.PerspectiveCamera(46, 1, 0.1, 120);

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x647464, 1.35));
    const sun = new THREE.DirectionalLight(0xfff4df, 2.1);
    sun.position.set(-6, 14, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -12;
    sun.shadow.camera.right = 12;
    sun.shadow.camera.top = 12;
    sun.shadow.camera.bottom = -12;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 42;
    sun.shadow.bias = -0.0015;
    this.scene.add(sun);
    const fill = new THREE.DirectionalLight(0xbfe6ff, 0.5);
    fill.position.set(8, 6, -9);
    this.scene.add(fill);

    this.scene.add(this.tileGroup, this.demoGroup, this.decorGroup, this.particleGroup);
    this.applyTheme(theme);
    this.buildSheep();
    this.updateOrbitCamera();

    window.addEventListener('resize', this.resize);
    window.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerleave', this.onPointerLeave);
    canvas.addEventListener('wheel', this.onWheel, { passive: false });
    this.resize();
    requestAnimationFrame(this.frame);
  }

  get camera(): THREE.Camera { return this.viewMode === 'top' ? this.topCamera : this.orbitCamera; }
  get mode(): ViewMode { return this.viewMode; }

  setViewMode(mode: ViewMode): void {
    this.viewMode = mode;
    this.dragging = false;
    this.hintId = -1;
    this.hoverId = -1;
    this.canvas.style.cursor = 'default';
    if (mode === 'orbit') {
      // 从接近俯视的角度平滑压下来，避免生硬跳变。
      this.orbitPitch = 1.42;
      this.pitchAnim = 0;
      this.lastOrbitInput = this.time;
      this.updateOrbitCamera();
    }
  }

  // ---------------------------------------------------------------- 主题 / 地形

  applyTheme(theme: Theme): void {
    this.theme = theme;
    this.scene.background = new THREE.Color(theme.sky);
    this.scene.fog = new THREE.Fog(theme.fog, 26, 55);
    if (!this.grassMat) {
      this.grassMat = new THREE.MeshStandardMaterial({ color: theme.grass, roughness: 1, flatShading: true });
      this.darkMat = new THREE.MeshStandardMaterial({ color: theme.grassDark, roughness: 1, flatShading: true });
      this.soilMat = new THREE.MeshStandardMaterial({ color: theme.soil, roughness: 1, flatShading: true });
      this.pathMat = new THREE.MeshStandardMaterial({ color: theme.path, roughness: 1, flatShading: true });
      this.treeMat = new THREE.MeshStandardMaterial({ color: theme.tree, roughness: 1, flatShading: true });
      this.treeLightMat = new THREE.MeshStandardMaterial({ color: theme.grass, roughness: 1, flatShading: true });
      this.trunkMat = new THREE.MeshStandardMaterial({ color: theme.treeTrunk, roughness: 1, flatShading: true });
      this.rockMat = new THREE.MeshStandardMaterial({ color: theme.rock, roughness: 0.95, flatShading: true });
      this.fenceMat = new THREE.MeshStandardMaterial({ color: 0xf7efdc, roughness: 0.8, flatShading: true });
      this.flowerMat = new THREE.MeshStandardMaterial({ color: 0xffd2e6, roughness: 0.7, flatShading: true });
      this.stemMat = new THREE.MeshStandardMaterial({ color: theme.grassDark, roughness: 1, flatShading: true });
      this.buildIsland();
    }
    this.grassMat.color.setHex(theme.grass);
    this.darkMat.color.setHex(theme.grassDark);
    this.soilMat.color.setHex(theme.soil);
    this.pathMat.color.setHex(theme.path);
    this.treeMat.color.setHex(theme.tree);
    this.treeLightMat.color.copy(new THREE.Color(theme.tree).lerp(new THREE.Color(theme.grass), 0.45));
    this.trunkMat.color.setHex(theme.treeTrunk);
    this.rockMat.color.setHex(theme.rock);
    this.stemMat.color.setHex(theme.grassDark);
    this.buildDecor();
  }

  private buildIsland(): void {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(8.2, 7.1, 1.5, 12, 1),
      [this.soilMat, this.grassMat, this.soilMat],
    );
    base.position.y = -0.76;
    base.receiveShadow = true;
    this.scene.add(base);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(8.18, 8.18, 0.1, 12), this.darkMat);
    cap.position.y = -0.02;
    cap.receiveShadow = true;
    this.scene.add(cap);

    const clearing = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 6.0, 0.08, 12), this.pathMat);
    clearing.position.y = 0.04;
    clearing.receiveShadow = true;
    this.scene.add(clearing);
  }

  private buildDecor(): void {
    this.decorGroup.clear();
    const add = (mesh: THREE.Mesh, x: number, y: number, z: number, shadow = true) => {
      mesh.position.set(x, y, z);
      mesh.castShadow = shadow;
      this.decorGroup.add(mesh);
    };
    const tree = (x: number, z: number, s: number) => {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.13 * s, 0.18 * s, 0.75 * s, 6), this.trunkMat);
      trunk.position.y = 0.37 * s;
      trunk.castShadow = true;
      g.add(trunk);
      for (let i = 0; i < 3; i++) {
        const crown = new THREE.Mesh(
          new THREE.ConeGeometry((0.66 - i * 0.14) * s, 0.8 * s, 7),
          i % 2 ? this.treeLightMat : this.treeMat,
        );
        crown.position.y = (0.85 + i * 0.38) * s;
        crown.castShadow = true;
        g.add(crown);
      }
      g.position.set(x, 0.05, z);
      this.decorGroup.add(g);
    };
    const rock = (x: number, z: number, s: number) => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), this.rockMat);
      m.rotation.set(x, z, 0);
      add(m, x, s * 0.45, z);
    };
    const flower = (x: number, z: number) => {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.22, 4), this.stemMat);
      add(stem, x, 0.13, z, false);
      const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 0), this.flowerMat);
      add(head, x, 0.27, z, false);
    };
    const tuft = (x: number, z: number) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 4), this.grassMat);
      add(m, x, 0.15, z, false);
    };
    const spots: Array<[number, number]> = [
      [-6.5, -2.4], [-6.3, 2.1], [-4.5, 5.7], [-0.9, 6.8], [3.2, 6.3], [6.4, 3.3],
      [6.8, -2.9], [3.8, -6.4], [-1.9, -6.7], [-5.8, -4.6],
    ];
    spots.forEach(([x, z], i) => {
      if (i % 3 === 1) rock(x, z, 0.26 + (i % 3) * 0.07);
      else tree(x, z, 0.8 + (i % 4) * 0.13);
      flower(x + 0.55, z + 0.3);
      flower(x - 0.35, z - 0.45);
      tuft(x + 0.3, z - 0.55);
      tuft(x - 0.6, z + 0.2);
    });

    // 羊圈矮栅栏：两根横杆 + 立柱，围出中央牌区。
    const radius = 6.35;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const x = Math.cos(a) * radius;
      const z = Math.sin(a) * radius;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 0.1), this.fenceMat);
      add(post, x, 0.24, z);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 2.45), this.fenceMat);
      rail.position.set(Math.cos(a + Math.PI / 16) * radius, 0.3, Math.sin(a + Math.PI / 16) * radius);
      rail.rotation.y = -(a + Math.PI / 16);
      rail.castShadow = true;
      this.decorGroup.add(rail);
    }
  }

  // ---------------------------------------------------------------- 小羊

  private buildSheep(): void {
    this.sheep.position.set(6.1, this.sheepBaseY, 4.7);
    this.sheep.rotation.y = -0.55;
    this.scene.add(this.sheep);
    fetch('assets/models/generated/manifest.json')
      .then((r) => (r.ok ? r.json() : {}))
      .then((m: Record<string, string>) => this.attachSheep(m['sheep.glb'] || '1'))
      .catch(() => this.attachSheep('1'));
  }

  private attachSheep(version: string): void {
    new GLTFLoader().load(
      `assets/models/generated/sheep.glb?v=${version}`,
      (gltf) => {
        gltf.scene.traverse((obj) => {
          if (obj instanceof THREE.Mesh) { obj.castShadow = true; obj.receiveShadow = true; }
        });
        this.sheep.add(gltf.scene);
      },
      undefined,
      () => this.sheep.add(this.fallbackSheep()),
    );
  }

  private fallbackSheep(): THREE.Group {
    const g = new THREE.Group();
    const white = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.95, flatShading: true });
    const face = new THREE.MeshStandardMaterial({ color: 0xf2ddc6, roughness: 0.95, flatShading: true });
    const dark = new THREE.MeshStandardMaterial({ color: 0x2b2a30, roughness: 0.5 });
    const pink = new THREE.MeshStandardMaterial({ color: 0xef9aa8, roughness: 0.8 });
    const part = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      g.add(m);
    };
    part(new THREE.BoxGeometry(0.7, 0.52, 0.62), white, 0, 0.55, 0);
    for (const [x, z] of [[-0.27, -0.2], [0.27, -0.2], [-0.27, 0.2], [0.27, 0.2], [0, 0.28]]) {
      part(new THREE.IcosahedronGeometry(0.22, 0), white, x, 0.85, z);
    }
    part(new THREE.BoxGeometry(0.38, 0.34, 0.34), face, 0, 0.74, 0.42);
    part(new THREE.BoxGeometry(0.16, 0.1, 0.12), pink, -0.25, 0.84, 0.44);
    part(new THREE.BoxGeometry(0.16, 0.1, 0.12), pink, 0.25, 0.84, 0.44);
    part(new THREE.BoxGeometry(0.06, 0.07, 0.05), dark, -0.1, 0.78, 0.6);
    part(new THREE.BoxGeometry(0.06, 0.07, 0.05), dark, 0.1, 0.78, 0.6);
    for (const x of [-0.22, 0.22]) for (const z of [-0.18, 0.18]) {
      part(new THREE.BoxGeometry(0.1, 0.34, 0.1), face, x, 0.17, z);
    }
    return g;
  }

  react(kind: 'pick' | 'match' | 'win' | 'lose'): void {
    if (kind === 'match' || kind === 'win') {
      this.sheepMood = 'happy';
      this.sheepVel = Math.max(this.sheepVel, kind === 'win' ? 3.2 : 2.2);
      this.moodUntil = this.time + (kind === 'win' ? 6 : 1.1);
    } else if (kind === 'lose') {
      this.sheepMood = 'sad';
      this.moodUntil = this.time + 4;
    } else {
      this.sheepVel = Math.max(this.sheepVel, 0.9);
    }
  }

  // ---------------------------------------------------------------- 砖块

  private setFor(type: number): MaterialSet {
    const cached = this.sets.get(type);
    if (cached) return cached;
    const tex = new THREE.CanvasTexture(createIconCanvas(type));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const color = new THREE.Color(TILE_TYPES[type % TILE_TYPES.length].color);
    const base = color.clone().lerp(new THREE.Color(0xfff4e0), 0.28);
    const set: MaterialSet = {
      baseNormal: new THREE.MeshStandardMaterial({ color: base, roughness: 0.42, metalness: 0.04 }),
      baseDim: new THREE.MeshStandardMaterial({ color: base.clone().multiplyScalar(0.66), roughness: 0.85 }),
      iconNormal: new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, transparent: true, roughness: 0.35, metalness: 0.02 }),
      iconDim: new THREE.MeshStandardMaterial({ map: tex, color: 0x8c8c8c, transparent: true, roughness: 0.9 }),
    };
    this.sets.set(type, set);
    return set;
  }

  private makeTileMesh(tile: Tile): THREE.Mesh {
    const set = this.setFor(tile.type);
    const mesh = new THREE.Mesh(this.tileGeometry, set.baseNormal);
    const baseY = tile.layer * LAYER_HEIGHT + 0.07;
    mesh.position.set(tile.x, baseY, tile.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { tileId: tile.id, baseY, blocked: false, type: tile.type };
    const icon = new THREE.Mesh(this.iconGeometry, set.iconNormal);
    icon.position.y = 0.255;
    icon.userData.iconFace = true;
    mesh.add(icon);
    return mesh;
  }

  private applyTileLook(mesh: THREE.Mesh, type: number, blocked: boolean): void {
    const set = this.setFor(type);
    mesh.material = blocked ? set.baseDim : set.baseNormal;
    const icon = mesh.children[0];
    if (icon instanceof THREE.Mesh) icon.material = blocked ? set.iconDim : set.iconNormal;
  }

  buildBoard(board: Board): void {
    this.tileGroup.clear();
    this.tileMeshes.clear();
    this.tweens.length = 0;
    this.dealAnims.length = 0;
    this.shakes.length = 0;
    this.hintId = -1;
    this.hoverId = -1;
    board.tiles.forEach((tile, index) => {
      const mesh = this.makeTileMesh(tile);
      this.tileMeshes.set(tile.id, mesh);
      this.tileGroup.add(mesh);
      // 开局发牌：按层从低到高、错峰落下并回弹。
      const fromY = mesh.userData.baseY + 2.4;
      mesh.position.y = fromY;
      mesh.scale.setScalar(0.001);
      mesh.userData.dealing = true;
      this.dealAnims.push({
        mesh, delay: tile.layer * 0.06 + index * 0.008, t: 0, fromY, toY: mesh.userData.baseY,
      });
    });
    this.updateBlocked(board);
  }

  shakeTile(id: number): void {
    const mesh = this.tileMeshes.get(id);
    if (!mesh || mesh.userData.dealing) return;
    this.shakes.push({ mesh, t: 0 });
  }

  updateBlocked(board: Board): void {
    for (const tile of board.tiles) {
      const mesh = this.tileMeshes.get(tile.id);
      if (!mesh) continue;
      if (tile.removed) { mesh.visible = false; continue; }
      const blocked = isBlocked(tile, board);
      mesh.userData.blocked = blocked;
      this.applyTileLook(mesh, tile.type, blocked);
      if (!mesh.userData.dealing) mesh.position.y = mesh.userData.baseY - (blocked ? 0.03 : 0);
    }
  }

  retypeTile(id: number, type: number): void {
    const mesh = this.tileMeshes.get(id);
    if (!mesh) return;
    mesh.userData.type = type;
    this.applyTileLook(mesh, type, Boolean(mesh.userData.blocked));
  }

  pickTile(id: number): void {
    const mesh = this.tileMeshes.get(id);
    if (!mesh || !mesh.visible) return;
    this.tweens.push({ mesh, t: 0, dur: 0.26, fromY: mesh.position.y, toY: mesh.position.y + 0.85, kind: 'pick' });
  }

  restoreTile(id: number): void {
    const mesh = this.tileMeshes.get(id);
    if (!mesh) return;
    mesh.visible = true;
    mesh.scale.setScalar(0.01);
    mesh.position.y = mesh.userData.baseY + 0.8;
    this.tweens.push({ mesh, t: 0, dur: 0.28, fromY: mesh.position.y, toY: mesh.userData.baseY, kind: 'restore' });
  }

  showHint(id: number): void {
    this.hintId = id;
    this.hintUntil = this.time + 2.4;
  }

  /** 调试用：把牌块世界坐标换算成屏幕 CSS 像素，便于自动化点击。 */
  screenPos(id: number): { x: number; y: number } | null {
    const mesh = this.tileMeshes.get(id);
    if (!mesh) return null;
    const v = new THREE.Vector3();
    mesh.getWorldPosition(v);
    v.y += 0.26;
    v.project(this.camera);
    const rect = this.canvas.getBoundingClientRect();
    return { x: rect.left + ((v.x + 1) / 2) * rect.width, y: rect.top + ((-v.y + 1) / 2) * rect.height };
  }

  burst(type: number, x: number, y: number, z: number): void {
    const color = TILE_TYPES[type % TILE_TYPES.length].color;
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.11), mat);
      mesh.position.set(x, y, z);
      this.particleGroup.add(mesh);
      this.particles.push({
        mesh,
        vx: (Math.random() - 0.5) * 3.2,
        vy: 1.8 + Math.random() * 2.4,
        vz: (Math.random() - 0.5) * 3.2,
        life: 0,
        max: 0.75 + Math.random() * 0.3,
      });
    }
    this.react('match');
  }

  celebrate(type: number, win: boolean): void {
    this.react(win ? 'win' : 'lose');
    if (win) {
      for (let i = 0; i < 4; i++) {
        this.burst((type + i) % TILE_TYPES.length, (Math.random() - 0.5) * 5, 1.2, (Math.random() - 0.5) * 5);
      }
    }
  }

  showDemo(show: boolean): void {
    this.demoGroup.clear();
    if (!show) return;
    const layout: Array<[number, number, number, number]> = [
      [-1.6, 0, 0, 0], [-0.5, 0, 0, 1], [0.6, 0, 0, 2], [1.7, 0, 0, 3],
      [-1.05, 0.18, 1, 4], [0.05, 0.18, 1, 5], [1.1, 0.18, 1, 0], [0.05, 0.36, 2, 5],
    ];
    for (const [x, y, layer, type] of layout) {
      const tile = { id: -layer * 10 - type - 1, type, col: 0, row: 0, layer, x, z: -0.15, removed: false, zone: 'pile' as const };
      const mesh = this.makeTileMesh(tile);
      mesh.position.y = y + 0.13 + layer * 0.06;
      this.demoGroup.add(mesh);
    }
  }

  // ---------------------------------------------------------------- 相机 / 输入

  private updateOrbitCamera(): void {
    const h = Math.cos(this.orbitPitch) * this.orbitRadius;
    this.orbitCamera.position.set(
      Math.sin(this.orbitYaw) * h,
      Math.sin(this.orbitPitch) * this.orbitRadius,
      Math.cos(this.orbitYaw) * h,
    );
    this.orbitCamera.up.set(0, 1, 0);
    this.orbitCamera.lookAt(0, 0.8, 0);
  }

  private resize = (): void => {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    const worldW = 12.6;
    const worldH = Math.max(9.4, worldW / aspect);
    this.topCamera.left = -worldW / 2;
    this.topCamera.right = worldW / 2;
    this.topCamera.top = worldH / 2;
    this.topCamera.bottom = -worldH / 2;
    this.topCamera.updateProjectionMatrix();
    this.orbitCamera.aspect = aspect;
    this.orbitCamera.updateProjectionMatrix();
  };

  private raycastTile(event: PointerEvent): number {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.topCamera);
    const candidates: THREE.Object3D[] = [];
    this.tileGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.visible && obj.userData.tileId !== undefined && !obj.userData.blocked) candidates.push(obj);
    });
    const hit = this.raycaster.intersectObjects(candidates, false)[0];
    return hit ? (hit.object.userData.tileId as number) : -1;
  }

  private onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    if (this.viewMode === 'orbit') {
      this.dragging = true;
      this.lastPointer = { x: event.clientX, y: event.clientY };
      this.lastOrbitInput = this.time;
      return;
    }
    const id = this.raycastTile(event);
    if (id >= 0) this.hooks.onPick(id);
  };

  private onPointerMove = (event: PointerEvent): void => {
    if (this.viewMode === 'orbit') {
      if (!this.dragging) return;
      const dx = event.clientX - this.lastPointer.x;
      const dy = event.clientY - this.lastPointer.y;
      this.lastPointer = { x: event.clientX, y: event.clientY };
      this.orbitYaw -= dx * 0.006;
      this.orbitPitch = Math.max(0.22, Math.min(1.46, this.orbitPitch + dy * 0.005));
      this.lastOrbitInput = this.time;
      this.updateOrbitCamera();
      return;
    }
    // 俯视模式：悬停可拿的牌会微微放大并显示手型。
    const id = this.raycastTile(event);
    this.hoverId = id;
    this.canvas.style.cursor = id >= 0 ? 'pointer' : 'default';
  };

  private onPointerUp = (): void => { this.dragging = false; };
  private onPointerLeave = (): void => {
    this.dragging = false;
    this.hoverId = -1;
    this.canvas.style.cursor = 'default';
  };

  private onWheel = (event: WheelEvent): void => {
    if (this.viewMode !== 'orbit') return;
    event.preventDefault();
    this.orbitRadius = Math.max(10, Math.min(32, this.orbitRadius + event.deltaY * 0.02));
    this.lastOrbitInput = this.time;
    this.updateOrbitCamera();
  };

  // ---------------------------------------------------------------- 循环

  private frame = (): void => {
    if (!this.running) return;
    requestAnimationFrame(this.frame);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.time += dt;

    // 开局发牌：错峰落下 + 轻微回弹。
    for (let i = this.dealAnims.length - 1; i >= 0; i--) {
      const a = this.dealAnims[i];
      a.t += dt;
      if (a.t < a.delay) continue;
      const p = Math.min(1, (a.t - a.delay) / 0.42);
      const ease = 1 - Math.pow(1 - p, 3);
      a.mesh.position.y = a.fromY + (a.toY - a.fromY) * ease;
      const s = p < 0.7 ? (p / 0.7) * 1.08 : 1.08 - ((p - 0.7) / 0.3) * 0.08;
      a.mesh.scale.setScalar(Math.max(0.001, s));
      if (p >= 1) {
        a.mesh.scale.setScalar(1);
        a.mesh.position.y = a.toY;
        a.mesh.userData.dealing = false;
        this.dealAnims.splice(i, 1);
      }
    }

    // 被压牌点击后的抖动反馈。
    for (let i = this.shakes.length - 1; i >= 0; i--) {
      const s = this.shakes[i];
      s.t += dt;
      const p = Math.min(1, s.t / 0.32);
      const off = Math.sin(s.t * 55) * 0.055 * (1 - p);
      s.mesh.position.x += off - (s.mesh.userData.shakeOff || 0);
      s.mesh.userData.shakeOff = off;
      if (p >= 1) {
        s.mesh.position.x -= s.mesh.userData.shakeOff || 0;
        s.mesh.userData.shakeOff = 0;
        this.shakes.splice(i, 1);
      }
    }

    // 悬停高亮缩放（与发牌/拾取/提示动画互斥）。
    this.tileMeshes.forEach((mesh, id) => {
      if (!mesh.visible || mesh.userData.dealing || id === this.hintId) return;
      if (this.tweens.some((t) => t.mesh === mesh)) return;
      const target = id === this.hoverId ? 1.08 : 1;
      const next = mesh.scale.x + (target - mesh.scale.x) * Math.min(1, dt * 12);
      mesh.scale.setScalar(next);
    });

    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i];
      tw.t += dt;
      const p = Math.min(1, tw.t / tw.dur);
      const ease = 1 - Math.pow(1 - p, 3);
      tw.mesh.position.y = tw.fromY + (tw.toY - tw.fromY) * ease;
      if (tw.kind === 'pick') tw.mesh.scale.setScalar(1 + ease * 0.28 - Math.pow(p, 4) * 1.28);
      else tw.mesh.scale.setScalar(Math.max(0.01, ease));
      if (p >= 1) {
        if (tw.kind === 'pick') tw.mesh.visible = false;
        tw.mesh.scale.setScalar(1);
        tw.onDone?.();
        this.tweens.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.vy -= 7 * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      p.mesh.rotation.x += dt * 5;
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - p.life / p.max);
      if (p.life >= p.max) {
        this.particleGroup.remove(p.mesh);
        p.mesh.geometry.dispose();
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      }
    }

    this.sheepJumpY += this.sheepVel * dt;
    this.sheepVel -= 9 * dt;
    if (this.sheepJumpY < 0) { this.sheepJumpY = 0; this.sheepVel = 0; }
    this.sheep.position.y = this.sheepBaseY + this.sheepJumpY + Math.sin(this.time * 2.5) * 0.035;
    if (this.time > this.moodUntil && this.sheepMood !== 'idle') this.sheepMood = 'idle';
    this.sheep.rotation.z = this.sheepMood === 'happy' ? Math.sin(this.time * 14) * 0.13
      : this.sheepMood === 'sad' ? -0.16 : Math.sin(this.time * 1.4) * 0.02;
    this.sheep.rotation.x = this.sheepMood === 'sad' ? 0.22 : 0;

    if (this.hintId >= 0) {
      if (this.time > this.hintUntil) this.hintId = -1;
      else {
        const mesh = this.tileMeshes.get(this.hintId);
        if (mesh && mesh.visible && !this.tweens.some((t) => t.mesh === mesh)) {
          mesh.scale.setScalar(1 + Math.sin(this.time * 11) * 0.07);
        }
      }
    }

    if (this.viewMode === 'orbit') {
      if (this.pitchAnim < 1) {
        this.pitchAnim = Math.min(1, this.pitchAnim + dt / 0.7);
        const e = 1 - Math.pow(1 - this.pitchAnim, 3);
        this.orbitPitch = 1.42 + (0.88 - 1.42) * e;
        this.updateOrbitCamera();
      } else if (!this.dragging && this.time - this.lastOrbitInput > 4) {
        this.orbitYaw += dt * 0.12;
        this.updateOrbitCamera();
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  destroy(): void {
    this.running = false;
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave);
    this.canvas.removeEventListener('wheel', this.onWheel);
    this.renderer.dispose();
  }
}
