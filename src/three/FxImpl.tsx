// Bloom + vignette. Its own download (postprocessing is ~200 KB), fetched only on computers that show it.
import React from 'react';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';

export type FxProps = { bloom: React.ComponentProps<typeof Bloom>; vignette: React.ComponentProps<typeof Vignette> };
export default function FxImpl({ bloom, vignette }: FxProps) {
  return (
    <EffectComposer multisampling={0}>
      <Bloom mipmapBlur {...bloom} />
      <Vignette {...vignette} />
    </EffectComposer>
  );
}
