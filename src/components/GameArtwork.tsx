import { useState } from 'react';
import { Gamepad2 } from 'lucide-react';

interface GameArtworkProps {
  src?: string;
  alt: string;
  className?: string;
  iconClassName?: string;
}

export function GameArtwork({ src, alt, className = 'w-full h-full object-cover', iconClassName = 'w-8 h-8' }: GameArtworkProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div className="w-full h-full bg-gradient-to-br from-[#063256] via-[#0d4d7c] to-[#2c194a] flex flex-col items-center justify-center gap-1.5 p-2 text-center">
        <Gamepad2 className={`${iconClassName} text-[#50D0E8]/80`} />
        <span className="text-[11px] font-semibold text-sky-100/80 line-clamp-1">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
      loading="lazy"
    />
  );
}
