import { useEffect, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { Cloud, CloudOff } from 'lucide-react';
import { errorText } from '../types';

interface Props {
  /** A conferência inicial pode trazer contas novas da nuvem. */
  onSynced: () => Promise<void>;
  onError: (message: string) => void;
}

export default function DriveButton({ onSynced, onError }: Props) {
  const [state, setState] = useState<'hidden' | 'off' | 'connecting' | 'on'>('hidden');

  useEffect(() => {
    const init = async () => {
      // Builds sem credenciais do Google não têm o que oferecer aqui.
      if (!(await invoke<boolean>('google_drive_is_configured'))) return;
      const connected = await invoke<boolean>('check_google_auth').catch(() => false);
      setState(connected ? 'on' : 'off');
      if (connected) await onSynced();
    };
    void init().catch(() => setState('hidden'));
  }, [onSynced]);

  const connect = async () => {
    setState('connecting');
    try {
      await invoke('google_drive_auth_flow');
      setState('on');
    } catch (err) {
      setState('off');
      onError(errorText(err, 'Não foi possível conectar ao Google Drive'));
    }
  };

  if (state === 'hidden') return null;

  const label = {
    off: 'Conectar ao Google Drive',
    connecting: 'Aguardando autorização no navegador',
    on: 'Google Drive conectado',
  }[state];

  return (
    <button onClick={connect} disabled={state !== 'off'}
      title={label} aria-label={label}>
      {state === 'on' ? <Cloud size={15} /> : <CloudOff size={15} />}Drive
    </button>
  );
}
