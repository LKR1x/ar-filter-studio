import * as THREE from 'three';
import { MindARThree } from '../libs/mindar-face-three.prod.js';
import { loadGLB, loadTexture, degToRad, radToDeg } from './modelLoader.js';

export class AREngine {
  constructor(container) {
    this.container = container;
    this.mindarThree = null;
    this.scene = null;
    this.camera = null;
    this.renderer = null;

    this.faceMesh = null;
    this.occluderMaterial = new THREE.MeshBasicMaterial({
      colorWrite: false,
      depthWrite: true,
    });
    this.face2DMaterials = new Map();

    this.anchors = new Map();
    this.modelWrappers = new Map();

    this.activeFilter = null;
    this.pendingFilterId = null;
  }

  async start() {
    this.mindarThree = new MindARThree({
      container: this.container,
      filterMinCF: 0.0001,
      filterBeta: 12,
    });

    const { renderer, scene, camera } = this.mindarThree;
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;

    // Keep WebGL crisp & strictly transparent so the mobile camera feed always shows through
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x8899bb, 1.3);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(0.5, 1.5, 2.5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xffffff, 0.5);
    fillLight.position.set(-1.5, -0.5, 1.5);
    scene.add(fillLight);

    this.faceMesh = this.mindarThree.addFaceMesh();
    this.faceMesh.visible = false;
    this.faceMesh.renderOrder = -1;
    scene.add(this.faceMesh);

    await this.mindarThree.start();

    // Ensure mobile browsers (iOS Safari / Android Chrome) visibly play the inline camera feed
    const video = this.mindarThree.video ?? this.container.querySelector('video');
    if (video) {
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      video.muted = true;
      video.autoplay = true;
      await video.play().catch(() => {});
    }

    // Re-sync MindAR video + 3D projection whenever the viewport size changes
    const syncResize = () => {
      if (typeof this.mindarThree?.resize === 'function') {
        this.mindarThree.resize();
      }
    };
    this.resizeObserver = new ResizeObserver(() => {
      requestAnimationFrame(syncResize);
    });
    this.resizeObserver.observe(this.container);
    requestAnimationFrame(syncResize);

    renderer.setAnimationLoop(() => {
      renderer.render(scene, camera);
    });
  }

  renderNow() {
    if (this.renderer && this.scene && this.camera) {
      this.renderer.render(this.scene, this.camera);
    }
  }

  getCaptureElements() {
    return {
      container: this.container,
      video: this.mindarThree?.video ?? this.container.querySelector('video'),
      glCanvas: this.renderer?.domElement ?? this.container.querySelector('canvas'),
      activeFilter: this.activeFilter,
    };
  }

  getOrCreateAnchor(anchorIndex) {
    if (!this.anchors.has(anchorIndex)) {
      this.anchors.set(anchorIndex, this.mindarThree.addAnchor(anchorIndex));
    }
    return this.anchors.get(anchorIndex);
  }

  hideAll() {
    this.faceMesh.visible = false;
    for (const wrapper of this.modelWrappers.values()) {
      wrapper.visible = false;
    }
  }

  async applyFilter(filter) {
    this.pendingFilterId = filter.id;

    if (filter.type === 'none') {
      this.hideAll();
      this.activeFilter = filter;
      return;
    }

    if (filter.type === 'face-2d') {
      let mat = this.face2DMaterials.get(filter.id);
      if (!mat) {
        const texture = await loadTexture(filter.texture);
        if (this.pendingFilterId !== filter.id) return;

        texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
        texture.needsUpdate = true;

        mat = new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
          opacity: filter.opacity ?? 1,
          depthWrite: false,
        });
        this.face2DMaterials.set(filter.id, mat);
      }

      if (this.pendingFilterId !== filter.id) return;
      this.hideAll();
      this.faceMesh.material = mat;
      this.faceMesh.renderOrder = 0;
      this.faceMesh.visible = true;
      this.activeFilter = filter;
      return;
    }

    if (filter.type === 'model-3d') {
      let wrapper = this.modelWrappers.get(filter.id);
      if (!wrapper) {
        const model = await loadGLB(filter.model);
        if (this.pendingFilterId !== filter.id) return;

        wrapper = new THREE.Group();
        const instance = model.clone(true);

        instance.traverse((child) => {
          if (child.isMesh) {
            child.renderOrder = 1;
          }
        });

        wrapper.add(instance);
        this.applyTransformToWrapper(wrapper, filter);

        const anchor = this.getOrCreateAnchor(filter.anchorIndex ?? 168);
        anchor.group.add(wrapper);
        this.modelWrappers.set(filter.id, wrapper);
      }

      if (this.pendingFilterId !== filter.id) return;
      this.hideAll();

      if (filter.occluder) {
        this.faceMesh.material = this.occluderMaterial;
        this.faceMesh.renderOrder = -1;
        this.faceMesh.visible = true;
      }

      wrapper.visible = true;
      this.activeFilter = filter;
    }
  }

  applyTransformToWrapper(wrapper, config) {
    const [px, py, pz] = config.position ?? [0, 0, 0];
    const [rx, ry, rz] = config.rotation ?? [0, 0, 0];
    const s = config.scale ?? 1;

    wrapper.position.set(px, py, pz);
    wrapper.rotation.set(degToRad(rx), degToRad(ry), degToRad(rz));
    if (Array.isArray(s)) {
      wrapper.scale.set(s[0], s[1], s[2]);
    } else {
      wrapper.scale.set(s, s, s);
    }
  }

  getActiveTransform() {
    if (!this.activeFilter || this.activeFilter.type !== 'model-3d') return null;
    const wrapper = this.modelWrappers.get(this.activeFilter.id);
    if (!wrapper) return null;

    return {
      x: Number(wrapper.position.x.toFixed(3)),
      y: Number(wrapper.position.y.toFixed(3)),
      z: Number(wrapper.position.z.toFixed(3)),
      rx: Math.round(radToDeg(wrapper.rotation.x)),
      ry: Math.round(radToDeg(wrapper.rotation.y)),
      rz: Math.round(radToDeg(wrapper.rotation.z)),
      scale: Number(wrapper.scale.x.toFixed(3)),
    };
  }

  updateActiveTransform(t) {
    if (!this.activeFilter || this.activeFilter.type !== 'model-3d') return;
    const wrapper = this.modelWrappers.get(this.activeFilter.id);
    if (!wrapper) return;

    wrapper.position.set(t.x, t.y, t.z);
    wrapper.rotation.set(degToRad(t.rx), degToRad(t.ry), degToRad(t.rz));
    wrapper.scale.set(t.scale, t.scale, t.scale);
  }

  resetActiveTransform() {
    if (!this.activeFilter || this.activeFilter.type !== 'model-3d') return null;
    const wrapper = this.modelWrappers.get(this.activeFilter.id);
    if (!wrapper) return null;

    this.applyTransformToWrapper(wrapper, this.activeFilter);
    return this.getActiveTransform();
  }
}