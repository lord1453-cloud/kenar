import React from 'react';

export const KenarLogo = ({ size = 32, showText = true, textStyle = {} }) => {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '10px', userSelect: 'none' }}>
      <div
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: `${Math.round(size * 0.28)}px`,
          background: 'linear-gradient(135deg, #f09433 0%, #dc2743 48%, #6366f1 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 4px 14px rgba(220, 39, 67, 0.28)',
          position: 'relative',
          overflow: 'hidden',
          flexShrink: 0,
          cursor: 'pointer'
        }}
        className="kenar-brand-icon"
      >
        <svg
          width={Math.round(size * 0.62)}
          height={Math.round(size * 0.62)}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4 4.5C4 3.67 4.67 3 5.5 3H12V20H5.5C4.67 20 4 19.33 4 18.5V4.5Z"
            fill="rgba(255, 255, 255, 0.95)"
          />
          <path
            d="M12 3H15.5L20 7.5V18.5C20 19.33 19.33 20 18.5 20H12V3Z"
            fill="rgba(255, 255, 255, 0.78)"
          />
          <path d="M15.5 3V7.5H20L15.5 3Z" fill="#FFD60A" />
        </svg>
      </div>

      {showText && (
        <div className="ig-brand-text-full" style={{ display: 'flex', flexDirection: 'column', ...textStyle }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span
              style={{
                fontSize: '21px',
                fontWeight: 800,
                letterSpacing: '-0.6px',
                color: 'var(--ig-text, var(--label))',
                fontFamily: 'var(--font-serif)'
              }}
            >
              Kenar
            </span>
            <span
              style={{
                fontSize: '9px',
                fontWeight: 800,
                padding: '2px 5px',
                borderRadius: '6px',
                background: 'linear-gradient(135deg, #06b6d4, #6366f1)',
                color: '#fff',
                letterSpacing: '0.4px'
              }}
            >
              AI
            </span>
          </div>
          <span
            style={{
              fontSize: '10.5px',
              color: 'var(--ig-text-2, var(--label-2))',
              fontWeight: 500,
              marginTop: '-2px'
            }}
          >
            Edebi Sosyal Ağ
          </span>
        </div>
      )}
    </div>
  );
};
