import * as THREE from "three";

import { THEME_CONFIG } from "./config.js";
import envelopeFrontUrl from "./assets/envelope_front.png";
import envelopeBackUrl from "./assets/envelope_back.png";
import flapUrl from "./assets/flap.png";
import letterUrl from "./assets/letter.png";

const photoModules = import.meta.glob("./assets/photos/*.{png,jpg,jpeg,webp}", {
  eager: true,
  import: "default"
});

const photoUrls = Object.keys(photoModules)
  .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  .map((key) => photoModules[key]);

const canvas = document.getElementById("sceneCanvas");
const letterOverlay = document.getElementById("letterOverlay");
const letterImage = document.getElementById("letterImage");
const galleryOverlay = document.getElementById("galleryOverlay");
const galleryStack = document.getElementById("galleryStack");

letterImage.src = letterUrl;

const galleryCards = photoUrls.map((file, index) => {
  const card = document.createElement("div");
  card.className = "gallery-card";
  card.dataset.index = String(index);
  card.innerHTML = `<img src="${file}" alt="Photo ${index + 1}" draggable="false" />`;
  galleryStack.appendChild(card);
  return card;
});

function getLayoutMetrics() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const aspect = width / Math.max(height, 1);
  const isMobile = width <= 820;
  const isPortraitMobile = isMobile && aspect < 0.8;
  const shorterSide = Math.min(width, height);

  if (isPortraitMobile) {
    return {
      fov: 52,
      distance: 11.2,
      minDistance: 9.2,
      maxDistance: 15.5,
      groupScale: 0.84,
      pitchMin: -0.28,
      pitchMax: 0.16,
      defaultPitch: -0.06,
      galleryOffsetVW: 16,
      galleryDepth: 86,
      galleryTiltY: 12,
      galleryTiltZ: 5,
      galleryLift: 2,
      letterScale: Math.max(1.75, 2.05 - shorterSide / 900),
      photoScale: Math.max(1.95, 2.24 - shorterSide / 860),
      letterLift: 1.3,
      photoLift: 1.24,
      focusOpacity: 0.36,
      letterBaseX: -0.64,
      letterBaseY: -0.22,
      photoBaseX: 1.08,
      photoBaseY: -0.02,
      contentDepthBoost: 0.1
    };
  }

  if (isMobile) {
    return {
      fov: 40,
      distance: 9.8,
      minDistance: 7.1,
      maxDistance: 14,
      groupScale: 0.94,
      pitchMin: -0.34,
      pitchMax: 0.2,
      defaultPitch: -0.1,
      galleryOffsetVW: 20,
      galleryDepth: 104,
      galleryTiltY: 15,
      galleryTiltZ: 6,
      galleryLift: 3,
      letterScale: 1.35,
      photoScale: 1.48,
      letterLift: 1.14,
      photoLift: 1.1,
      focusOpacity: 0.26,
      letterBaseX: -0.48,
      letterBaseY: -0.19,
      photoBaseX: 0.92,
      photoBaseY: -0.01,
      contentDepthBoost: 0.06
    };
  }

  return {
    fov: 34,
    distance: 8.8,
    minDistance: 6.2,
    maxDistance: 13,
    groupScale: 1,
    pitchMin: -0.38,
    pitchMax: 0.22,
    defaultPitch: -0.12,
    galleryOffsetVW: 24,
    galleryDepth: 120,
    galleryTiltY: 18,
    galleryTiltZ: 7,
    galleryLift: 4,
    letterScale: 1.08,
    photoScale: 1.12,
    letterLift: 1,
    photoLift: 1,
    focusOpacity: 0.18,
    letterBaseX: -0.34,
    letterBaseY: -0.18,
    photoBaseX: 0.82,
    photoBaseY: -0.02,
    contentDepthBoost: 0.02
  };
}

let layout = getLayoutMetrics();

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: window.innerWidth > 820,
  alpha: true,
  powerPreference: "high-performance"
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth > 820 ? 1.75 : 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(THEME_CONFIG.fogColor, 8, 22);

const camera = new THREE.PerspectiveCamera(layout.fov, window.innerWidth / window.innerHeight, 0.1, 100);

const orbit = {
  yaw: 0,
  pitch: layout.defaultPitch,
  targetYaw: 0,
  targetPitch: layout.defaultPitch,
  distance: layout.distance,
  targetDistance: layout.distance,
  minDistance: layout.minDistance,
  maxDistance: layout.maxDistance
};

function updateCamera() {
  orbit.yaw += (orbit.targetYaw - orbit.yaw) * 0.08;
  orbit.pitch += (orbit.targetPitch - orbit.pitch) * 0.08;
  orbit.distance += (orbit.targetDistance - orbit.distance) * 0.08;

  const x = Math.sin(orbit.yaw) * Math.cos(orbit.pitch) * orbit.distance;
  const y = Math.sin(orbit.pitch) * orbit.distance + 0.15;
  const z = Math.cos(orbit.yaw) * Math.cos(orbit.pitch) * orbit.distance;

  camera.position.set(x, y, z);
  camera.lookAt(0, 0.1, 0);
}

scene.add(new THREE.HemisphereLight(0xfff1dc, 0x19131f, 1.55));

const keyLight = new THREE.DirectionalLight(0xffd4a6, 1.05);
keyLight.position.set(-2.8, 4.8, 4.4);
scene.add(keyLight);

const warmLight = new THREE.PointLight(0xf0b06d, 1.4, 14, 2);
warmLight.position.set(0, 1.3, 2.4);
scene.add(warmLight);

const textureLoader = new THREE.TextureLoader();

function makeSoftShadowTexture() {
  const shadowCanvas = document.createElement("canvas");
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const ctx = shadowCanvas.getContext("2d");
  const gradient = ctx.createRadialGradient(64, 64, 10, 64, 64, 64);
  gradient.addColorStop(0, "rgba(0,0,0,0.28)");
  gradient.addColorStop(0.45, "rgba(0,0,0,0.14)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(shadowCanvas);
  texture.needsUpdate = true;
  return texture;
}

function makeBlurredTexture(texture, blurPx = 12) {
  const image = texture.image;
  if (!image || !image.width || !image.height) {
    return null;
  }

  const blurCanvas = document.createElement("canvas");
  blurCanvas.width = image.width;
  blurCanvas.height = image.height;
  const ctx = blurCanvas.getContext("2d");
  ctx.filter = `blur(${blurPx}px)`;
  ctx.drawImage(image, 0, 0, blurCanvas.width, blurCanvas.height);
  ctx.filter = "none";

  const blurred = new THREE.CanvasTexture(blurCanvas);
  blurred.colorSpace = THREE.SRGBColorSpace;
  blurred.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  blurred.needsUpdate = true;
  return blurred;
}

function makeSeamTexture() {
  const seamCanvas = document.createElement("canvas");
  seamCanvas.width = 256;
  seamCanvas.height = 32;
  const ctx = seamCanvas.getContext("2d");
  const gradient = ctx.createLinearGradient(0, 0, 0, 32);
  gradient.addColorStop(0, "rgba(0,0,0,0)");
  gradient.addColorStop(0.5, "rgba(0,0,0,0.18)");
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 32);
  const texture = new THREE.CanvasTexture(seamCanvas);
  texture.needsUpdate = true;
  return texture;
}

function loadTexture(src) {
  const texture = textureLoader.load(src);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  return texture;
}

function makeFocusMistTexture() {
  const mistCanvas = document.createElement("canvas");
  mistCanvas.width = 256;
  mistCanvas.height = 256;
  const ctx = mistCanvas.getContext("2d");
  const gradient = ctx.createRadialGradient(128, 128, 12, 128, 128, 128);
  gradient.addColorStop(0, "rgba(255, 245, 228, 0.55)");
  gradient.addColorStop(0.42, "rgba(255, 240, 220, 0.26)");
  gradient.addColorStop(0.78, "rgba(255, 235, 205, 0.08)");
  gradient.addColorStop(1, "rgba(255, 235, 205, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(mistCanvas);
  texture.needsUpdate = true;
  return texture;
}

const hasPhotos = photoUrls.length > 0;

const textures = {
  front: loadTexture(envelopeFrontUrl),
  back: loadTexture(envelopeBackUrl),
  flap: loadTexture(flapUrl),
  letter: loadTexture(letterUrl),
  photo: hasPhotos ? loadTexture(photoUrls[0]) : null,
  frontBlur: null
};

textures.front.onUpdate = function handleFrontLoaded() {
  if (!textures.frontBlur) {
    textures.frontBlur = makeBlurredTexture(textures.front, 10);
  }
  textures.front.onUpdate = null;
};

const envelopeGroup = new THREE.Group();
scene.add(envelopeGroup);

const shadow = new THREE.Mesh(
  new THREE.CircleGeometry(2.35, 48),
  new THREE.MeshBasicMaterial({ map: makeSoftShadowTexture(), transparent: true, opacity: 0.45, depthWrite: false })
);
shadow.rotation.x = -Math.PI / 2;
shadow.position.set(0, -1.98, 0);
shadow.scale.set(1.22, 0.42, 1);
scene.add(shadow);

const bodyWidth = 4.85;
const bodyHeight = 2.9;
const bodyDepth = 0.018;
const flapHeight = bodyWidth * THEME_CONFIG.flapAspectRatio;

const sideMaterial = new THREE.MeshStandardMaterial({ color: THEME_CONFIG.envelopeEdgeColor, roughness: 0.84 });
const invisibleFaceMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
const bodyMesh = new THREE.Mesh(
  new THREE.BoxGeometry(bodyWidth, bodyHeight, bodyDepth),
  [
    sideMaterial,
    sideMaterial,
    sideMaterial,
    sideMaterial,
    invisibleFaceMaterial,
    invisibleFaceMaterial
  ]
);
envelopeGroup.add(bodyMesh);

const frontPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(bodyWidth, bodyHeight),
  new THREE.MeshBasicMaterial({
    map: textures.front,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.04,
    depthWrite: true
  })
);
frontPlane.position.z = bodyDepth / 2 + 0.002;
frontPlane.renderOrder = 2;
envelopeGroup.add(frontPlane);

const backPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(bodyWidth, bodyHeight),
  new THREE.MeshBasicMaterial({
    map: textures.back,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.04,
    depthWrite: true
  })
);
backPlane.position.z = -(bodyDepth / 2 + 0.002);
backPlane.rotation.y = Math.PI;
backPlane.renderOrder = 2;
envelopeGroup.add(backPlane);

const seamShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(bodyWidth * 0.98, 0.05),
  new THREE.MeshBasicMaterial({ map: makeSeamTexture(), transparent: true, opacity: 0.1, depthWrite: false })
);
seamShadow.position.set(0, bodyHeight / 2 - flapHeight + 0.01, bodyDepth / 2 + 0.003);
envelopeGroup.add(seamShadow);

const frontBlurPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(bodyWidth, bodyHeight),
  new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false
  })
);
frontBlurPlane.position.z = bodyDepth / 2 + 0.004;
frontBlurPlane.renderOrder = 3;
envelopeGroup.add(frontBlurPlane);

const focusMist = new THREE.Mesh(
  new THREE.PlaneGeometry(bodyWidth * 0.92, bodyHeight * 0.8),
  new THREE.MeshBasicMaterial({
    map: makeFocusMistTexture(),
    transparent: true,
    opacity: 0,
    depthWrite: false
  })
);
focusMist.position.set(0.14, 0.08, bodyDepth / 2 + 0.02);
focusMist.renderOrder = 4;
envelopeGroup.add(focusMist);

const letterShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(2.45, 2.95),
  new THREE.MeshBasicMaterial({
    map: makeSoftShadowTexture(),
    transparent: true,
    opacity: 0,
    depthWrite: false
  })
);
letterShadow.position.set(layout.letterBaseX, layout.letterBaseY, bodyDepth / 2 + 0.012);
letterShadow.renderOrder = 4;
envelopeGroup.add(letterShadow);

const photoShadow = new THREE.Mesh(
  new THREE.PlaneGeometry(1.95, 2.28),
  new THREE.MeshBasicMaterial({
    map: makeSoftShadowTexture(),
    transparent: true,
    opacity: 0,
    depthWrite: false
  })
);
photoShadow.position.set(layout.photoBaseX, layout.photoBaseY, bodyDepth / 2 + 0.014);
photoShadow.renderOrder = 4;
envelopeGroup.add(photoShadow);

const flapPivot = new THREE.Group();
flapPivot.position.set(0, bodyHeight / 2, bodyDepth / 2 + 0.001);
envelopeGroup.add(flapPivot);

const flapMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(bodyWidth, flapHeight),
  new THREE.MeshBasicMaterial({
    map: textures.flap,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.04,
    side: THREE.DoubleSide,
    depthWrite: true,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2
  })
);
flapMesh.position.set(0, -flapHeight / 2, 0);
flapMesh.renderOrder = 4;
flapPivot.add(flapMesh);

const letterMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(2.18, 2.9),
  new THREE.MeshBasicMaterial({
    map: textures.letter,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.04,
    side: THREE.FrontSide,
    depthWrite: true
  })
);
letterMesh.position.set(-0.34, -0.18, 0.07);
letterMesh.rotation.z = -0.08;
letterMesh.renderOrder = 5;
envelopeGroup.add(letterMesh);

const photoMesh = new THREE.Mesh(
  new THREE.PlaneGeometry(1.5, 2.02),
  new THREE.MeshBasicMaterial({
    map: textures.photo,
    color: 0xffffff,
    transparent: true,
    alphaTest: 0.04,
    side: THREE.FrontSide,
    depthWrite: true
  })
);
photoMesh.position.set(0.78, -0.02, 0.15);
photoMesh.rotation.z = 0.13;
photoMesh.renderOrder = 6;
envelopeGroup.add(photoMesh);

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

const state = {
  mode: "closed",
  openProgress: 0,
  letterProgress: 0,
  galleryProgress: 0,
  galleryIndex: 0,
  dragging: false,
  moved: false,
  dragStartX: 0,
  dragStartY: 0,
  lastX: 0,
  lastY: 0,
  activePointers: new Map(),
  pinchDistance: 0
};

function frontFacing() {
  const localCamera = envelopeGroup.worldToLocal(camera.position.clone());
  return localCamera.z > 0;
}

function updatePointer(event) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

function hitObjects(event, objects) {
  updatePointer(event);
  raycaster.setFromCamera(pointer, camera);
  return raycaster.intersectObjects(objects, false);
}

function setMode(nextMode) {
  state.mode = nextMode;
  letterOverlay.classList.toggle("is-visible", nextMode === "letter");
  letterOverlay.setAttribute("aria-hidden", nextMode === "letter" ? "false" : "true");
  galleryOverlay.classList.toggle("is-visible", nextMode === "gallery");
  galleryOverlay.setAttribute("aria-hidden", nextMode === "gallery" ? "false" : "true");
}

function updateGallery() {
  galleryCards.forEach((card, index) => {
    const offset = index - state.galleryIndex;
    const abs = Math.abs(offset);
    const visible = abs < 3;
    card.style.opacity = visible ? String(abs === 0 ? 1 : 0.55) : "0";
    card.style.zIndex = String(20 - abs);
    card.style.transform = `
      translate3d(calc(-50% + ${offset * layout.galleryOffsetVW}vw), calc(-50% + ${abs * layout.galleryLift}px), ${-abs * layout.galleryDepth}px)
      rotateY(${offset * -layout.galleryTiltY}deg)
      rotateZ(${offset * -layout.galleryTiltZ}deg)
      scale(${1 - Math.min(abs * 0.14, 0.28)})
    `;
  });
}

function animate() {
  requestAnimationFrame(animate);

  updateCamera();

  state.openProgress += ((state.mode === "closed" ? 0 : 1) - state.openProgress) * 0.08;
  state.letterProgress += ((state.mode === "letter" ? 1 : 0) - state.letterProgress) * 0.1;
  state.galleryProgress += ((state.mode === "gallery" ? 1 : 0) - state.galleryProgress) * 0.1;

  const time = performance.now() * 0.001;
  const floatY = Math.sin(time * 1.25) * 0.1;
  const floatRot = Math.sin(time * 0.8) * 0.015;
  const contentLift = Math.max(0, (state.openProgress - 0.16) / 0.84);
  const hideInside = Math.max(state.letterProgress, state.galleryProgress);
  const isFrontView = frontFacing();
  const openFocus = Math.max(0, (state.openProgress - 0.22) / 0.78);

  envelopeGroup.position.y = floatY;
  envelopeGroup.rotation.z = floatRot;
  envelopeGroup.scale.setScalar(layout.groupScale);
  shadow.scale.x = layout.groupScale * (1.14 + Math.sin(time * 1.25) * 0.03);
  shadow.scale.y = layout.groupScale * (0.4 + Math.sin(time * 1.25) * -0.015);

  flapPivot.rotation.x = -Math.PI * 0.98 * state.openProgress;
  seamShadow.material.opacity = Math.max(0, 0.1 * (1 - state.openProgress * 1.4));

  letterMesh.position.set(
    layout.letterBaseX,
    layout.letterBaseY + contentLift * 0.92 * layout.letterLift,
    0.07 + contentLift * (0.32 + layout.contentDepthBoost)
  );
  photoMesh.position.set(
    layout.photoBaseX,
    layout.photoBaseY + contentLift * 0.84 * layout.photoLift,
    0.15 + contentLift * (0.42 + layout.contentDepthBoost)
  );
  letterMesh.scale.setScalar(layout.letterScale);
  photoMesh.scale.setScalar(layout.photoScale);
  letterShadow.position.set(letterMesh.position.x - 0.06, letterMesh.position.y - 0.08, bodyDepth / 2 + 0.014);
  photoShadow.position.set(photoMesh.position.x + 0.05, photoMesh.position.y - 0.08, bodyDepth / 2 + 0.016);
  letterShadow.scale.set(layout.letterScale * 1.02, layout.letterScale * 0.9, 1);
  photoShadow.scale.set(layout.photoScale * 0.9, layout.photoScale * 0.86, 1);

  letterMesh.material.opacity = contentLift * (1 - hideInside * 0.95);
  photoMesh.material.opacity = hasPhotos ? contentLift * (1 - hideInside * 0.95) : 0;
  frontPlane.material.opacity = (1 - hideInside * 0.92) * (1 - openFocus * 0.22);
  backPlane.material.opacity = 1 - hideInside * 0.92;
  flapMesh.material.opacity = (isFrontView ? 1 : Math.max(0, state.openProgress - 0.15) / 0.85) * (1 - hideInside * 0.92) * (1 - openFocus * 0.18);
  sideMaterial.opacity = (1 - hideInside * 0.92) * (1 - openFocus * 0.28);
  sideMaterial.transparent = true;
  if (textures.frontBlur && frontBlurPlane.material.map !== textures.frontBlur) {
    frontBlurPlane.material.map = textures.frontBlur;
    frontBlurPlane.material.needsUpdate = true;
  }
  frontBlurPlane.material.opacity = isFrontView ? openFocus * 0.32 * (1 - hideInside * 0.5) : 0;
  seamShadow.visible = isFrontView;
  focusMist.material.opacity = isFrontView ? openFocus * layout.focusOpacity * (1 - hideInside * 0.65) : 0;
  focusMist.visible = focusMist.material.opacity > 0.001;
  frontBlurPlane.visible = frontBlurPlane.material.opacity > 0.001;
  letterShadow.material.opacity = isFrontView ? openFocus * 0.24 * (1 - hideInside * 0.55) : 0;
  photoShadow.material.opacity = hasPhotos && isFrontView ? openFocus * 0.28 * (1 - hideInside * 0.55) : 0;
  letterShadow.visible = letterShadow.material.opacity > 0.001;
  photoShadow.visible = photoShadow.material.opacity > 0.001;
  letterMesh.visible = isFrontView && letterMesh.material.opacity > 0.001;
  photoMesh.visible = hasPhotos && isFrontView && photoMesh.material.opacity > 0.001;

  renderer.render(scene, camera);
}

function pointInsideRect(rect, x, y) {
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

function updateActivePointer(event) {
  state.activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
}

function removeActivePointer(event) {
  state.activePointers.delete(event.pointerId);
  if (state.activePointers.size < 2) {
    state.pinchDistance = 0;
  }
}

function getPinchDistance() {
  const points = Array.from(state.activePointers.values());
  if (points.length < 2) {
    return 0;
  }

  return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
}

window.addEventListener("resize", () => {
  layout = getLayoutMetrics();
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.fov = layout.fov;
  orbit.pitch = Math.max(layout.pitchMin, Math.min(layout.pitchMax, orbit.pitch));
  orbit.targetPitch = Math.max(layout.pitchMin, Math.min(layout.pitchMax, orbit.targetPitch));
  orbit.distance = orbit.targetDistance = layout.distance;
  orbit.minDistance = layout.minDistance;
  orbit.maxDistance = layout.maxDistance;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth > 820 ? 1.75 : 2));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  updateGallery();
});

window.addEventListener("pointerdown", (event) => {
  updateActivePointer(event);

  if (state.activePointers.size === 2 && (state.mode === "closed" || state.mode === "open")) {
    state.pinchDistance = getPinchDistance();
  }

  state.dragging = true;
  state.moved = false;
  state.dragStartX = event.clientX;
  state.dragStartY = event.clientY;
  state.lastX = event.clientX;
  state.lastY = event.clientY;
});

window.addEventListener("pointermove", (event) => {
  if (state.activePointers.has(event.pointerId)) {
    updateActivePointer(event);
  }

  if (state.activePointers.size >= 2 && (state.mode === "closed" || state.mode === "open")) {
    const nextPinchDistance = getPinchDistance();
    if (state.pinchDistance) {
      orbit.targetDistance = Math.max(
        orbit.minDistance,
        Math.min(orbit.maxDistance, orbit.targetDistance - (nextPinchDistance - state.pinchDistance) * 0.012)
      );
    }
    state.pinchDistance = nextPinchDistance;
    state.moved = true;
    return;
  }

  if (!state.dragging) {
    return;
  }

  const dx = event.clientX - state.lastX;
  const dy = event.clientY - state.lastY;
  if (Math.hypot(event.clientX - state.dragStartX, event.clientY - state.dragStartY) > 8) {
    state.moved = true;
  }

  if (state.mode === "closed" || state.mode === "open") {
    orbit.targetYaw -= dx * 0.01;
    orbit.targetPitch = Math.max(layout.pitchMin, Math.min(layout.pitchMax, orbit.targetPitch - dy * 0.006));
  }

  state.lastX = event.clientX;
  state.lastY = event.clientY;
});

window.addEventListener("pointerup", (event) => {
  removeActivePointer(event);

  if (state.pinchDistance === 0 && state.activePointers.size > 0) {
    state.moved = true;
  }

  const deltaX = event.clientX - state.dragStartX;
  const deltaY = event.clientY - state.dragStartY;
  const swipe = Math.abs(deltaX) > 34 && Math.abs(deltaX) > Math.abs(deltaY);

  if (state.mode === "gallery") {
    if (swipe) {
      state.galleryIndex = Math.max(0, Math.min(galleryCards.length - 1, state.galleryIndex + (deltaX < 0 ? 1 : -1)));
      updateGallery();
    } else if (!galleryCards.some((card) => pointInsideRect(card.getBoundingClientRect(), event.clientX, event.clientY))) {
      setMode("open");
    }
    state.dragging = false;
    return;
  }

  if (state.mode === "letter") {
    if (!pointInsideRect(letterImage.getBoundingClientRect(), event.clientX, event.clientY)) {
      setMode("open");
    }
    state.dragging = false;
    return;
  }

  if (state.moved) {
    state.dragging = false;
    return;
  }

  const interactiveObjects = hasPhotos
    ? [letterMesh, photoMesh, flapMesh, frontPlane, bodyMesh]
    : [letterMesh, flapMesh, frontPlane, bodyMesh];
  const hits = hitObjects(event, interactiveObjects);

  if (state.mode === "closed" && frontFacing() && hits.length) {
    setMode("open");
  } else if (state.mode === "open") {
    if (!frontFacing()) {
      setMode("closed");
    } else {
      const hit = hits[0] && hits[0].object;
      if (hit === letterMesh) {
        setMode("letter");
      } else if (hit === photoMesh && hasPhotos) {
        setMode("gallery");
        updateGallery();
      } else {
        setMode("closed");
      }
    }
  }

  state.dragging = false;
});

window.addEventListener("pointercancel", (event) => {
  removeActivePointer(event);
  state.dragging = false;
});

window.addEventListener("wheel", (event) => {
  if (state.mode === "closed" || state.mode === "open") {
    event.preventDefault();
    orbit.targetDistance = Math.max(orbit.minDistance, Math.min(orbit.maxDistance, orbit.targetDistance + event.deltaY * 0.004));
  }
}, { passive: false });

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (state.mode === "letter" || state.mode === "gallery") {
      setMode("open");
    } else if (state.mode === "open") {
      setMode("closed");
    }
  }

  if (state.mode === "gallery" && galleryCards.length > 0) {
    if (event.key === "ArrowLeft") {
      state.galleryIndex = Math.max(0, state.galleryIndex - 1);
      updateGallery();
    }
    if (event.key === "ArrowRight") {
      state.galleryIndex = Math.min(galleryCards.length - 1, state.galleryIndex + 1);
      updateGallery();
    }
  }
});

setMode("closed");
updateGallery();
animate();
