type VideoBackgroundProps = {
  videoSrc?: string;
  posterSrc?: string;
};

export function VideoBackground({
  videoSrc = '/media/waitlist-background.mp4',
  posterSrc,
}: VideoBackgroundProps): JSX.Element {
  return (
    <div aria-hidden="true" className="absolute inset-0 -z-10 overflow-hidden">
      {/* Final design from Figma will be applied here */}
      <video
        className="h-full w-full object-cover"
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        poster={posterSrc}
      >
        <source src={videoSrc} type="video/mp4" />
      </video>

      {/* Final design from Figma will be applied here */}
      <div className="sr-only">Background video placeholder</div>
    </div>
  );
}
