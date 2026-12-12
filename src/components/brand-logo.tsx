import Image from 'next/image';

export default function BrandLogo({
  size = 64,
  preload = false,
}: {
  size?: number;
  preload?: boolean;
}) {
  return (
    <Image
      src="/assets/sparta-trunks-logo-hd.png"
      alt="Sparta Nenem Team — Felipe Trunks"
      width={size}
      height={size}
      sizes={`${size}px`}
      quality={90}
      preload={preload}
    />
  );
}
