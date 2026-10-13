/** @jsxImportSource preact */
/**
 * ModuleComplete.tsx — isla Preact para marcar un módulo como completado.
 *
 * Al pulsar el botón, persiste el progreso del módulo en localStorage (vía
 * `writeProgress` de `lib/storage.ts`) marcándolo como COMPLETADO (todas sus
 * lecciones + su challenge), y emite el evento `kll:progress-changed` para que
 * la barra de progreso del proyecto se actualice al instante. Permite también
 * desmarcarlo (toggle). Nunca lanza: si localStorage no está disponible, el
 * cambio solo vive en memoria y se avisa (Requisito 23.6).
 *
 * Es la pieza que faltaba para que la barra de progreso avance: toda la lógica
 * de lectura/cálculo ya existía, pero no había UI que ESCRIBIERA el progreso.
 */
import { useEffect, useState } from 'preact/hooks';
import {
  readProgress,
  writeProgress,
  type ProgressState,
  type ModuleProgress,
} from '../lib/storage';

export interface ModuleCompleteProps {
  /** Slug del proyecto (clave de localStorage). */
  projectSlug: string;
  /** Slug del módulo que este control marca como completado. */
  moduleSlug: string;
  /** Textos localizados (los pasa el .astro con t(locale, ...)). */
  labelIncomplete: string;
  labelComplete: string;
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

export default function ModuleComplete({
  projectSlug,
  moduleSlug,
  labelIncomplete,
  labelComplete,
  noticeNoPersist,
}: ModuleCompleteProps) {
  const [completed, setCompleted] = useState(false);
  const [noPersist, setNoPersist] = useState(false);

  // Lee el estado persistido tras hidratar (no en SSR, para no divergir del HTML).
  useEffect(() => {
    const { state } = readProgress(projectSlug);
    const mod = state?.modules?.[moduleSlug];
    setCompleted(mod?.status === 'COMPLETADO');
  }, [projectSlug, moduleSlug]);

  function toggle() {
    const { state } = readProgress(projectSlug);
    const base: ProgressState =
      state ?? { projectSlug, modules: {}, updatedAt: new Date().toISOString() };

    const next = !completed;
    const nextState: ProgressState = {
      ...base,
      projectSlug,
      modules: {
        ...base.modules,
        [moduleSlug]: next ? completedModule() : resetModule(),
      },
      updatedAt: new Date().toISOString(),
    };

    const { noPersist: np } = writeProgress(nextState);
    setNoPersist(np);
    setCompleted(next);

    // Notifica a la barra de progreso (misma página) que revalide.
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('kll:progress-changed'));
    }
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
        {completed ? labelComplete : labelIncomplete}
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
          background: var(--kll-accent);
          color: #fff;
        }
        .module-complete__btn--done {
          background: #238636;
          border-color: #238636;
          color: #fff;
        }
        .module-complete__btn--done:hover,
        .module-complete__btn--done:focus-visible {
          background: #2ea043;
          border-color: #2ea043;
          color: #fff;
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
