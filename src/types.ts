export interface OtpApp {
  id: string;
  name: string;
}

export interface AppCodes {
  id: string;
  current: string | null;
  next: string | null;
}

export function errorText(error: unknown, fallback: string): string {
  if (typeof error === 'string') return error;
  if (error instanceof Error) return error.message;
  // Os erros do backend chegam como { Variante: "mensagem" }.
  if (error && typeof error === 'object') {
    const [message] = Object.values(error);
    if (typeof message === 'string') return message;
  }
  return fallback;
}
