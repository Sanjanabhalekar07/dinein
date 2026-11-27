"use client";

import Image from "next/image";
import { useState } from "react";

const placeholder = "/menu-item-placeholder.svg";

export default function MenuItemImage({ src, alt, sizes }: { src?: string; alt: string; sizes: string }) {
  const [failed, setFailed] = useState(false);
  const showUploadedImage = Boolean(src) && !failed;
  return (
    <Image
      src={showUploadedImage ? src! : placeholder}
      alt={alt}
      fill
      sizes={sizes}
      className="menu-item-image"
      onError={() => { if (showUploadedImage) setFailed(true); }}
    />
  );
}
