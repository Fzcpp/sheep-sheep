/** Three.js 立体小岛：砖块、地形、小羊与动画。 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Board, Tile, isBlocked } from './board';
import { CELL, LAYER_HEIGHT, TILE_TYPES, Theme } from './config';
import { createIconCanvas, hexColor } from './icons';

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

type MaterialSet = { normal: THREE.Material[]; dim: THREE.Material[] };

interface Hooks { onPick: (id: number) => void }

export class SceneView {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;

  private tileGroup = new THREE.Group();
  private demoGroup = new THREE.Group();
  private decorGroup = new THREE.Group();
  private particleGroup = new THREE.Group();
  private tileMeshes = new Map<number, THREE.Mesh>();
  private sets = new Map<number, MaterialSet>();
  private tweens: Tween[] = [];
  private particles: Particle[] = [];
  private tileGeometry = new THREE.BoxGeometry(CELL * 0.94, 0.26, CELL * 0.94);
  private grassMat!: THREE.MeshStandardMaterial;
  private darkMat!: THREE.MeshStandardMaterial;
  private soilMat!: THREE.MeshStandardMaterial;
  private pathMat!: THREE.MeshStandardMaterial;
  private treeMat!: THREE.MeshStandardMaterial;
  private trunkMat!: THREE.MeshStandardMaterial;
  private rockMat!: THREE.MeshStandardMaterial;

  private sheep = new THREE.Group();
  private sheepBaseY = 0.35;
  private sheepJumpY = 0;
  private sheepVel = 0;
  private sheepMood: 'idle' | 'happy' | 'sad' = 'idle';
  private moodUntil = 0;

  private clock = new THREE.Clock();
  private time = 0;
  private pointer = { x: 0, y: 0 };
  private parallax = { x: 0, y: 0 };
  private hintId = -1;
  private hintUntil = 0;
  private raycaster = new THREE.Raycaster();
  private running = true;

  constructor(private canvas: HTMLCanvasElement, private theme: Theme, private hooks: Hooks) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.camera = new THREE.PerspectiveCamera(44, 1, 0.1, 120);
    this.camera.position.set(0, 12.4, 14.2);
    this.camera.lookAt(0, 0.6, 0);

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x647464, 1.25));
    const sun = new THREE.DirectionalLight(0xfff4df, 2.15);
    sun.position.set(-6, 13, 8);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.left = -11;
    sun.shadow.camera.right = 11;
    sun.shadow.camera.top = 11;
    sun.shadow.camera.bottom = -11;
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 40;
    sun.shadow.bias = -0.0015;
    this.scene.add(sun);
    const fill = new THREE.DirectionalLight(0xbfe6ff, 0.55);
    fill.position.set(8, 6, -9);
    this.scene.add(fill);

    this.scene.add(this.tileGroup, this.demoGroup, this.decorGroup, this.particleGroup);
    this.applyTheme(theme);
    this.buildSheep();

    window.addEventListener('resize', this.resize);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerleave', this.onPointerLeave);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    this.resize();
    requestAnimationFrame(this.frame);
  }

  // ---------------------------------------------------------------- 主题 / 地形

  applyTheme(theme: Theme): void {
    this.theme = theme;
    this.scene.background = new THREE.Color(theme.sky);
    this.scene.fog = new THREE.Fog(theme.fog, 22, 48);
    if (!this.grassMat) {
      this.grassMat = new THREE.MeshStandardMaterial({ color: theme.grass, roughness: 1, flatShading: true });
      this.darkMat = new THREE.MeshStandardMaterial({ color: theme.grassDark, roughness: 1, flatShading: true });
      this.soilMat = new THREE.MeshStandardMaterial({ color: theme.soil, roughness: 1, flatShading: true });
      this.pathMat = new THREE.MeshStandardMaterial({ color: theme.path, roughness: 1, flatShading: true });
      this.treeMat = new THREE.MeshStandardMaterial({ color: theme.tree, roughness: 1, flatShading: true });
      this.trunkMat = new THREE.MeshStandardMaterial({ color: theme.treeTrunk, roughness: 1, flatShading: true });
      this.rockMat = new THREE.MeshStandardMaterial({ color: theme.rock, roughness: 0.95, flatShading: true });
      this.buildIsland();
    }
    this.grassMat.color.setHex(theme.grass);
    this.darkMat.color.setHex(theme.grassDark);
    this.soilMat.color.setHex(theme.soil);
    this.pathMat.color.setHex(theme.path);
    this.treeMat.color.setHex(theme.tree);
    this.trunkMat.color.setHex(theme.treeTrunk);
    this.rockMat.color.setHex(theme.rock);
    this.buildDecor();
  }

  private buildIsland(): void {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(6.5, 5.6, 1.5, 12, 1),
      [this.soilMat, this.grassMat, this.soilMat],
    );
    base.position.y = -0.76;
    base.receiveShadow = true;
    this.scene.add(base);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(6.48, 6.48, 0.1, 12), this.darkMat);
    cap.position.y = -0.02;
    cap.receiveShadow = true;
    this.scene.add(cap);

    // 小岛中央的浅色空地，砖块塔就立在它上面。
    const clearing = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 0.08, 12), this.pathMat);
    clearing.position.y = 0.04;
    clearing.receiveShadow = true;
    this.scene.add(clearing);
  }

  private buildDecor(): void {
    this.decorGroup.clear();
    const tree = (x: number, z: number, s: number) => {
      const g = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * s, 0.16 * s, 0.7 * s, 6), this.trunkMat);
      trunk.position.y = 0.35 * s;
      trunk.castShadow = true;
      g.add(trunk);
      for (let i = 0; i < 3; i++) {
        const crown = new THREE.Mesh(new THREE.ConeGeometry((0.62 - i * 0.13) * s, 0.75 * s, 7), this.treeMat);
        crown.position.y = (0.78 + i * 0.36) * s;
        crown.castShadow = true;
        g.add(crown);
      }
      g.position.set(x, 0.05, z);
      this.decorGroup.add(g);
    };
    const rock = (x: number, z: number, s: number) => {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 0), this.rockMat);
      m.position.set(x, s * 0.5, z);
      m.rotation.set(x, z, 0);
      m.castShadow = true;
      this.decorGroup.add(m);
    };
    const tuft = (x: number, z: number) => {
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 4), this.grassMat);
      m.position.set(x, 0.18, z);
      this.decorGroup.add(m);
    };
    const spots: Array<[number, number]> = [
      [-5.0, -1.9], [-4.9, 1.6], [-3.3, 4.4], [-0.6, 5.3], [2.4, 4.9], [4.9, 2.5], [5.2, -2.2], [2.9, -4.9], [-1.4, -5.2], [-4.4, -3.6],
    ];
    spots.forEach(([x, z], i) => {
      if (i % 3 === 1) rock(x, z, 0.28 + (i % 3) * 0.08);
      else tree(x, z, 0.78 + (i % 4) * 0.12);
      tuft(x + 0.5, z + 0.35);
      tuft(x - 0.4, z - 0.3);
    });
  }

  // ---------------------------------------------------------------- 小羊

  private buildSheep(): void {
    this.sheep.position.set(4.1, this.sheepBaseY, 3.0);
    this.sheep.rotation.y = -0.55;
    this.scene.add(this.sheep);
    const manifestUrl = 'assets/models/generated/manifest.json';
    fetch(manifestUrl)
      .then((r) => (r.ok ? r.json() : {}))
      .then((m: Record<string, string>) => this.attachSheep(m['sheep.glb'] || '1'))
      .catch(() => this.attachSheep('1'));
  }

  private attachSheep(version: string): void {
    const loader = new GLTFLoader();
    loader.load(
      `assets/models/generated/sheep.glb?v=${version}`,
      (gltf) => {
        const model = gltf.scene;
        model.traverse((obj) => {
          if (obj instanceof THREE.Mesh) { obj.castShadow = true; obj.receiveShadow = true; }
        });
        model.scale.setScalar(1.0);
        this.sheep.add(model);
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
    const top = new THREE.MeshStandardMaterial({ map: tex, color: 0xffffff, roughness: 0.6, metalness: 0.02 });
    const side = new THREE.MeshStandardMaterial({ color, roughness: 0.8, flatShading: true });
    const dimTop = new THREE.MeshStandardMaterial({ map: tex, color: 0x777777, roughness: 0.85 });
    const dimSide = new THREE.MeshStandardMaterial({ color: color.clone().multiplyScalar(0.62), roughness: 0.9, flatShading: true });
    const set = {
      normal: [side, side, top, side, side, side],
      dim: [dimSide, dimSide, dimTop, dimSide, dimSide, dimSide],
    };
    this.sets.set(type, set);
    return set;
  }

  private makeTileMesh(tile: Tile): THREE.Mesh {
    const mesh = new THREE.Mesh(this.tileGeometry, this.setFor(tile.type).normal);
    const baseY = tile.layer * LAYER_HEIGHT + 0.13;
    mesh.position.set(tile.x, baseY, tile.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { tileId: tile.id, baseY, blocked: false, type: tile.type };
    return mesh;
  }

  buildBoard(board: Board): void {
    this.tileGroup.clear();
    this.tileMeshes.clear();
    this.tweens.length = 0;
    this.hintId = -1;
    for (const tile of board.tiles) {
      const mesh = this.makeTileMesh(tile);
      this.tileMeshes.set(tile.id, mesh);
      this.tileGroup.add(mesh);
    }
    this.updateBlocked(board);
  }

  updateBlocked(board: Board): void {
    for (const tile of board.tiles) {
      const mesh = this.tileMeshes.get(tile.id);
      if (!mesh) continue;
      if (tile.removed) { mesh.visible = false; continue; }
      const blocked = isBlocked(tile, board);
      mesh.userData.blocked = blocked;
      mesh.material = this.setFor(tile.type)[blocked ? 'dim' : 'normal'];
      mesh.position.y = mesh.userData.baseY - (blocked ? 0.035 : 0);
    }
  }

  retypeTile(id: number, type: number): void {
    const mesh = this.tileMeshes.get(id);
    if (!mesh) return;
    mesh.userData.type = type;
    mesh.material = this.setFor(type)[mesh.userData.blocked ? 'dim' : 'normal'];
  }

  pickTile(id: number, onDone?: () => void): void {
    const mesh = this.tileMeshes.get(id);
    if (!mesh || !mesh.visible) { onDone?.(); return; }
    this.tweens.push({ mesh, t: 0, dur: 0.26, fromY: mesh.position.y, toY: mesh.position.y + 0.85, kind: 'pick', onDone });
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
        this.burst((type + i) % TILE_TYPES.length, (Math.random() - 0.5) * 4, 1.2, (Math.random() - 0.5) * 4);
      }
    }
  }

  // ---------------------------------------------------------------- 菜单展示

  showDemo(show: boolean): void {
    this.demoGroup.clear();
    if (!show) return;
    const layout: Array<[number, number, number, number]> = [
      [-1.6, 0, 0, 0], [-0.5, 0, 0, 1], [0.6, 0, 0, 2], [1.7, 0, 0, 3],
      [-1.05, 0.18, 1, 4], [0.05, 0.18, 1, 5], [1.1, 0.18, 1, 0], [0.05, 0.36, 2, 5],
    ];
    for (const [x, y, layer, type] of layout) {
      const tile = { id: -layer * 10 - type - 1, type, col: 0, row: 0, layer, x, z: -0.15, removed: false };
      const mesh = this.makeTileMesh(tile);
      mesh.position.y = y + 0.13 + layer * 0.06;
      this.demoGroup.add(mesh);
    }
  }

  // ---------------------------------------------------------------- 输入 / 循环

  private resize = (): void => {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w / h < 0.9 ? 58 : 44;
    this.camera.updateProjectionMatrix();
  };

  private onPointerMove = (event: PointerEvent): void => {
    this.pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
    this.pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
  };

  private onPointerLeave = (): void => { this.pointer.x = 0; this.pointer.y = 0; };

  private onPointerDown = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const candidates: THREE.Object3D[] = [];
    this.tileGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.visible && !obj.userData.blocked) candidates.push(obj);
    });
    const hit = this.raycaster.intersectObjects(candidates, false)[0];
    if (hit) this.hooks.onPick(hit.object.userData.tileId as number);
  };

  private frame = (): void => {
    if (!this.running) return;
    requestAnimationFrame(this.frame);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.time += dt;

    this.parallax.x += (this.pointer.x * 0.7 - this.parallax.x) * Math.min(1, dt * 3);
    this.parallax.y += (this.pointer.y * 0.35 - this.parallax.y) * Math.min(1, dt * 3);
    this.camera.position.x = this.parallax.x;
    this.camera.position.y = 12.4 - this.parallax.y;
    this.camera.lookAt(0, 0.5, 0);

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
      if (this.time > this.hintUntil) { this.hintId = -1; }
      else {
        const mesh = this.tileMeshes.get(this.hintId);
        if (mesh && mesh.visible && !this.tweens.some((t) => t.mesh === mesh)) {
          mesh.scale.setScalar(1 + Math.sin(this.time * 11) * 0.07);
        }
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  destroy(): void {
    this.running = false;
    window.removeEventListener('resize', this.resize);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.dispose();
  }
}
