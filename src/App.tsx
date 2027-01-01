import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { CornerDownLeft, FileInput, Lock, Plus, Search } from 'lucide-react';
import AddSheet from './components/AddSheet';
import CodeCard from './components/CodeCard';
import ConfirmSheet from './components/ConfirmSheet';
import DriveButton from './components/DriveButton';
import ImportSheet from './components/ImportSheet';
import Ring from './components/Ring';
import Sunset from './components/Sunset';
import Unlock from './components/Unlock';
import { useCountdown } from './hooks/useCountdown';
import { normalize } from './identity';
import { errorText, type AppCodes, type OtpApp } from './types';

type OpenSheet = null | 'add' | 'import' | 'reset' | { remove: OtpApp };

export default function App() {
  const countdown = useCountdown();
  const [unlocked, setUnlocked] = useState(false);
  const [hasVault, setHasVault] = useState<boolean | null>(null);
  const [apps, setApps] = useState<OtpApp[]>([]);
  const [codes, setCodes] = useState<Record<string, AppCodes>>({});
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(0);
  const [copied, setCopied] = useState<string | null>(null);
  const [sheet, setSheet] = useState<OpenSheet>(null);
  const [notice, setNotice] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const copiedTimer = useRef<number>();

  useEffect(() => {
    invoke<boolean>('has_master_password').then(setHasVault, () => setHasVault(true));
  }, []);

  // Tira da memória da interface tudo o que veio do cofre.
  const forget = useCallback(() => {
    setUnlocked(false);
    setApps([]);
    setCodes({});
    setSearch('');
    setSheet(null);
    setCopied(null);
    setNotice('');
  }, []);

  // O backend tranca o cofre depois de um tempo sem uso.
  useEffect(() => {
    const unlisten = listen('vault-locked', forget);
    return () => { void unlisten.then((off) => off()); };
  }, [forget]);

  // Só interação de verdade adia o bloqueio automático.
  useEffect(() => {
    if (!unlocked) return;
    let lastSent = 0;
    const report = () => {
      if (Date.now() - lastSent < 20_000) return;
      lastSent = Date.now();
      invoke('touch_activity').catch(() => {});
    };
    report();
    const events = ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart'];
    events.forEach((name) => document.addEventListener(name, report, { passive: true }));
    return () => events.forEach((name) => document.removeEventListener(name, report));
  }, [unlocked]);

  const loadApps = useCallback(async () => {
    const loaded = await invoke<OtpApp[]>('get_apps');
    // A chave secreta também vem na resposta; a interface não precisa dela.
    setApps(loaded.map(({ id, name }) => ({ id, name })));
  }, []);

  useEffect(() => {
    if (!unlocked || !countdown.visible) return;
    let stale = false;
    invoke<AppCodes[]>('get_codes').then(
      (list) => {
        if (!stale) setCodes(Object.fromEntries(list.map((c) => [c.id, c])));
      },
      (err) => setNotice(errorText(err, 'Não foi possível gerar os códigos')),
    );
    return () => { stale = true; };
  }, [unlocked, apps, countdown.window, countdown.visible]);

  useEffect(() => {
    if (!countdown.visible) setSearch('');
  }, [countdown.visible]);

  const shown = useMemo(() => {
    const term = normalize(search.trim());
    return term ? apps.filter((app) => normalize(app.name).includes(term)) : apps;
  }, [apps, search]);

  const current = Math.min(selected, Math.max(shown.length - 1, 0));

  const copy = useCallback(async (app: OtpApp | undefined) => {
    const code = app && codes[app.id]?.current;
    if (!app || !code) return;
    try {
      await invoke('copy_to_clipboard', { text: code });
      setNotice('');
      setCopied(app.id);
      window.clearTimeout(copiedTimer.current);
      copiedTimer.current = window.setTimeout(() => setCopied(null), 1800);
    } catch (err) {
      setNotice(errorText(err, 'Não foi possível copiar'));
    }
  }, [codes]);

  const lock = useCallback(async () => {
    await invoke('lock_vault');
    forget();
  }, [forget]);

  useEffect(() => {
    if (!unlocked || sheet) return;
    const onKey = (e: KeyboardEvent) => {
      const command = e.ctrlKey || e.metaKey;
      if (command && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setSheet('add');
      } else if (command && e.key.toLowerCase() === 'l') {
        e.preventDefault();
        void lock();
      } else if (!command && !e.altKey && e.key.length === 1 && e.key !== ' '
        && !(e.target instanceof HTMLInputElement)) {
        // Começar a digitar em qualquer lugar já busca.
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [unlocked, sheet, lock]);

  const move = (step: number) => {
    const next = Math.max(0, Math.min(shown.length - 1, current + step));
    setSelected(next);
    document.querySelector(`[data-app="${shown[next]?.id}"]`)?.scrollIntoView({ block: 'nearest' });
  };

  const onSearchKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      move(e.key === 'ArrowDown' ? 1 : -1);
    } else if (e.key === 'Enter') {
      void copy(shown[current]);
    } else if (e.key === 'Escape') {
      setSearch('');
    }
  };

  const unlock = async (password: string) => {
    try {
      if (!(await invoke<boolean>('verify_master_password', { password }))) return false;
      await loadApps();
      setHasVault(true);
      setSelected(0);
      setUnlocked(true);
      return true;
    } catch {
      return false;
    }
  };

  if (!unlocked) {
    return (
      <>
        <Sunset />
        {hasVault !== null && (
          <Unlock key={String(hasVault)} isFirstTime={!hasVault} onSubmit={unlock}
            onReset={() => setSheet('reset')} />
        )}
        {sheet === 'reset' && (
          <ConfirmSheet
            title="Apagar tudo e recomeçar"
            message="A senha mestre não pode ser recuperada. Para criar outra, é preciso apagar todas as contas guardadas neste computador. Isso não pode ser desfeito."
            confirmText="Apagar tudo"
            typeToConfirm="apagar"
            onConfirm={async () => {
              await invoke('reset_master_password');
              setHasVault(false);
            }}
            onClose={() => setSheet(null)}
          />
        )}
      </>
    );
  }

  return (
    <>
      <div className="shell">
        <header className="bar">
          <label className="search">
            <Search size={17} aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              aria-label="Buscar conta"
              placeholder="Buscar conta"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setSelected(0); }}
              onKeyDown={onSearchKey}
              autoFocus
            />
          </label>
          <Ring secondsLeft={countdown.secondsLeft} />
          <button className="add" onClick={() => setSheet('add')}
            title="Adicionar conta (Ctrl+N)" aria-label="Adicionar conta">
            <Plus size={20} strokeWidth={2.25} />
          </button>
        </header>

        {notice && <p className="notice" role="alert">{notice}</p>}

        {shown.length > 0 ? (
          <ul className="cards">
            {shown.map((app, index) => (
              <CodeCard
                key={app.id}
                app={app}
                codes={codes[app.id]}
                secondsLeft={countdown.secondsLeft}
                selected={index === current}
                copied={copied === app.id}
                onCopy={() => { setSelected(index); void copy(app); }}
                onSelect={() => setSelected(index)}
                onRename={async (name) => {
                  try {
                    await invoke('edit_app_name', { id: app.id, newName: name });
                    await loadApps();
                  } catch (err) {
                    setNotice(errorText(err, 'Não foi possível renomear'));
                  }
                }}
                onDelete={() => setSheet({ remove: app })}
              />
            ))}
          </ul>
        ) : apps.length > 0 ? (
          <div className="empty">
            <p>Nenhuma conta com “{search.trim()}”.</p>
            <button className="button quiet" onClick={() => setSearch('')}>Limpar busca</button>
          </div>
        ) : (
          <div className="empty">
            <h2>Seu cofre está vazio</h2>
            <p>Adicione uma conta pela chave ou pelo QR code, ou traga todas de uma vez do 2FAS.</p>
            <button className="button" onClick={() => setSheet('add')}>Adicionar conta</button>
            <button className="button quiet" onClick={() => setSheet('import')}>Importar do 2FAS</button>
          </div>
        )}
        <footer className="foot">
          <button onClick={() => void lock()} title="Trancar (Ctrl+L)">
            <Lock size={15} />Trancar
          </button>
          <button onClick={() => setSheet('import')}>
            <FileInput size={15} />Importar
          </button>
          <DriveButton onSynced={loadApps} onError={setNotice} />
          {shown.length > 0 && (
            <span className="foot-hint"><kbd><CornerDownLeft size={12} /></kbd>copia</span>
          )}
        </footer>
        <span className="visually-hidden" role="status">{copied ? 'Código copiado' : ''}</span>
      </div>

      {sheet === 'add' && <AddSheet onAdded={loadApps} onClose={() => setSheet(null)} />}
      {sheet === 'import' && <ImportSheet onImported={loadApps} onClose={() => setSheet(null)} />}
      {sheet !== null && typeof sheet === 'object' && (
        <ConfirmSheet
          title={`Excluir ${sheet.remove.name}?`}
          message="A chave será apagada deste computador. Antes, confira se você ainda consegue entrar nessa conta de outra forma."
          confirmText="Excluir"
          onConfirm={async () => {
            await invoke('delete_app', { appId: sheet.remove.id });
            await loadApps();
          }}
          onClose={() => setSheet(null)}
        />
      )}
    </>
  );
}
