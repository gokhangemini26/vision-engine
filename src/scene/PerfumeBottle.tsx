import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox, MeshTransmissionMaterial, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { makeMicroNormal, makeRoughnessVariation, makeEtchedLabel } from './textures';

// ---- GLB drop-in hook --------------------------------------------------
// Set GLB_URL to a path under /public (e.g. '/bottle.glb') to render a real
// luxury asset instead of the procedural flacon. The same idle motion and
// lighting rig apply unchanged. Leave null to use the procedural bottle.
const GLB_URL: string | null = null;

const GLBBottle: React.FC<{ url: string }> = ({ url }) => {
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
};

const Flacon: React.FC = () => {
  // Procedural micro-detail — what separates "physical object" from "primitive".
  const glassNormal = useMemo(() => {
    const t = makeMicroNormal(256, 1.1);
    t.repeat.set(2, 3);
    return t;
  }, []);
  const glassRough = useMemo(() => {
    const t = makeRoughnessVariation(256, 0.6, 0.28);
    t.repeat.set(2, 3);
    return t;
  }, []);
  const brushed = useMemo(() => {
    // stretched noise → vertical machining streaks around the cap
    const t = makeMicroNormal(256, 2.2, 0.15, 6);
    t.repeat.set(10, 1);
    return t;
  }, []);
  const label = useMemo(() => makeEtchedLabel('SÉDUIRE'), []);

  return (
    <group>
      {/* ---- Glass body ---- */}
      <RoundedBox
        args={[1.15, 1.55, 0.5]}
        radius={0.14}
        smoothness={12}
        position={[0, 0.05, 0]}
        castShadow
      >
        <MeshTransmissionMaterial
          transmission={1}
          thickness={1.1}
          roughness={0.12}
          roughnessMap={glassRough}
          normalMap={glassNormal}
          normalScale={new THREE.Vector2(0.04, 0.04)}
          ior={1.52}
          chromaticAberration={0.04}
          anisotropy={0.2}
          distortion={0.04}
          distortionScale={0.18}
          temporalDistortion={0.015}
          attenuationColor={'#dccba2'}
          attenuationDistance={2.2}
          clearcoat={1}
          clearcoatRoughness={0.03}
          backside
          backsideThickness={0.5}
          samples={10}
          resolution={1024}
        />
      </RoundedBox>

      {/* etched wordmark on the front face — tactile label depth */}
      <mesh position={[0, -0.06, 0.252]}>
        <planeGeometry args={[0.74, 0.2]} />
        <meshStandardMaterial
          color={'#caa544'}
          metalness={0.9}
          roughness={0.42}
          transparent
          alphaMap={label}
          bumpMap={label}
          bumpScale={0.006}
          alphaTest={0.04}
          depthWrite={false}
          emissive={'#3a2a08'}
          emissiveIntensity={0.15}
        />
      </mesh>

      {/* ---- Liquid (perfume) — deep cognac with body ---- */}
      <RoundedBox
        args={[0.95, 0.9, 0.35]}
        radius={0.09}
        smoothness={8}
        position={[0, -0.24, 0]}
      >
        <meshPhysicalMaterial
          color={'#6e3a0d'}
          transmission={0.6}
          thickness={1.5}
          roughness={0.16}
          ior={1.4}
          attenuationColor={'#241102'}
          attenuationDistance={0.5}
          emissive={'#7a3508'}
          emissiveIntensity={0.5}
          clearcoat={0.5}
          clearcoatRoughness={0.25}
        />
      </RoundedBox>

      {/* meniscus — the bright line where liquid meets glass */}
      <mesh position={[0, 0.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.92, 0.32]} />
        <meshBasicMaterial color={'#caa05a'} transparent opacity={0.22} toneMapped={false} />
      </mesh>

      {/* ---- Glass shoulder / neck ---- */}
      <mesh position={[0, 0.92, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.34, 0.22, 64]} />
        <meshPhysicalMaterial
          transmission={1}
          thickness={0.5}
          roughness={0.08}
          ior={1.5}
          clearcoat={1}
          color={'#ffffff'}
        />
      </mesh>

      {/* ---- Gold collar ---- */}
      <mesh position={[0, 1.04, 0]} castShadow>
        <cylinderGeometry args={[0.225, 0.225, 0.07, 64]} />
        <meshPhysicalMaterial color={'#c9a13a'} metalness={1} roughness={0.32} anisotropy={0.6} />
      </mesh>

      {/* ---- Machined gold cap ---- */}
      <mesh position={[0, 1.22, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.25, 0.3, 96]} />
        <meshPhysicalMaterial
          color={'#c9a13a'}
          metalness={1}
          roughness={0.34}
          normalMap={brushed}
          normalScale={new THREE.Vector2(0.12, 0.02)}
          anisotropy={0.9}
          anisotropyRotation={Math.PI / 2}
          clearcoat={0.4}
          clearcoatRoughness={0.3}
        />
      </mesh>
      {/* recessed machining grooves */}
      {[1.12, 1.22, 1.32].map((y, i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.251, 0.006, 8, 96]} />
          <meshStandardMaterial color={'#7a5e1c'} metalness={1} roughness={0.5} />
        </mesh>
      ))}
      {/* top bevel */}
      <mesh position={[0, 1.385, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.25, 0.06, 96]} />
        <meshPhysicalMaterial color={'#e0c45f'} metalness={1} roughness={0.22} anisotropy={0.7} />
      </mesh>
    </group>
  );
};

/**
 * Hero bottle. Procedural by default; swaps to a GLB if GLB_URL is set.
 * Carries an almost-imperceptible idle so stillness never freezes.
 */
export const PerfumeBottle: React.FC = () => {
  const group = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    group.current.rotation.y = -0.35 + Math.sin(t * 0.16) * 0.05;
    group.current.position.y = Math.sin(t * 0.5) * 0.01;
  });

  return (
    <group ref={group} rotation={[0, -0.35, 0]}>
      {GLB_URL ? <GLBBottle url={GLB_URL} /> : <Flacon />}
    </group>
  );
};

if (GLB_URL) useGLTF.preload(GLB_URL);
