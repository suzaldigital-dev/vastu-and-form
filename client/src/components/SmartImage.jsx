import { useEffect, useState } from 'react';

const FALLBACK = '/fallback-architecture.svg';

/**
 * Every photograph in the portal passes through SmartImage. If an Unsplash URL
 * fails (network, removed asset, bad URL), the local architectural placeholder
 * is displayed instead, so the interface never shows a broken image icon.
 */
export default function SmartImage({
  src,
  alt,
  className = '',
  eager = false,
  width,
  height,
  onClick,
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  return (
    <img
      src={failed || !src ? FALLBACK : src}
      alt={alt}
      className={className}
      width={width}
      height={height}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      fetchpriority={eager ? 'high' : 'auto'}
      draggable={false}
      onClick={onClick}
      onError={() => setFailed(true)}
    />
  );
}
