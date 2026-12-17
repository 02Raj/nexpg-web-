import { ImageResponse } from 'next/og';

export const size = { width: 32, height: 32 };
export const contentType = 'image/png';

/** Inline SVG only — React fragments break Satori at build time. */
export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#16302B',
          borderRadius: 7,
        }}
      >
        <svg width="32" height="32" viewBox="0.65 0 32 32">
          <path
            fill="#F7F5F1"
            fillRule="evenodd"
            d="M9.4 6.6h7.6a5.8 5.8 0 0 1 0 11.6h-3.3v6.1a1 1 0 0 1-1 1H10.4a1 1 0 0 1-1-1V6.6Zm4.3 3.8v4h3.2a2 2 0 0 0 0-4h-3.2Z"
          />
          <path fill="#C97A2B" d="M15.2 17.6h4.6l4.1 6.6a.8.8 0 0 1-.7 1.2h-3.5a1 1 0 0 1-.85-.47L15.2 17.6Z" />
        </svg>
      </div>
    ),
    { ...size },
  );
}
