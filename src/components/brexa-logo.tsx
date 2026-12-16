import Image from "next/image";

type BrexaLogoProps = {
  size?: number;
  priority?: boolean;
  className?: string;
};

export default function BrexaLogo({
  size = 32,
  priority = false,
  className = "",
}: BrexaLogoProps) {
  return (
    <Image
      src="/logo-icon/brexa-black.png"
      alt="BrekVerse AI"
      width={size}
      height={size}
      priority={priority}
      className={`object-contain dark:invert ${className}`}
    />
  );
}
