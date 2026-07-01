import Image from "next/image";

const RATIO = 493 / 1000;

export function Logo({
  width = 160,
  className,
  priority = false,
}: {
  width?: number;
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/logo.png"
      alt="Digital Resource"
      width={width}
      height={Math.round(width * RATIO)}
      className={className}
      priority={priority}
    />
  );
}
