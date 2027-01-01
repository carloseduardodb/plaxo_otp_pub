import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface Props {
  isFirstTime: boolean;
  onSubmit: (password: string) => Promise<boolean>;
  onReset: () => void;
}

export default function Unlock({ isFirstTime, onSubmit, onReset }: Props) {
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFailed(false);
    const ok = await onSubmit(password);
    if (!ok) {
      setFailed(true);
      setBusy(false);
    }
  };

  return (
    <main className="unlock">
      <form onSubmit={submit}>
        <h1>{isFirstTime ? 'Crie sua senha mestre' : 'Plaxo OTP'}</h1>
        <p>
          {isFirstTime
            ? 'Ela protege todos os códigos e não pode ser recuperada.'
            : 'Digite a senha mestre para abrir.'}
        </p>
        <div className="password">
          <input
            className="field"
            type={show ? 'text' : 'password'}
            aria-label="Senha mestre"
            placeholder="Senha mestre"
            aria-invalid={failed}
            value={password}
            onChange={(e) => { setPassword(e.target.value); setFailed(false); }}
            autoComplete="off"
            autoFocus
          />
          <button type="button" className="icon-button" onClick={() => setShow(!show)}
            aria-label={show ? 'Esconder senha' : 'Mostrar senha'}>
            {show ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        </div>
        {failed && <p className="error" role="alert">Senha incorreta. Tente de novo.</p>}
        <button type="submit" className="button" disabled={busy || !password.trim()}>
          {busy ? 'Abrindo…' : isFirstTime ? 'Criar cofre' : 'Abrir cofre'}
        </button>
      </form>
      {!isFirstTime && (
        <button className="link forgot" onClick={onReset}>Esqueci a senha</button>
      )}
    </main>
  );
}
