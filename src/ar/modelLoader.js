import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const gltfLoader = new GLTFLoader();
const textureLoader = new THREE.TextureLoader();

const modelCache = new Map();
const textureCache = new Map();

export function loadGLB(url) {
  if (modelCache.has(url)) {
    return Promise.resolve(modelCache.get(url));
  }

  return new Promise((resolve, reject) => {
    gltfLoader.load(
      url,
      (gltf) => {
        modelCache.set(url, gltf.scene);
        resolve(gltf.scene);
      },
      undefined,
      (error) => reject(new Error(`Could not load 3D model at "${url}". Check the filename in public/models/.`))
    );
  });
}

export function loadTexture(url) {
  if (textureCache.has(url)) {
    return Promise.resolve(textureCache.get(url));
  }

  return new Promise((resolve, reject) => {
    textureLoader.load(
      url,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        textureCache.set(url, texture);
        resolve(texture);
      },
      undefined,
      () => reject(new Error(`Could not load texture at "${url}". Check the filename in public/textures/.`))
    );
  });
}

export function degToRad(deg) {
  return THREE.MathUtils.degToRad(deg);
}

export function radToDeg(rad) {
  return THREE.MathUtils.radToDeg(rad);
}