import Image from "next/image";

import { cn } from "@/lib/utils";
import logo from "../../../public/images/aau-logo.png";

export function Logo({ className, size = 32 }: { className?: string; size?: number }) {
  return (
    <Image
      src={logo}
      alt="Addis Ababa University"
      width={size}
      height={size}
      className={cn("shrink-0 object-contain", className)}
      priority
    />
  );
}
