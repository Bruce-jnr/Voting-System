import { useRef, useState } from 'react';
import { CircleAlert, Info, X } from 'lucide-react';

type State =
  | { kind: 'confirm'; title: string; message: string; label: string }
  | {
      kind: 'prompt';
      title: string;
      message: string;
      value: string;
      label: string;
    }
  | { kind: 'notice'; title: string; message: string; label: string };

export function useAdminModal() {
  const [state, setState] = useState<State | null>(null);
  const resolver = useRef<(value: boolean | string | null) => void>(() => {});
  const confirm = (title: string, message: string, label = 'Confirm') =>
    new Promise<boolean>((resolve) => {
      resolver.current = resolve as typeof resolver.current;
      setState({ kind: 'confirm', title, message, label });
    });
  const prompt = (title: string, message: string, value = '', label = 'Save') =>
    new Promise<string | null>((resolve) => {
      resolver.current = resolve as typeof resolver.current;
      setState({ kind: 'prompt', title, message, value, label });
    });
  const notice = (title: string, message: string) =>
    setState({ kind: 'notice', title, message, label: 'OK' });
  const close = (value: boolean | string | null) => {
    resolver.current(value);
    setState(null);
  };
  const element = state ? (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && state.kind !== 'notice')
          close(state.kind === 'prompt' ? null : false);
      }}
    >
      <section className="admin-modal" role="dialog" aria-modal="true">
        <header>
          <span>{state.kind === 'notice' ? <Info /> : <CircleAlert />}</span>
          <div>
            <h2>{state.title}</h2>
            <p>{state.message}</p>
          </div>
          <button onClick={() => close(state.kind === 'prompt' ? null : false)}>
            <X />
          </button>
        </header>
        {state.kind === 'prompt' && (
          <input
            autoFocus
            value={state.value}
            onChange={(e) => setState({ ...state, value: e.target.value })}
          />
        )}
        <footer>
          {state.kind !== 'notice' && (
            <button
              className="secondary-button"
              onClick={() => close(state.kind === 'prompt' ? null : false)}
            >
              Cancel
            </button>
          )}
          <button
            className="primary-button"
            disabled={state.kind === 'prompt' && !state.value.trim()}
            onClick={() =>
              close(state.kind === 'prompt' ? state.value.trim() : true)
            }
          >
            {state.label}
          </button>
        </footer>
      </section>
    </div>
  ) : null;
  return { confirm, prompt, notice, element };
}
