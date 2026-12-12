import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const gltfLoader = new GLTFLoader();
const hdrLoader = new HDRLoader();
const textureLoader = new THREE.TextureLoader();

const TEXTURE_KEYS = [
  'map',
  'normalMap',
  'roughnessMap',
  'metalnessMap',
  'emissiveMap',
  'bumpMap',
  'aoMap',
  'alphaMap',
  'displacementMap',
  'clearcoatMap',
  'clearcoatRoughnessMap'
];

function disposeMaterial(mat) {
  if (!mat) return;
  for (const key of TEXTURE_KEYS) {
    const tex = mat[key];
    if (tex && typeof tex.dispose === 'function') {
      tex.dispose();
    }
  }
  if (typeof mat.dispose === 'function') {
    mat.dispose();
  }
}

export function fitModelToBounds(
  root,
  {
    targetHeight = null,
    targetWidth = null,
    centerXZ = true,
    groundY = 0,
    rotY = 0,
    castShadow = true,
    receiveShadow = true
  } = {}
) {
  root.rotation.set(0, rotY, 0);
  root.scale.setScalar(1);
  root.position.set(0, 0, 0);
  root.updateMatrixWorld(true);

  const initialBox = new THREE.Box3().setFromObject(root);
  const initialSize = new THREE.Vector3();
  initialBox.getSize(initialSize);

  let scale = 1;
  if (targetHeight != null) {
    scale = targetHeight / Math.max(0.001, initialSize.y);
  } else if (targetWidth != null) {
    scale = targetWidth / Math.max(0.001, initialSize.x);
  }
  root.scale.setScalar(scale);
  root.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(root);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);

  if (centerXZ) {
    root.position.x -= center.x;
    root.position.z -= center.z;
  }
  if (groundY !== null && groundY !== undefined) {
    root.position.y += groundY - scaledBox.min.y;
  }

  root.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = castShadow;
      child.receiveShadow = receiveShadow;
    }
  });

  root.updateMatrixWorld(true);
  const finalBox = new THREE.Box3().setFromObject(root);
  const finalSize = new THREE.Vector3();
  finalBox.getSize(finalSize);
  return { root, box: finalBox, size: finalSize };
}

export function createMiniStage3D(
  container,
  {
    fov = 44,
    bg = 0x0b0e16,
    fogColor = null,
    fogDensity = 0,
    hdrUrl = null,
    shadows = true,
    exposure = 1.08,
    className = ''
  } = {}
) {
  const wrap = document.createElement('div');
  wrap.className = `stage3d-wrap ${className}`.trim();
  container.appendChild(wrap);

  const scene = new THREE.Scene();
  if (bg !== null && bg !== undefined) {
    scene.background = new THREE.Color(bg);
  }
  if (fogColor !== null && fogDensity > 0) {
    scene.fog = new THREE.FogExp2(fogColor, fogDensity);
  }

  const initW = Math.max(1, wrap.clientWidth || 560);
  const initH = Math.max(1, wrap.clientHeight || 350);
  const camera = new THREE.PerspectiveCamera(fov, initW / initH, 0.04, 160);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(initW, initH, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = exposure;
  if (shadows) {
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  }
  wrap.appendChild(renderer.domElement);

  let disposed = false;
  let rafId = null;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  let envRT = pmrem.fromScene(roomEnv, 0.04);
  roomEnv.dispose();
  scene.environment = envRT.texture;

  if (hdrUrl) {
    hdrLoader.load(
      hdrUrl,
      (hdrTex) => {
        if (disposed) {
          hdrTex.dispose();
          return;
        }
        const nextEnv = pmrem.fromEquirectangular(hdrTex);
        hdrTex.dispose();
        const prevEnv = envRT;
        envRT = nextEnv;
        scene.environment = envRT.texture;
        prevEnv?.dispose();
      },
      undefined,
      () => {
        // Keep RoomEnvironment fallback silently if HDR fails to load
      }
    );
  }

  const syncSize = () => {
    if (disposed) return;
    const w = Math.max(1, wrap.clientWidth);
    const h = Math.max(1, wrap.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };

  let resizeObserver = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(syncSize);
    resizeObserver.observe(wrap);
  }
  window.addEventListener('resize', syncSize);

  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();

  const updateNDC = (clientX, clientY) => {
    const rect = renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    return true;
  };

  const startLoop = (onTick) => {
    if (rafId) cancelAnimationFrame(rafId);
    let last = performance.now();
    const startTime = last;

    const frame = (now) => {
      if (disposed || !wrap.isConnected) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      const elapsed = (now - startTime) / 1000;
      onTick?.(dt, elapsed);
      if (disposed) return;
      renderer.render(scene, camera);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
  };

  const loadGLB = (url, fitOpts = {}) =>
    new Promise((resolve) => {
      gltfLoader.load(
        url,
        (gltf) => {
          if (disposed) {
            gltf.scene.traverse((obj) => {
              if (obj.isMesh) {
                obj.geometry?.dispose();
                if (Array.isArray(obj.material)) obj.material.forEach(disposeMaterial);
                else disposeMaterial(obj.material);
              }
            });
            resolve(null);
            return;
          }
          const fitted = fitModelToBounds(gltf.scene, fitOpts);
          resolve(fitted);
        },
        undefined,
        () => resolve(null)
      );
    });

  const loadTexture = (url, { repeat = null, srgb = true } = {}) =>
    new Promise((resolve) => {
      textureLoader.load(
        url,
        (tex) => {
          if (disposed) {
            tex.dispose();
            resolve(null);
            return;
          }
          tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
          if (repeat) {
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(repeat[0], repeat[1]);
          }
          resolve(tex);
        },
        undefined,
        () => resolve(null)
      );
    });

  const raycast = (clientX, clientY, targets) => {
    if (disposed || !updateNDC(clientX, clientY)) return [];
    raycaster.setFromCamera(ndc, camera);
    const list = Array.isArray(targets) ? targets : [targets];
    return raycaster.intersectObjects(list, true);
  };

  const raycastGroundPlane = (clientX, clientY, planeY = 0) => {
    if (disposed || !updateNDC(clientX, clientY)) return null;
    raycaster.setFromCamera(ndc, camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -planeY);
    const hit = new THREE.Vector3();
    return raycaster.ray.intersectPlane(plane, hit) ? hit : null;
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    window.removeEventListener('resize', syncSize);

    scene.traverse((obj) => {
      if (obj.isMesh || obj.isLine || obj.isPoints) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach(disposeMaterial);
        else disposeMaterial(obj.material);
      }
    });

    if (scene.background && scene.background.isTexture) {
      scene.background.dispose();
    }
    envRT?.dispose();
    envRT = null;
    pmrem.dispose();
    renderer.dispose();
    try {
      renderer.forceContextLoss();
    } catch {}
    renderer.domElement.remove();
  };

  return {
    wrap,
    canvas: renderer.domElement,
    renderer,
    scene,
    camera,
    get disposed() {
      return disposed;
    },
    startLoop,
    loadGLB,
    loadTexture,
    raycast,
    raycastGroundPlane,
    dispose
  };
}
