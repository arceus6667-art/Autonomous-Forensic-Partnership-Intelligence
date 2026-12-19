import { ImageResponse } from 'next/og';
import { researcher, site } from '@/lib/publication-profile';

export const alt = 'AFPI — Autonomous Forensic Partnership Intelligence';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', padding: '70px 76px', color: '#e8effd', background: 'linear-gradient(125deg, #080f1d 20%, #142c49 100%)' }}>
      <div style={{ display: 'flex', color: '#96c7f7', fontSize: 31, letterSpacing: 7, paddingBottom: 26, borderBottom: '1px solid #527596' }}>{site.brand} RESEARCH</div>
      <div style={{ display: 'flex', fontSize: 68, lineHeight: 1.05, letterSpacing: -2, marginTop: 46, maxWidth: 1000 }}>{site.name}</div>
      <div style={{ fontSize: 27, color: '#a8c9eb', marginTop: 29 }}>{site.tagline}</div>
      <div style={{ display: 'flex', fontSize: 25, marginTop: 'auto', color: '#c6d7eb' }}>Proposed by {researcher.name}</div>
    </div>, size,
  );
}

