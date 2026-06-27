import React from 'react';
import { HeroReport } from '../scene/HeroAsset';

const Row: React.FC<{ k: string; v: React.ReactNode; warn?: boolean }> = ({ k, v, warn }) => (
  <div className={`hud-row${warn ? ' warn' : ''}`}>
    <span className="hud-k">{k}</span>
    <span className="hud-v">{v}</span>
  </div>
);

export const AssetReportHUD: React.FC<{
  report: HeroReport | null;
  override: boolean;
  onToggleOverride: () => void;
}> = ({ report, override, onToggleOverride }) => {
  return (
    <div className="hud">
      <div className="hud-title">
        ASSET VALIDATION
        <button className="hud-toggle" onClick={onToggleOverride}>
          MATERIAL OVERRIDE: <b>{override ? 'ON' : 'OFF'}</b>
        </button>
      </div>

      {!report ? (
        <div className="hud-row"><span className="hud-v">loading asset…</span></div>
      ) : (
        <>
          <Row k="source" v={report.source === 'glb' ? 'GLB hero' : 'procedural fallback'} warn={report.source !== 'glb'} />
          <Row k="polygons" v={`${report.triangles.toLocaleString()} tris`} />
          <Row k="vertices" v={report.vertices.toLocaleString()} />
          <Row k="meshes" v={report.meshes} />
          <Row
            k="material slots"
            v={report.materialSlots.length === 0 ? '—' : report.materialSlots.map((m) => m.name).join(', ')}
          />
          <Row
            k="textures"
            v={
              report.textures.length === 0
                ? 'none'
                : report.textures.map((t) => `${t.material}:${t.slot} ${t.width}×${t.height}`).join(' · ')
            }
          />
          <Row k="max tex res" v={report.maxTextureRes ? `${report.maxTextureRes}px` : '—'} />
          <Row k="source size" v={`${report.size.x} × ${report.size.y} × ${report.size.z}  (${report.unitGuess})`} />
          <Row k="pivot" v={`${report.pivot.x}, ${report.pivot.y}, ${report.pivot.z} — ${report.pivotNote}`} />
          <Row k="auto-fit scale" v={`× ${report.fit.scale}`} />
          {Object.keys(report.override).length > 0 && (
            <Row
              k="override map"
              v={Object.entries(report.override).map(([m, c]) => `${m}→${c}`).join('  ·  ')}
            />
          )}
          {report.warnings.map((w, i) => (
            <Row key={i} k={i === 0 ? 'warnings' : ''} v={w} warn />
          ))}
        </>
      )}
    </div>
  );
};
