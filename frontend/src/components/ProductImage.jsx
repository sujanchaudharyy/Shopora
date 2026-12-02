import { useState } from "react";

export default function ProductImage({
  src,
  alt = "Product image",
  className = "",
}) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={`${alt} unavailable`}
        className={`flex items-center justify-center bg-gray-100 text-sm text-gray-500 ${className}`}
      >
        Image unavailable
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
