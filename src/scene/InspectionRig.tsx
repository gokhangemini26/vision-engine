import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

const _look = new THREE.Vector3(0, 0.4, 0);

/**
 * Asset validation rig — stresses an imported GLB under the conditions a hero
 * frame demands:
 *   • 100mm macro equivalent  → telephoto vertical FOV (~14° on full-frame)
 *   • f/1.4 depth of field     → DOF is configured shallow in Scene (bokeh↑)
 *   • strong rim light          → bright back/rim spot here
 *   • extreme close-up          → camera seated tight on the upper third
 * The asset is turntabled (HeroAsset spin) so every facet is inspected.
 */
export const InspectionRig: React.FC<{ focusY?: number }> = ({ focusY = 0.4 }) => {
  const { camera } = useThree();
  const inited = useRef(false);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    // telephoto compression (100mm look), tight on the hero; slow drift for life
    const cam = camera as THREE.PerspectiveCamera;
    if (!inited.current) {
      cam.fov = 16; // ≈ 90–100mm full-frame vertical FOV
      cam.near = 0.05;
      cam.updateProjectionMatrix();
      inited.current = true;
    }
    cam.position.set(
      Math.sin(t * 0.12) * 0.3,
      focusY + 0.22 + Math.sin(t * 0.2) * 0.07,
      6.6,
    );
    _look.set(0, focusY, 0);
    cam.lookAt(_look);
  });

  return (
    <group>
      {/* strong rim / kicker from behind-above — transmits through glass edges */}
      <spotLight
        position={[-1.8, 3, -3.4]}
        angle={0.5}
        penumbra={1}
        intensity={9}
        color={'#ffe9c2'}
        distance={22}
      />
      {/* second rim from the other side for full edge separation */}
      <spotLight position={[2.2, 2, -3]} angle={0.6} penumbra={1} intensity={5} color={'#cfe0ff'} distance={22} />
      {/* key to read material micro-detail */}
      <directionalLight position={[3, 3.5, 2.5]} intensity={1.4} color={'#fff1d6'} castShadow />
      {/* soft frontal fill so dark glass isn't a black void under inspection */}
      <pointLight position={[0, 0.6, 3.2]} intensity={3} color={'#fff2dc'} distance={8} decay={2} />
      {/* low ambient so blacks stay deep */}
      <directionalLight position={[-3, 1, 2]} intensity={0.22} color={'#bcd2ff'} />
      <ambientLight intensity={0.05} />
    </group>
  );
};
