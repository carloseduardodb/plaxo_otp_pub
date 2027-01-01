import { PERIOD } from '../hooks/useCountdown';

const LENGTH = 2 * Math.PI * 15;

/** Um relógio só: todos os códigos vencem juntos. */
export default function Ring({ secondsLeft }: { secondsLeft: number }) {
  return (
    <span className="ring" data-ending={secondsLeft <= 5}
      role="timer" aria-label={`Novos códigos em ${secondsLeft} segundos`}>
      <svg viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="15" />
        <circle
          // Na virada o anel reaparece cheio, sem animar para trás.
          key={secondsLeft === PERIOD ? 'full' : 'run'}
          className="ring-value" cx="18" cy="18" r="15"
          strokeDasharray={LENGTH}
          strokeDashoffset={LENGTH * (1 - secondsLeft / PERIOD)}
        />
      </svg>
      <span aria-hidden="true">{secondsLeft}</span>
    </span>
  );
}
