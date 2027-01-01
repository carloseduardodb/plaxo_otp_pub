import { useState } from 'react';
import Sheet from './Sheet';
import { errorText } from '../types';

interface Props {
  title: string;
  message: string;
  confirmText: string;
  /** Quando presente, é preciso digitar esta palavra para liberar o botão. */
  typeToConfirm?: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}

export default function ConfirmSheet({
  title, message, confirmText, typeToConfirm, onConfirm, onClose,
}: Props) {
  const [typed, setTyped] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const blocked = typeToConfirm !== undefined && typed.trim().toLowerCase() !== typeToConfirm;

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(errorText(err, 'Não foi possível concluir'));
      setBusy(false);
    }
  };

  return (
    <Sheet title={title} onClose={onClose}>
      <form onSubmit={confirm}>
        <p>{message}</p>
        {typeToConfirm && (
          <label className="label">
            Digite “{typeToConfirm}” para confirmar
            <input className="field" value={typed} onChange={(e) => setTyped(e.target.value)} />
          </label>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="sheet-actions">
          <button type="button" className="button quiet" onClick={onClose}>Cancelar</button>
          <button type="submit" className="button danger" disabled={blocked || busy}>
            {confirmText}
          </button>
        </div>
      </form>
    </Sheet>
  );
}
