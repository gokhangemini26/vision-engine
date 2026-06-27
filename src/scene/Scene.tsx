import React, { useRef, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  Environment,
  Lightformer,
  ContactShadows,
  OrbitControls,
} from '@react-three/drei';
import {
  EffectComposer,
  Bloom,
  DepthOfField,
  Vignette,
  Noise,
} from '@react-three/postprocessing';
import { BlendFunction } from 'postprocessing';
import * as THREE from 'three';
import { InspectionRig } from './InspectionRig';
import { VisionAsset } from '../vision-engine/runtime/VisionAsset';
import * as TL from './timeline';

// reused scratch vectors (no per-frame allocation)
const _dp = new THREE.Vector3();
const _dt = new THREE.Vector3();
const _look = new THREE.Vector3();

interface SceneProps {
  onReveal: () => void;
  onHandoff: () => void;
  inspect: boolean;
  override: boolean;
  directorConfig: any;
}

/**
 * Director — the single sequencer. Owns the clock and writes every
 * story-driven value into the camera, lights, fog, and post effects.
 * Honors the engine rule: the camera is driven by an absolute timeline,
 * never by scroll. At HANDOFF it relinquishes control to OrbitControls.
 */
const Director: React.FC<{
  lights: {
    key: React.RefObject<THREE.DirectionalLight>;
    fill: React.RefObject<THREE.DirectionalLight>;
    rim: React.RefObject<THREE.SpotLight>;
    amb: React.RefObject<THREE.AmbientLight>;
    back: React.RefObject<THREE.PointLight>;
  };
  effects: {
    bloom: React.MutableRefObject<any>;
    dof: React.MutableRefObject<any>;
  };
  onReveal: () => void;
  onHandoff: () => void;
}> = ({ lights, effects, onReveal, onHandoff }) => {
  const { camera, scene, gl } = useThree();
  // Director Review aid: ?t=SECONDS freezes the timeline at an exact beat.
  const freeze = (() => {
    const p = new URLSearchParams(window.location.search).get('t');
    return p !== null ? parseFloat(p) : null;
  })();
  const start = useRef<number | null>(null);
  const revealed = useRef(false);
  const handed = useRef(false);
  const focusVec = useRef(new THREE.Vector3());
  const smoothPos = useRef(new THREE.Vector3());
  const smoothTarget = useRef(new THREE.Vector3());
  const inited = useRef(false);

  // Establish atmospheric depth on frame one.
  if (!scene.fog) scene.fog = new THREE.FogExp2(0x030303, TL.fogTrack[0].v);

  useFrame((state, delta) => {
    if (start.current === null) start.current = state.clock.elapsedTime;
    const t = freeze !== null ? freeze : state.clock.elapsedTime - start.current;

    // Master exposure — the iris opening from void to hero.
    gl.toneMappingExposure = TL.sampleScalar(TL.exposureTrack, t);

    // Atmosphere always clears on schedule.
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.density = TL.sampleScalar(TL.fogTrack, t);
    }

    // Lighting — motivated reveal (rim before key).
    if (lights.key.current) lights.key.current.intensity = TL.sampleScalar(TL.keyTrack, t);
    if (lights.fill.current) lights.fill.current.intensity = TL.sampleScalar(TL.fillTrack, t);
    if (lights.rim.current) lights.rim.current.intensity = TL.sampleScalar(TL.rimTrack, t);
    if (lights.amb.current) lights.amb.current.intensity = TL.sampleScalar(TL.ambTrack, t);
    if (lights.back.current) lights.back.current.intensity = TL.sampleScalar(TL.backLightTrack, t);

    // Post — bloom + focus pull.
    if (effects.bloom.current) effects.bloom.current.intensity = TL.sampleScalar(TL.bloomTrack, t);
    if (effects.dof.current) {
      const f = TL.sampleVec(TL.focusPos, t);
      focusVec.current.set(f[0], f[1], f[2]);
      if (effects.dof.current.target) effects.dof.current.target.copy(focusVec.current);
      effects.dof.current.bokehScale = TL.sampleScalar(TL.bokehTrack, t);
    }

    // Hero overlay trigger.
    if (!revealed.current && t >= 15) {
      revealed.current = true;
      onReveal();
    }

    // Camera — intended timeline pose + handheld layer, until orbit handoff.
    if (t < TL.HANDOFF) {
      const p = TL.sampleVec(TL.camPos, t);
      const c = TL.sampleVec(TL.camTarget, t);
      _dp.set(p[0], p[1], p[2]);
      _dt.set(c[0], c[1], c[2]);

      if (!inited.current) {
        smoothPos.current.copy(_dp);
        smoothTarget.current.copy(_dt);
        inited.current = true;
      }
      // Dolly inertia — the rig has mass; it eases toward the mark, never snaps.
      const a = 1 - Math.exp(-3.2 * Math.min(delta, 0.05));
      smoothPos.current.lerp(_dp, a);
      smoothTarget.current.lerp(_dt, a);

      // Handheld micro-motion — summed sines drift like a real operator's hands.
      const settle = t > 16 ? 0.65 : 1;          // locks off slightly at the hero
      const reveal = Math.min(1, t / 3 + 0.15);  // calmer in the void
      const amp = settle * reveal;
      const sway = (k: number, f: number, ph: number) => Math.sin(t * f + ph) * k;
      const ox = (sway(0.013, 0.5, 0) + sway(0.005, 1.27, 2.1)) * amp;
      const oy = (sway(0.011, 0.43, 1.0) + sway(0.004, 1.69, 0.5)) * amp;
      const oz = sway(0.007, 0.37, 3.0) * amp;
      const roll = (sway(0.0016, 0.41, 0) + sway(0.0008, 1.13, 2.0)) * amp;
      const tx = sway(0.006, 0.47, 1.7) * amp;
      const ty = sway(0.005, 0.39, 0.3) * amp;

      camera.position.set(
        smoothPos.current.x + ox,
        smoothPos.current.y + oy,
        smoothPos.current.z + oz
      );
      _look.set(
        smoothTarget.current.x + tx,
        smoothTarget.current.y + ty,
        smoothTarget.current.z
      );
      camera.lookAt(_look);
      camera.rotateZ(roll);

      // Lens breathing — focal length micro-shifts the way a real lens does.
      const cam = camera as THREE.PerspectiveCamera;
      cam.fov = TL.sampleScalar(TL.fovTrack, t) + Math.sin(t * 0.6) * 0.16 + Math.sin(t * 1.7 + 1) * 0.07;
      cam.updateProjectionMatrix();
    } else if (!handed.current) {
      handed.current = true;
      onHandoff();
    }
  });

  return null;
};

export const Scene: React.FC<SceneProps> = ({ onReveal, onHandoff, inspect, override, directorConfig }) => {
  const three = useThree();
  useEffect(() => { (window as any).__VE = three; }, [three]);
  const keyRef = useRef<THREE.DirectionalLight>(null);
  const fillRef = useRef<THREE.DirectionalLight>(null);
  const rimRef = useRef<THREE.SpotLight>(null);
  const ambRef = useRef<THREE.AmbientLight>(null);
  const backRef = useRef<THREE.PointLight>(null);
  const bloomRef = useRef<any>(null);
  const dofRef = useRef<any>(null);

  const [interactive, setInteractive] = useState(false);
  const isIceCream = directorConfig?.intent?.asset?.type === 'ice_cream';

  return (
    <>
      {/* ---- Cinematic lighting rig (timeline-driven); off in inspection ---- */}
      {!inspect && (
        <>
          <ambientLight ref={ambRef} intensity={isIceCream ? 1.0 : TL.ambTrack[0].v} />
          <directionalLight
            ref={keyRef}
            position={[3.5, 5, 4]}
            intensity={isIceCream ? 2.5 : 0}
            color={directorConfig.lighting.keyColor}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-bias={-0.0002}
          >
            <orthographicCamera attach="shadow-camera" args={[-4, 4, 4, -4, 0.1, 20]} />
          </directionalLight>
          <directionalLight ref={fillRef} position={[-4, 1.5, 3]} intensity={isIceCream ? 1.5 : 0} color={'#9fb8ff'} />
          <spotLight
            ref={rimRef}
            position={[-1.5, 3.5, -4.5]}
            angle={0.5}
            penumbra={1}
            intensity={isIceCream ? 1.0 : 0}
            color={directorConfig.lighting.rimColor}
            distance={20}
          />
          {/* warm practical kicker on the gold cap */}
          {!isIceCream && <pointLight position={[1.2, 1.6, 1.4]} intensity={4} color={'#ffd9a0'} distance={6} decay={2} />}
          {/* SC03 amber backlight - transmits through the liquid, then fades */}
          {!isIceCream && <pointLight ref={backRef} position={[0, -0.1, -1.4]} intensity={0} color={'#ff9b38'} distance={4} decay={2} />}
        </>
      )}

      {/* ---- Asset validation rig (100mm / f1.4 / strong rim / close-up) ---- */}
      {inspect && <InspectionRig />}
      
      {/* ---- Reflection environment ----
           Noir for the cinematic hero; a brighter neutral studio in inspection
           so imported glass refraction and metal reflections actually read. */}
      <Environment resolution={512} background={false}>
        <color attach="background" args={[directorConfig.environment.backgroundColor]} />
        {/* one dominant warm key softbox */}
        <Lightformer intensity={inspect ? 4 : 1.4} position={[2.5, 3, 2]} scale={[2, 6, 1]} color={'#fff4e0'} />
        {/* cool fill - low for noir negative fill, full for studio inspection */}
        <Lightformer intensity={inspect ? 2.6 : 0.45} position={[-3, 1, 2]} scale={[1.6, 5, 1]} color={'#bcd2ff'} />
        {/* soft top kick */}
        <Lightformer intensity={inspect ? 2.2 : 0.55} position={[1.6, 4, -2]} scale={[3, 1.5, 1]} color={'#ffffff'} />
        {/* tall soft streak down the right facet */}
        <Lightformer intensity={inspect ? 2.4 : 1.0} position={[1.5, 0.4, 3]} scale={[0.4, 5, 1]} color={'#fff6e6'} />
        {/* inspection-only frontal softbox so the front face shows reflections */}
        {inspect && <Lightformer intensity={2} position={[0, 0.5, 4]} scale={[4, 4, 1]} color={'#ffffff'} />}
      </Environment>

      {/* ---- Hero asset (GLB pipeline) ---- */}
      <VisionAsset asset={directorConfig.intent.name || 'luxury-obsidian-whiskey-bottle'} />

      {/* ---- Ground: dark reflective plinth + contact shadow ---- */}
      {!isIceCream && <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.74, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color={'#070707'} metalness={0.85} roughness={0.55} />
      </mesh>}
      {!isIceCream && <ContactShadows
        position={[0, -0.73, 0]}
        opacity={0.65}
        scale={9}
        blur={2.6}
        far={4}
        resolution={1024}
        color={'#000000'}
      />}

      {!inspect && !isIceCream && (
        <Director
          lights={{ key: keyRef, fill: fillRef, rim: rimRef, amb: ambRef, back: backRef }}
          effects={{ bloom: bloomRef, dof: dofRef }}
          onReveal={onReveal}
          onHandoff={() => {
            setInteractive(true);
            onHandoff();
          }}
        />
      )}
      {!inspect && isIceCream && (
        <group>
          {(() => {
            if (!interactive) {
              setInteractive(true);
              onReveal();
              onHandoff();
            }
            return null;
          })()}
        </group>
      )}

      {/* SC05 — interactive presence with damped inertia (no cheap turntable) */}
      {!inspect && interactive && (
        <OrbitControls
          makeDefault
          enablePan={false}
          enableDamping
          dampingFactor={0.06}
          rotateSpeed={0.55}
          zoomSpeed={0.6}
          minDistance={2.6}
          maxDistance={7}
          minPolarAngle={Math.PI / 6}
          maxPolarAngle={Math.PI / 1.9}
          target={[0, 0.18, 0]}
        />
      )}

      {/* ---- Film-look post pipeline (DOF goes shallow for f/1.4 inspection) ---- */}
      <EffectComposer multisampling={4}>
        <Bloom
          ref={bloomRef}
          intensity={inspect ? 0.5 : TL.bloomTrack[0].v}
          luminanceThreshold={0.85}
          luminanceSmoothing={0.85}
          mipmapBlur
        />
        <DepthOfField
          ref={dofRef}
          target={inspect ? [0, 0.5, 0.18] : [0, 0.2, 0]}
          focalLength={inspect ? 0.08 : 0.05}
          bokehScale={inspect ? 4.5 : TL.bokehTrack[0].v}
          height={480}
        />
        <Vignette eskil={false} offset={0.3} darkness={1.0} />
        <Noise opacity={0.035} blendFunction={BlendFunction.OVERLAY} />
      </EffectComposer>
    </>
  );
};
