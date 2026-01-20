
import '@google/model-viewer';

declare global {
  namespace JSX {
    interface IntrinsicElements {
      'model-viewer': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement> & {
        src?: string;
        poster?: string;
        alt?: string;
        'camera-controls'?: boolean;
        'auto-rotate'?: boolean;
        ar?: boolean;
        'ar-modes'?: string;
        'shadow-intensity'?: string | number;
        exposure?: string | number;
        'loading'?: 'auto' | 'lazy' | 'eager';
        reveal?: 'auto' | 'interaction' | 'manual';
      }, HTMLElement>;
    }
  }
}

interface ModelViewerProps {
  src: string;
  poster?: string;
  alt?: string;
  autoRotate?: boolean;
  cameraControls?: boolean;
  ar?: boolean;
  className?: string;
}

export function ModelViewer({
  src,
  poster,
  alt = "3D Model",
  autoRotate = true,
  cameraControls = true,
  ar = true,
  className = "w-full h-full"
}: ModelViewerProps) {
  return (
    <div className={className}>
      <model-viewer
        src={src}
        poster={poster}
        alt={alt}
        camera-controls
        auto-rotate={autoRotate}
        ar={ar}
        ar-modes="webxr scene-viewer quick-look"
        shadow-intensity="1"
        camera-orbit="0deg 75deg 105%"
        touch-action="pan-y"
        style={{ width: '100%', height: '100%', backgroundColor: '#f5f5f5' }}
      >
        <div slot="poster" className="flex items-center justify-center w-full h-full bg-muted/20">
          <div className="animate-pulse">Loading 3D Model...</div>
        </div>
      </model-viewer>
    </div>
  );
}
