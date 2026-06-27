import React, { useState, Suspense, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import * as THREE from 'three';
import { Scene } from './scene/Scene';
import { ArtDirector } from './vision-engine/director/art_director';

const params = new URLSearchParams(window.location.search);
const INSPECT = params.get('inspect') === '1';
const OVERRIDE_DEFAULT = params.get('override') !== '0';

// Global mock prompt for this execution
const currentPrompt = "Use Vision Engine, create a colorful ice cream advertisement website with rainbow theme under white cloudy sky in a park with children";


function LoadingOverlay() {
  const { active, progress, item } = useProgress();
  if (!active) return null;
  return (
    <div className="loading">
      <div className="loading-label">PREPARING HERO ASSET</div>
      <div className="loading-bar">
        <div className="loading-fill" style={{ width: `${progress.toFixed(0)}%` }} />
      </div>
      <div className="loading-pct">{progress.toFixed(0)}%</div>
      <div className="loading-item">{item}</div>
    </div>
  );
}

export default function App() {
  const [revealed, setRevealed] = useState(false);
  const [interactive, setInteractive] = useState(false);
  const [override, setOverride] = useState(OVERRIDE_DEFAULT);

  const directorConfig = useMemo(() => ArtDirector.direct(currentPrompt), []);
  const typography = directorConfig.intent.typography;

  return (
    <div className="stage" style={{ backgroundColor: directorConfig.environment.backgroundColor }}>
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{
          antialias: true,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
        camera={{ position: [0, 0.5, 9.5], fov: directorConfig.camera.fov, near: 0.1, far: 100 }}
      >
        <color attach="background" args={[directorConfig.environment.backgroundColor]} />
        <Suspense fallback={null}>
          <Scene
            inspect={INSPECT}
            override={override}
            onReveal={() => setRevealed(true)}
            onHandoff={() => setInteractive(true)}
            directorConfig={directorConfig}
          />
        </Suspense>
      </Canvas>

      <div className="bar top" />
      <div className="bar bottom" />

      {!INSPECT && (
        <div className={`overlay${revealed ? ' revealed' : ''}`}>
          <div className="wordmark" style={{ color: directorConfig.intent.asset.type === 'ice_cream' ? '#fff' : undefined }}>{typography.headline}</div>
          <div className="caption" style={{ color: directorConfig.intent.asset.type === 'ice_cream' ? '#fff' : undefined }}>{typography.subtitle}</div>
        </div>
      )}

      {!INSPECT && <div className={`hint${interactive ? ' show' : ''}`}>DRAG TO EXPLORE</div>}

      {INSPECT && <div className="inspect-tag">ASSET INSPECTION · 100mm · f/1.4 · RIM</div>}

      <LoadingOverlay />

      <div className="grain" />
    </div>
  );
}
