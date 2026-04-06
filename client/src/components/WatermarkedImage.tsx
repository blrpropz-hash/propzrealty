import { cn } from "@/lib/utils";

type WatermarkedImageProps = {
  src: string;
  alt: string;
  showWatermark?: boolean;
  wrapperClassName?: string;
  className?: string;
};

export default function WatermarkedImage({
  src,
  alt,
  showWatermark = true,
  wrapperClassName,
  className,
}: WatermarkedImageProps) {
  return (
    <div className={cn("relative overflow-hidden", wrapperClassName)}>
      <img src={src} alt={alt} className={className} loading="lazy" />
      {showWatermark ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background/25 via-transparent to-transparent"
        />
      ) : null}
    </div>
  );
}
