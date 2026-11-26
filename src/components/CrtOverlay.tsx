interface CrtOverlayProps {
  paranoia: number;
  jumpScareActive: boolean;
}

export function CrtOverlay({ paranoia, jumpScareActive }: CrtOverlayProps) {
  const vignetteAlpha = Math.min(0.88, 0.36 + paranoia * 0.48);
  const redEdgeAlpha = paranoia > 0.4 ? (paranoia - 0.4) * 0.65 : 0;

  return (
    <div
      className="fixed inset-0 pointer-events-none z-20 overflow-hidden"
      aria-hidden="true"
    >
      {/* Subtle analog CRT scanlines */}
      <div className="absolute inset-0 crt-scanlines opacity-40" />

      {/* Optical vignette & paranoia red peripheral surge */}
      <div
        className="absolute inset-0"
        style={{
          background: `radial-gradient(circle at 50% 50%, rgba(10,12,14,0) 48%, rgba(155,34,38,${redEdgeAlpha.toFixed(3)}) 82%, rgba(10,12,14,${vignetteAlpha.toFixed(3)}) 100%)`,
        }}
      />

      {/* Jump scare analog crimson flash */}
      {jumpScareActive && (
        <div
          className="absolute inset-0 paranoia-twitch"
          style={{
            backgroundColor: 'rgba(186, 24, 27, 0.28)',
            boxShadow: 'inset 0 0 110px rgba(230, 57, 70, 0.85)',
          }}
        />
      )}
    </div>
  );
}
