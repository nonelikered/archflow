import React from 'react';

interface BrandLogoProps {
  onClick?: () => void;
  size?: 'md' | 'lg';
}

export function BrandLogo({ onClick, size = 'md' }: BrandLogoProps) {
  const sizeClass = size === 'lg' ? 'text-2xl tracking-[0.2em]' : 'text-lg tracking-[0.16em]';
  const content = (
    <span className={`font-brand font-bold uppercase whitespace-nowrap shrink-0 select-none ${sizeClass}`}>
      <span className="text-white">ARCH—</span>
      <span className="text-[#e5b53a]">FLOW</span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="inline-flex items-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#e5b53a] rounded-sm"
        aria-label="ARCH-FLOW home"
      >
        {content}
      </button>
    );
  }

  return content;
}
