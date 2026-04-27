import React, { useState } from 'react';

/**
 * Shared app logo.
 * Expects logo image at /hospital-logo.png (frontend/public/hospital-logo.png).
 */
const AppLogo = ({
  size = 'md',
  showText = true,
  textClassName = '',
  className = '',
}) => {
  const [imageFailed, setImageFailed] = useState(false);

  const sizeMap = {
    sm: 'h-9 w-9',
    md: 'h-12 w-12',
    lg: 'h-20 w-20',
  };

  const imageSizeClass = sizeMap[size] || sizeMap.md;

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      {!imageFailed ? (
        <img
          src="/hospital-logo.png"
          alt="Hospital Management Logo"
          className={`${imageSizeClass} rounded-lg object-contain bg-white`}
          onError={() => setImageFailed(true)}
        />
      ) : (
        <div
          className={`${imageSizeClass} rounded-lg bg-blue-700 text-white flex items-center justify-center font-bold`}
        >
          HM
        </div>
      )}

      {showText ? (
        <div className={textClassName}>
          <p className="font-bold leading-tight">Hospital Management</p>
          <p className="text-xs opacity-80">Care. Efficiency. Excellence.</p>
        </div>
      ) : null}
    </div>
  );
};

export default AppLogo;
