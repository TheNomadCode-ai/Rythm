import Image from "next/image";

type CoverImageProps = {
  src?: string | null;
  alt: string;
  size?: number;
};

export function CoverImage({ src, alt, size = 96 }: CoverImageProps) {
  if (!src) {
    return (
      <div
        className="flex items-center justify-center rounded-md border border-dashed border-black/20 bg-black/5 text-xs text-black/60"
        style={{ width: size, height: size }}
      >
        No cover
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={size}
      height={size}
      className="rounded-md border border-black/10 object-cover"
      unoptimized
    />
  );
}
