import { useEffect, useState } from 'react';
import { fontBody } from './theme';

const displayFace = 'OptimusPrincepsSemiBold';
const displayFont = `700 30px ${displayFace}`;

/** Show feedback for slower loads without holding back a ready tree. */
export default function LoadingScreen({ version }: Readonly<{ version: string | null }>) {
  const [titleFont, setTitleFont] = useState<string | null>(null);

  useEffect(() => {
    // Start the font while the loader is hidden. Pick one face at reveal time
    // and keep it for this load; a slow/failed download must never swap it.
    void document.fonts.load(displayFont).catch(() => { /* use the system face */ });
    const timer = globalThis.setTimeout(() => {
      setTitleFont(document.fonts.check(displayFont) ? displayFace : fontBody);
    }, 300);
    return () => globalThis.clearTimeout(timer);
  }, []);

  return (
    <div className="loading-screen">
      {titleFont && (
        <div role="status">
          <img src={import.meta.env.BASE_URL + 'favicon.svg'} width="44" height="44" alt="" />
          <h1 style={{ fontFamily: titleFont }}>PoE 2 Skill Tree</h1>
          <p className="loading-subtitle">
            {version ? `Loading skill tree ${version}…` : 'Initialising…'}
          </p>
        </div>
      )}
    </div>
  );
}
