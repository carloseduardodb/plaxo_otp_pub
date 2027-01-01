import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import Sheet from './Sheet';
import { errorText } from '../types';

interface Props {
  onAdded: () => Promise<void>;
  onClose: () => void;
}

interface QrData {
  name: string;
  secret: string;
}

export default function AddSheet({ onAdded, onClose }: Props) {
  const [name, setName] = useState('');
  const [secret, setSecret] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const readQr = async (read: () => Promise<QrData>) => {
    setBusy(true);
    setError('');
    try {
      const qr = await read();
      setSecret(qr.secret.trim());
      if (qr.name && qr.name !== 'Unknown') setName(qr.name);
    } catch (err) {
      setError(errorText(err, 'Não foi possível ler o QR code'));
    } finally {
      setBusy(false);
    }
  };

  const readQrFile = (file: File) =>
    readQr(async () => {
      const bytes = new Uint8Array(await file.arrayBuffer());
      return invoke<QrData>('decode_qr_from_image', { imageData: Array.from(bytes) });
    });

  // Texto cola normalmente; sem texto, o que foi colado é uma imagem.
  const handlePaste = (e: React.ClipboardEvent) => {
    if (e.clipboardData.getData('text/plain')) return;
    e.preventDefault();
    const image = Array.from(e.clipboardData.files).find((f) => f.type.startsWith('image/'));
    void (image ? readQrFile(image) : readQr(() => invoke<QrData>('decode_qr_from_clipboard')));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await invoke('add_app', { name: name.trim(), secret: secret.trim() });
      await onAdded();
      onClose();
    } catch (err) {
      setError(errorText(err, 'Não foi possível adicionar'));
      setBusy(false);
    }
  };

  return (
    <Sheet title="Adicionar conta" onClose={onClose}>
      <form onSubmit={submit} onPaste={handlePaste}>
        <label className="label">
          Nome
          <input className="field" value={name} onChange={(e) => setName(e.target.value)}
            placeholder="GitHub, Google, banco…" autoFocus />
        </label>
        <label className="label">
          Chave secreta
          <input className="field mono" value={secret} onChange={(e) => setSecret(e.target.value)}
            spellCheck={false} autoComplete="off" />
        </label>
        <p className="hint">
          Tem um QR code? Cole a imagem com Ctrl+V ou{' '}
          <label className="link">
            escolha um arquivo
            <input type="file" accept="image/*" className="visually-hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (file) void readQrFile(file);
              }} />
          </label>.
        </p>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="sheet-actions">
          <button type="button" className="button quiet" onClick={onClose}>Cancelar</button>
          <button type="submit" className="button" disabled={busy || !name.trim() || !secret.trim()}>
            Adicionar
          </button>
        </div>
      </form>
    </Sheet>
  );
}
