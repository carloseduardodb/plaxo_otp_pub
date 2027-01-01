import { useEffect, useState } from 'react';

export const PERIOD = 30;

export interface Countdown {
  /** Número da janela de 30 s atual; muda quando os códigos mudam. */
  window: number;
  secondsLeft: number;
  visible: boolean;
}

function read(): Countdown {
  const now = Math.floor(Date.now() / 1000);
  return {
    window: Math.floor(now / PERIOD),
    secondsLeft: PERIOD - (now % PERIOD),
    visible: !document.hidden,
  };
}

/** Relógio único do app: todos os códigos TOTP vencem no mesmo instante. */
export function useCountdown(): Countdown {
  const [countdown, setCountdown] = useState(read);

  useEffect(() => {
    let timer: number | undefined;

    const tick = () => {
      window.clearTimeout(timer);
      setCountdown(read());
      // Com a janela escondida não há o que atualizar.
      if (!document.hidden) {
        timer = window.setTimeout(tick, 1000 - (Date.now() % 1000) + 5);
      }
    };

    tick();
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, []);

  return countdown;
}
