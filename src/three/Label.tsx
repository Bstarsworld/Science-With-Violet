// Text in 3D without downloading a font: drawn once onto a small canvas with the page's own fonts.
// (drei's <Text> fetches font files from a CDN at runtime and holds the scene until they arrive.)
import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

type Props = {
  children: string; fontSize?: number; color?: string; outlineWidth?: number; outlineColor?: string;
  position?: [number, number, number]; anchorX?: string; anchorY?: string;
};

export const Label: React.FC<Props> = ({ children, fontSize = 0.3, color = '#ffffff', outlineWidth = 0, outlineColor = '#000000', position }) => {
  const { tex, w } = useMemo(() => {
    const px = 96, pad = 12;
    const font = `${px}px "Titan One", "Fredoka", system-ui, sans-serif`;
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d')!;
    ctx.font = font;
    const tw = Math.ceil(ctx.measureText(children).width);
    c.width = tw + pad * 2; c.height = Math.ceil(px * 1.3) + pad * 2;
    ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const ow = (outlineWidth / fontSize) * px;
    if (ow > 0) { ctx.lineWidth = ow * 2; ctx.strokeStyle = outlineColor; ctx.lineJoin = 'round'; ctx.strokeText(children, c.width / 2, c.height / 2); }
    ctx.fillStyle = color; ctx.fillText(children, c.width / 2, c.height / 2);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    return { tex, w: c.width / c.height };
  }, [children, fontSize, color, outlineWidth, outlineColor]);
  useEffect(() => () => tex.dispose(), [tex]);
  const h = fontSize * 1.3 * (1 + 24 / (96 * 1.3));
  return (
    <mesh position={position}>
      <planeGeometry args={[h * w, h]} />
      <meshBasicMaterial map={tex} transparent toneMapped={false} depthWrite={false} />
    </mesh>
  );
};
