import { useEffect, useState } from 'react';

// Al mòbil les pantalles són unes altres (components/mobil/). Un mòbil girat continua sent mòbil:
// si canviés de versió en girar-lo, es tallaria el vídeo a pantalla completa.
const mq = window.matchMedia('(max-width: 767px), (pointer: coarse) and (max-height: 500px)');
export let MOBIL = mq.matches;

export function useMobil() {
  const [m, setM] = useState(MOBIL);
  useEffect(() => {
    const f = () => { MOBIL = mq.matches; setM(MOBIL); };
    f();
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);
  return m;
}
