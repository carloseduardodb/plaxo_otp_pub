import { useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import Sheet from './Sheet';
import { errorText } from '../types';

interface Props {
  onImported: () => Promise<void>;
  onClose: () => void;
}

export default function ImportSheet({ onImported, onClose }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [count, setCount] = useState<number | null>(null);
  const [over, setOver] = useState(false);

  const importFile = async (file?: File) => {
    if (!file || busy) return;
    if (!file.name.endsWith('.2fas')) {
      setError('Escolha um arquivo .2fas');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const imported = await invoke<number>('import_2fas_file', { fileContent: await file.text() });
      await onImported();
      setCount(imported);
    } catch (err) {
      setError(errorText(err, 'Não foi possível importar o arquivo'));
    } finally {
      setBusy(false);
    }
  };

  if (count !== null) {
    return (
      <Sheet title="Importar do 2FAS" onClose={onClose}>
        <p>{count === 1 ? '1 conta importada.' : `${count} contas importadas.`}</p>
        <div className="sheet-actions">
          <button className="button" onClick={onClose}>Ver códigos</button>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet title="Importar do 2FAS" onClose={onClose}>
      <label
        className="drop"
        data-over={over}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void importFile(e.dataTransfer.files[0]);
        }}
      >
        <strong>{busy ? 'Importando…' : 'Escolher arquivo .2fas'}</strong>
        <span>ou arraste até aqui</span>
        <input type="file" accept=".2fas" className="visually-hidden" disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            void importFile(file);
          }} />
      </label>
      <p className="hint">No celular, abra o 2FAS, vá em Configurações, Backup, e toque em Exportar.</p>
      {error && <p className="error" role="alert">{error}</p>}
    </Sheet>
  );
}
