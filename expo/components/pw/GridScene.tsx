import { useCallback, useEffect, useRef } from "react";
import { type StyleProp, View, type ViewStyle } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import * as THREE from "three/webgpu";

import { Scene3D, type Scene3DApi } from "@/components/three";
import { useReduceMotion } from "@/lib/motion";

/** Radians the camera goes round the car per point of drag. */
const TURN_PER_POINT = 0.008;
const FRICTION = 2.6;
/** One start: five lights a second apart, a hold, then out. */
const LIGHT_STEP = 0.9;
const HOLD = 1.6;
const DARK = 2.2;
const CYCLE = LIGHT_STEP * 5 + HOLD + DARK;
const CAMERA_RADIUS = 6.1;
const CAMERA_HEIGHT = 1.75;
const REST_YAW = 0.48;

type Orbit = { yaw: number; speed: number; grab: number; held: boolean };

function box(w: number, h: number, d: number, material: THREE.Material, x: number, y: number, z: number, radius = 0.04) {
  const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(radius, w / 2, h / 2, d / 2)), material);
  mesh.position.set(x, y, z);
  return mesh;
}

/** A single-seater built from a few shared materials: nose toward +z. */
function buildCar(paint: THREE.Material, carbon: THREE.Material, rubber: THREE.Material, rim: THREE.Material) {
  const car = new THREE.Group();
  car.add(box(0.62, 0.3, 2.3, paint, 0, 0.4, -0.2, 0.12)); // tub and engine cover
  car.add(box(0.34, 0.2, 1.3, paint, 0, 0.34, 1.45, 0.09)); // nose
  car.add(box(1.5, 0.05, 0.42, carbon, 0, 0.17, 2.02)); // front wing
  car.add(box(0.05, 0.2, 0.42, paint, 0.75, 0.25, 2.02));
  car.add(box(0.05, 0.2, 0.42, paint, -0.75, 0.25, 2.02));
  car.add(box(0.5, 0.26, 1.15, paint, 0.5, 0.36, -0.25, 0.1)); // sidepods
  car.add(box(0.5, 0.26, 1.15, paint, -0.5, 0.36, -0.25, 0.1));
  car.add(box(1.3, 0.05, 2.9, carbon, 0, 0.14, 0.1)); // floor
  car.add(box(0.16, 0.34, 0.9, paint, 0, 0.68, -0.75, 0.07)); // airbox and fin
  car.add(box(1.2, 0.06, 0.34, paint, 0, 0.95, -1.62)); // rear wing
  car.add(box(0.05, 0.5, 0.4, carbon, 0.6, 0.74, -1.62));
  car.add(box(0.05, 0.5, 0.4, carbon, -0.6, 0.74, -1.62));
  car.add(box(0.36, 0.14, 0.5, carbon, 0, 0.56, 0.32, 0.06)); // cockpit opening
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 8, 24, Math.PI), carbon);
  halo.position.set(0, 0.6, 0.34);
  halo.rotation.set(-0.25, 0, 0);
  car.add(halo);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.14, 20, 14), rim);
  helmet.position.set(0, 0.66, 0.24);
  car.add(helmet);

  const tyre = new THREE.CylinderGeometry(0.36, 0.36, 0.36, 28);
  const hub = new THREE.CylinderGeometry(0.2, 0.2, 0.37, 20);
  const wheels: THREE.Object3D[] = [];
  for (const [x, z, scale] of [
    [0.78, 1.3, 0.94],
    [-0.78, 1.3, 0.94],
    [0.8, -1.2, 1],
    [-0.8, -1.2, 1],
  ] as const) {
    const wheel = new THREE.Group();
    const outer = new THREE.Mesh(tyre, rubber);
    outer.rotation.z = Math.PI / 2;
    const inner = new THREE.Mesh(hub, rim);
    inner.rotation.z = Math.PI / 2;
    wheel.add(outer, inner);
    wheel.scale.setScalar(scale);
    wheel.position.set(x, 0.36 * scale, z);
    car.add(wheel);
    wheels.push(wheel);
  }
  return { car, wheels };
}

/**
 * The starting grid at night: a single-seater in its slot under the gantry, the five lights coming on one by one and
 * going out together. A sideways drag walks the camera round the car; let go and it drifts back to rest.
 */
export function GridScene({ style }: { style?: StyleProp<ViewStyle> }) {
  const reduceMotion = useReduceMotion();
  const still = useRef(reduceMotion);
  const orbit = useRef<Orbit>({ yaw: REST_YAW, speed: 0, grab: 0, held: false });
  const parts = useRef<{
    lamps: THREE.Mesh[];
    on: THREE.Material;
    off: THREE.Material;
    car: THREE.Object3D;
    glow: THREE.PointLight;
  } | null>(null);

  useEffect(() => {
    still.current = reduceMotion;
  }, [reduceMotion]);

  const setup = useCallback(({ scene, shadow, markReady }: Scene3DApi) => {
    const asphalt = new THREE.MeshStandardMaterial({ color: "#23262f", roughness: 0.82 });
    const line = new THREE.MeshStandardMaterial({ color: "#e9e6dc", roughness: 0.7 });
    const steel = new THREE.MeshStandardMaterial({ color: "#2b2f3b", roughness: 0.55, metalness: 0.6 });
    const paint = new THREE.MeshStandardMaterial({ color: "#e0202b", roughness: 0.32, metalness: 0.25 });
    const carbon = new THREE.MeshStandardMaterial({ color: "#191b22", roughness: 0.45, metalness: 0.4 });
    const rubber = new THREE.MeshStandardMaterial({ color: "#14151a", roughness: 0.92 });
    const rim = new THREE.MeshStandardMaterial({ color: "#d9dbe2", roughness: 0.3, metalness: 0.8 });
    const on = new THREE.MeshStandardMaterial({ color: "#ff2a2a", emissive: "#ff1a1a", emissiveIntensity: 2.4, roughness: 0.4 });
    const off = new THREE.MeshStandardMaterial({ color: "#3a1418", roughness: 0.5 });

    const track = new THREE.Mesh(new THREE.PlaneGeometry(26, 140), asphalt);
    track.rotation.x = -Math.PI / 2;
    track.position.z = -30;
    scene.add(track);

    // The painted slots: the car's own, and the ones running out behind it.
    const paintLine = (w: number, d: number, x: number, z: number) => {
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), line);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, 0.006, z);
      scene.add(mesh);
    };
    for (let row = 0; row < 7; row++) {
      const side = row % 2 === 0 ? 0 : 3.4;
      const z = 2.6 - row * 5.2;
      paintLine(2.3, 0.14, side - (row % 2 === 0 ? 0 : 0), z);
      paintLine(0.14, 1.1, side - 1.08, z - 0.55);
      paintLine(0.14, 1.1, side + 1.08, z - 0.55);
    }
    paintLine(0.16, 140, -5.2, -30);
    paintLine(0.16, 140, 8.6, -30);

    // The gantry, with the five lights it carries.
    const gantry = new THREE.Group();
    gantry.add(box(0.3, 5.4, 0.3, steel, -6.4, 2.7, 0));
    gantry.add(box(0.3, 5.4, 0.3, steel, 9.8, 2.7, 0));
    gantry.add(box(16.6, 0.34, 0.34, steel, 1.7, 5.3, 0));
    gantry.add(box(16.6, 0.16, 0.16, steel, 1.7, 4.6, 0));
    gantry.add(box(3.9, 0.9, 0.3, carbon, 0, 4.2, 0.12, 0.1));
    const lamp = new THREE.SphereGeometry(0.27, 20, 14);
    const lamps: THREE.Mesh[] = [];
    for (let i = 0; i < 5; i++) {
      const mesh = new THREE.Mesh(lamp, off);
      mesh.position.set(-1.44 + i * 0.72, 4.2, 0.3);
      mesh.scale.z = 0.5;
      gantry.add(mesh);
      lamps.push(mesh);
    }
    gantry.position.z = -7.5;
    scene.add(gantry);

    // Low walls and stands that dissolve into the haze give the place its size.
    for (const x of [-7.4, 11]) {
      scene.add(box(0.5, 0.9, 120, steel, x, 0.45, -34));
      for (let i = 0; i < 4; i++) scene.add(box(5, 4 + i * 0.6, 14, carbon, x + (x < 0 ? -4.5 : 4.5), 2 + i * 0.3, -22 - i * 20, 0.2));
    }

    const { car } = buildCar(paint, carbon, rubber, rim);
    scene.add(car);
    shadow(car, { radius: 1.9, opacity: 0.6 });

    // The red of the lights on the car's back, as on the poster.
    const glow = new THREE.PointLight("#ff2a2a", 0, 22, 1.6);
    glow.position.set(0, 4, -6.6);
    scene.add(glow);

    parts.current = { lamps, on, off, car, glow };
    markReady();
    return () => {
      parts.current = null;
    };
  }, []);

  const frame = useCallback((api: Scene3DApi, dt: number, elapsed: number) => {
    const p = parts.current;
    if (!p) return;
    const o = orbit.current;
    if (!o.held) {
      o.yaw += o.speed * dt;
      o.speed *= Math.exp(-FRICTION * dt);
      // Left alone, the camera drifts back to the poster's angle.
      if (Math.abs(o.speed) < 0.05) o.yaw += (REST_YAW - o.yaw) * (1 - Math.exp(-0.9 * dt));
    }
    const idle = still.current ? 0 : Math.sin(elapsed * 0.22) * 0.09;
    const yaw = o.yaw + idle;
    api.camera.position.set(Math.sin(yaw) * CAMERA_RADIUS, CAMERA_HEIGHT + (still.current ? 0 : Math.sin(elapsed * 0.31) * 0.06), Math.cos(yaw) * CAMERA_RADIUS);
    api.camera.lookAt(0, 0.75, -0.6);

    const at = still.current ? LIGHT_STEP * 5 : elapsed % CYCLE;
    const lit = at < LIGHT_STEP * 5 + HOLD ? Math.min(5, Math.floor(at / LIGHT_STEP) + 1) : 0;
    for (let i = 0; i < p.lamps.length; i++) {
      const lampMesh = p.lamps[i];
      if (lampMesh) lampMesh.material = i < lit ? p.on : p.off;
    }
    p.glow.intensity = lit * 9;
    // The engine's tremor while it waits; it settles when the lights go out.
    p.car.position.y = still.current || lit === 0 ? 0 : Math.sin(elapsed * 46) * 0.0035;
  }, []);

  const pan = usePanGesture({
    runOnJS: true,
    activeOffsetX: [-10, 10],
    failOffsetY: [-12, 12],
    onBegin: () => {
      const o = orbit.current;
      o.held = true;
      o.speed = 0;
      o.grab = o.yaw;
    },
    onUpdate: (e) => {
      orbit.current.yaw = orbit.current.grab - e.translationX * TURN_PER_POINT;
    },
    onDeactivate: (e) => {
      orbit.current.speed = -e.velocityX * TURN_PER_POINT;
    },
    onFinalize: () => {
      orbit.current.held = false;
    },
  });

  return (
    <GestureDetector gesture={pan}>
      {/* The caller's size sits on a plain view: the scene fills it. */}
      <View style={style} collapsable={false}>
      <Scene3D
        label="Una monoposto rossa sulla griglia di partenza, di notte, sotto i cinque semafori"
        poster={require("../../assets/grid-poster.jpg")}
        look={{ zenith: "#070b1c", horizon: "#27305a", ground: "#1b1e2a", sun: "#ffd9a8", sunElevation: 34, sunAzimuth: -50, haze: 0.55 }}
        camera={{ fov: 34, position: [2.8, CAMERA_HEIGHT, 5.4], target: [0, 0.75, -0.6] }}
        setup={setup}
        frame={frame}
        style={{ flex: 1 }}
      />
      </View>
    </GestureDetector>
  );
}
