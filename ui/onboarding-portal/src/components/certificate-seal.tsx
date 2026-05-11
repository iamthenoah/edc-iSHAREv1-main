"use client";

import clsx from "clsx";

interface CertificateSealProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function CertificateSeal({ size = "md", className }: CertificateSealProps) {
  const sizeClasses = {
    sm: "w-16 h-16",
    md: "w-24 h-24",
    lg: "w-32 h-32",
  };

  return (
    <div 
      className={clsx(
        "relative flex items-center justify-center",
        sizeClasses[size],
        className
      )}
    >
      {/* Outer ring */}
      <div className="absolute inset-0 rounded-full border-4 border-gold-400 seal-glow" />
      
      {/* Inner decorative ring */}
      <div className="absolute inset-2 rounded-full border-2 border-gold-300" />
      
      {/* Star pattern */}
      <svg 
        viewBox="0 0 100 100" 
        className="w-full h-full text-gold-500"
        fill="currentColor"
      >
        <path 
          d="M50 5 L59 35 L91 35 L65 55 L74 85 L50 68 L26 85 L35 55 L9 35 L41 35 Z"
          opacity="0.2"
        />
        <circle cx="50" cy="50" r="20" className="fill-navy-800" />
        <text 
          x="50" 
          y="55" 
          textAnchor="middle" 
          className="fill-gold-400 text-[12px] font-bold"
          fontFamily="serif"
        >
          iS
        </text>
      </svg>
    </div>
  );
}

