/** @jsxImportSource preact */
/**
 * ModuleComplete.tsx — isla Preact que registra el avance por módulo.
 *
 * Comportamiento (automático): al ABRIR un módulo, si aún no estaba completado,
 * lo marca como COMPLETADO y persiste el progreso en localStorage (vía
 * `writeProgress` de `lib/storage.ts`), emitiendo `kll:progress-changed` para
 * que la barra de progreso del proyecto suba al instante. Así la barra avanza a
 * medida que el usuario recorre los módulos, sin pulsar nada.
 *
 * El botón pasa a ser un control de estado: muestra que el módulo está
 * completado y permite DESMARCARLO (toggle) si el usuario quiere revertirlo.
 *
 * Nunca lanza: si localStorage no está disponible, el cambio solo vive en
 * memoria y se avisa (Requisito 23.6).
 */
import { useEffect, useState } from 'preact/hooks';
import {
  readProgress,
  writeProgress,
  type ProgressState,
  type ModuleProgress,
} from '../lib/storage';
import { syncProgress } from '../lib/progress-sync';

export interface ModuleCompleteProps {
  /** Slug del proyecto (clave de localStorage). */
  projectSlug: string;
  /** Slug del módulo cuyo avance se registra. */
  moduleSlug: string;
  /** Textos localizados (los pasa el .astro con t(locale, ...)). */
  labelComplete: string;
  labelReopen: string;
  noticeNoPersist: string;
}

/** Estado COMPLETADO canónico de un módulo (lecciones + challenge completos). */
function completedModule(): ModuleProgress {
  return {
    lessonsCompleted: [],
    lessonsTotal: 0,
    challengeCompleted: true,
    status: 'COMPLETADO',
  };
}

/** Estado NO_INICIADO (al desmarcar). */
function resetModule(): ModuleProgress {
  return {
    lessonsCompleted: [],
    lessonsTotal: 0,
    challengeCompleted: false,
    status: 'NO_INICIADO',
  };
}

/** Persiste el estado del módulo y notifica a la barra de progreso. */
function persist(
  projectSlug: string,
  moduleSlug: string,
  mod: ModuleProgress,
): { noPersist: boolean } {
  const { state } = readProgress(projectSlug);
  const base: ProgressState =
    state ?? { projectSlug, modules: {}, updatedAt: new Date().toISOString() };
  const nextState: ProgressState = {
    ...base,
    projectSlug,
    modules: { ...base.modules, [moduleSlug]: mod },
    updatedAt: new Date().toISOString(),
  };
  const { noPersist } = writeProgress(nextState);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('kll:progress-changed'));
  }
  return { noPersist };
}

export default function ModuleComplete({
  projectSlug,
  moduleSlug,
  labelComplete,
  labelReopen,
  noticeNoPersist,
}: ModuleCompleteProps) {
  const [completed, setCompleted] = useState(false);
  const [noPersist, setNoPersist] = useState(false);

  // Al abrir el módulo: si no estaba completado, se marca automáticamente y se
  // persiste (la barra sube sola). Si ya lo estaba, se respeta su estado.
  useEffect(() => {
    const { state } = readProgress(projectSlug);
    const already = state?.modules?.[moduleSlug]?.status === 'COMPLETADO';
    if (already) {
      setCompleted(true);
      return;
    }
    const { noPersist: np } = persist(projectSlug, moduleSlug, completedModule());
    setCompleted(true);
    setNoPersist(np);
    // Empuja/fusiona con la cuenta en servidor (no-op para invitados).
    void syncProgress(projectSlug);
  }, [projectSlug, moduleSlug]);

  // Permite revertir manualmente (desmarcar) el módulo.
  function toggle() {
    const next = !completed;
    const { noPersist: np } = persist(
      projectSlug,
      moduleSlug,
      next ? completedModule() : resetModule(),
    );
    setCompleted(next);
    setNoPersist(np);
    void syncProgress(projectSlug);
  }

  return (
    <div class="module-complete">
      <button
        type="button"
        class={`module-complete__btn${completed ? ' module-complete__btn--done' : ''}`}
        aria-pressed={completed}
        onClick={toggle}
      >
        <span class="module-complete__check" aria-hidden="true">
          {completed ? '✓' : ''}
        </span>
        {completed ? labelComplete : labelReopen}
      </button>
      {noPersist && (
        <p class="module-complete__notice" role="note">
          {noticeNoPersist}
        </p>
      )}

      <style>{`
        .module-complete {
          margin-top: var(--kll-space-4);
          padding-top: var(--kll-space-4);
          border-top: 1px solid var(--kll-border);
          display: flex;
          flex-direction: column;
          gap: var(--kll-space-2);
          align-items: flex-start;
        }
        .module-complete__btn {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.6rem 1.2rem;
          border: 1px solid var(--kll-accent);
          border-radius: var(--kll-radius);
          background: transparent;
          color: var(--kll-accent);
          font: inherit;
          font-weight: 600;
          cursor: pointer;
          transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
        }
        .module-complete__btn:hover,
        .module-complete__btn:focus-visible {
          background: var(--kll-accent-strong);
          border-color: var(--kll-accent-strong);
          color: var(--kll-on-accent);
        }
        .module-complete__btn--done {
          background: var(--kll-success-bg);
          border-color: var(--kll-success-border);
          color: var(--kll-success);
        }
        .module-complete__btn--done:hover,
        .module-complete__btn--done:focus-visible {
          background: var(--kll-success-bg);
          border-color: var(--kll-success);
          color: var(--kll-success);
        }
        .module-complete__check {
          font-weight: 700;
        }
        .module-complete__notice {
          margin: 0;
          font-size: 0.8125rem;
          color: var(--kll-text-muted);
        }
      `}</style>
    </div>
  );
}
