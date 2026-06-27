import React, { useEffect, useState, useRef } from 'react';
import { useGLTF, MeshTransmissionMaterial } from '@react-three/drei';
import * as THREE from 'three';

interface VisionAssetProps {
  asset: string;
}

export const VisionAsset: React.FC<VisionAssetProps> = ({ asset }) => {
  const [version, setVersion] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/assets/generated/${asset}/latest.json`)
      .then(res => res.json())
      .then(data => setVersion(data.version))
      .catch(err => console.error("Failed to load latest.json", err));
  }, [asset]);

  if (!version) return null;

  return <VisionAssetRenderer asset={asset} version={version} />;
};

const VisionAssetRenderer: React.FC<{ asset: string, version: string }> = ({ asset, version }) => {
  const glbUrl = `/assets/generated/${asset}/${version}/asset.glb`;
  const { scene } = useGLTF(glbUrl);
  const group = useRef<THREE.Group>(null);

  useEffect(() => {
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (mesh.name === 'Bottle_Glass') {
          // Glass Override
          mesh.material = new THREE.MeshPhysicalMaterial({
            transmission: 1.0,
            ior: 1.52,
            roughness: 0.015,
            thickness: 0.5,
            color: new THREE.Color(0.85, 0.45, 0.15)
          });
        } else if (mesh.name === 'Cap_Metal') {
          // Metal Override
          mesh.material = new THREE.MeshStandardMaterial({
            metalness: 1.0,
            roughness: 0.2,
            color: new THREE.Color(0.1, 0.1, 0.1)
          });
        } else if (mesh.name === 'Label_System') {
          // Label Override
          mesh.material = new THREE.MeshStandardMaterial({
            roughness: 0.35,
            color: new THREE.Color(0.01, 0.01, 0.01)
          });
        } else if (mesh.name === 'Label_Foil') {
          // Foil Override
          mesh.material = new THREE.MeshStandardMaterial({
            metalness: 1.0,
            roughness: 0.12,
            color: new THREE.Color(0.9, 0.7, 0.2)
          });
        } else if (mesh.name === 'IceCream_Cream') {
          mesh.material = new THREE.MeshStandardMaterial({
            roughness: 0.8,
            color: new THREE.Color('#FFB6C1')
          });
        } else if (mesh.name === 'Cone_Waffle') {
          mesh.material = new THREE.MeshStandardMaterial({
            roughness: 0.9,
            color: new THREE.Color('#F5DEB3')
          });
        }
      }
    });
  }, [scene]);

  return (
    <group ref={group}>
      <primitive object={scene} dispose={null} />
    </group>
  );
};
