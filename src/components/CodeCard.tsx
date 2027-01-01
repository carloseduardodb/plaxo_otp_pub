import { useState, type CSSProperties } from 'react';
import { Check, Pencil, Trash2 } from 'lucide-react';
import { identify } from '../identity';
import type { AppCodes, OtpApp } from '../types';

interface Props {
  app: OtpApp;
  codes?: AppCodes;
  secondsLeft: number;
  selected: boolean;
  copied: boolean;
  onCopy: () => void;
  onSelect: () => void;
  onRename: (name: string) => Promise<void>;
  onDelete: () => void;
}

const split = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;

export default function CodeCard({
  app, codes, secondsLeft, selected, copied, onCopy, onSelect, onRename, onDelete,
}: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  const { color, ink, dark, path, initial } = identify(app.name);

  const code = codes?.current;
  const next = codes?.next;
  const invalid = codes !== undefined && !code;

  const save = async () => {
    const name = draft?.trim();
    setDraft(null);
    if (name && name !== app.name) await onRename(name);
  };

  const logo = (
    <span className="logo" aria-hidden="true">
      {path ? <svg viewBox="0 0 24 24"><path d={path} /></svg> : initial}
    </span>
  );
  const style = { '--card': color, '--ink': ink } as CSSProperties;

  if (draft !== null) {
    return (
      <li className="card" data-dark={dark} style={style}>
        <form
          className="card-main"
          onSubmit={(e) => { e.preventDefault(); void save(); }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') { e.stopPropagation(); setDraft(null); }
          }}
        >
          {logo}
          <input
            className="rename"
            aria-label="Novo nome"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={(e) => e.target.select()}
            onBlur={() => void save()}
            autoFocus
          />
        </form>
      </li>
    );
  }

  return (
    <li className="card" style={style}
      data-dark={dark} data-selected={selected} data-app={app.id}>
      <button
        className="card-main"
        onClick={onCopy}
        onFocus={onSelect}
        disabled={!code}
        aria-label={`Copiar código de ${app.name}`}
      >
        {logo}
        <span className="card-text">
          <span className="card-name">{app.name}</span>
          {copied ? (
            <span className="card-code copied"><Check size={24} strokeWidth={2.75} />Copiado</span>
          ) : invalid ? (
            <span className="card-invalid">Chave secreta inválida</span>
          ) : (
            <span className="card-code" key={code}>{code ? split(code) : '––– –––'}</span>
          )}
        </span>
        {next && !copied && secondsLeft <= 8 && (
          <span className="card-next">
            <span>Próximo</span>
            {split(next)}
          </span>
        )}
      </button>
      <span className="card-actions">
        <button onClick={() => setDraft(app.name)} title="Renomear" aria-label={`Renomear ${app.name}`}>
          <Pencil size={15} />
        </button>
        <button onClick={onDelete} title="Excluir" aria-label={`Excluir ${app.name}`}>
          <Trash2 size={15} />
        </button>
      </span>
    </li>
  );
}
