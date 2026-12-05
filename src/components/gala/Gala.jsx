import React from 'react';
import GalaHome from './GalaHome.jsx';
import GalaVota from './GalaVota.jsx';
import GalaEscenari from './GalaEscenari.jsx';
import GalaSobre from './GalaSobre.jsx';

const PAGES = { home: GalaHome, vota: GalaVota, escenari: GalaEscenari, sobre: GalaSobre };

export default function Gala({ page }) {
  const Page = PAGES[page] || GalaHome;
  return (
    <div className="min-h-screen bg-[#121212] text-[#E2E8F0] font-sans antialiased">
      <Page />
    </div>
  );
}
