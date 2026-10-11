/** @jsxImportSource preact */
/**
 * LearningPathList.tsx — isla Preact del Learning_Path.
 *
 * Renderiza los módulos declarados de un proyecto en orden ascendente por
 * `order`, cada uno con su `Difficulty_Level` y su estado de progreso derivado
 * `NO_INICIADO | EN_PROGRESO | COMPLETADO` leído del Progress_Tracker
 * (Requisitos 5.1–5.4). Los módulos sin posición se excluyen de la ruta y se
 * listan en un aviso aparte (Requisito 5.5). Opcionalmente destaca el siguiente
 * módulo sugerido (Requisito 23.5) y marca el challenge completado por módulo
 * (Requisito 23.4).
 *
 * Toda la lógica es reutilizada, no duplicada:
 * - `lib/learning-path.ts` → `buildLearningPath` (ordenación + exclusión +
 *   derivación de estado).
 * - `lib/progress.ts` → `suggestNextModule` (sugerencia del siguiente módulo).
 * - `lib/storage.ts` → `readProgress` (acceso a `localStorage` con fallback).
 *
 * Se hidrata en cliente (`client:load` / `client:visible`), lee el estado al
 * montar, y se re-renderiza cuando el progreso cambia (eventos `storage` de
 * otras pestañas y un evento `kll:progress-changed` propio del documento, que la
 * isla de progreso puede emitir tras escribir). Si `localStorage` no está
 * disponible muestra el contenido igualmente y avisa de que el progreso no se
 * guardará (Requisito 23.6).
 *
 * Requisitos: 5.1, 5.2, 5.3, 5.4, 5.5, 23.4, 23.5, 23.6.
 */
import { useCallback, useEffect, useState } from 'preact/hooks';
import {
  buildLearningPath,
  type LearningPathInput,
  type ProgressBySlug,
} from '../lib/learning-path';
import { suggestNextModule, type ModuleStatus } from '../lib/progress';
import { readProgress, storageKey } from '../lib/storage';

/**
 * Un módulo declarado tal como lo pasa la página de proyecto a la isla. Coincide
 * con `LearningPathInput` de `lib/learning-path.ts` (slug, order, title,
 * difficulty), que es la forma que consume `buildLearningPath`.
 */
export type DeclaredModule = LearningPathInput;

export interface LearningPathListProps {
  /** Slug del proyecto cuyo progreso se lee (clave `kll:progress:<slug>`). */
  projectSlug: string;
  /** Módulos declarados del proyecto. No necesita venir ordenada. */
  modules: readonly DeclaredModule[];
}

/** Etiqueta legible y clase CSS por estado de progreso. */
const STATUS_META: Record<ModuleStatus, { label: string; slug: string }> = {
  NO_INICIADO: { label: 'No iniciado', slug: 'no-iniciado' },
  EN_PROGRESO: { label: 'En progreso', slug: 'en-progreso' },
  COMPLETADO: { label: 'Completado', slug: 'completado' },
};

/** Etiqueta legible por nivel de dificultad. */
const DIFFICULTY_LABEL: Record<string, string> = {
  BEGINNER: 'Principiante',
  INTERMEDIATE: 'Intermedio',
  ADVANCED: 'Avanzado',
};

/**
 * Estado interno de la isla tras leer el Progress_Tracker: el progreso crudo por
 * módulo y si la persistencia no está disponible (Requisito 23.6).
 */
interface ProgressSnapshot {
  progress: ProgressBySlug;
  noPersist: boolean;
}

/** Lee el progreso del proyecto y lo normaliza al mapa que consume la ruta. */
function loadSnapshot(projectSlug: string): ProgressSnapshot {
  const { state, noPersist } = readProgress(projectSlug);
  return {
    progress: state?.modules ?? {},
    noPersist,
  };
}

export default function LearningPathList({
  projectSlug,
  modules,
}: LearningPathListProps) {
  // En SSR/hidratación inicial no hay `localStorage`: se parte de "sin progreso"
  // para que el HTML renderizado en servidor coincida con el primer render del
  // cliente y evitar un desajuste de hidratación. El estado real se lee en el
  // efecto, tras montar.
  const [snapshot, setSnapshot] = useState<ProgressSnapshot>({
    progress: {},
    noPersist: false,
  });

  const refresh = useCallback(() => {
    setSnapshot(loadSnapshot(projectSlug));
  }, [projectSlug]);

  useEffect(() => {
    // Lectura inicial tras montar en cliente.
    refresh();

    // Re-render cuando el progreso cambia: escritura desde otra pestaña
    // (`storage`) o desde la isla de progreso en esta misma página
    // (evento `kll:progress-changed`, mismo documento).
    const key = storageKey(projectSlug);
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === key) {
        refresh();
      }
    };
    const onProgressChange = () => refresh();

    window.addEventListener('storage', onStorage);
    window.addEventListener('kll:progress-changed', onProgressChange);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('kll:progress-changed', onProgressChange);
    };
  }, [projectSlug, refresh]);

  // Construcción de la ruta (lógica pura reutilizada): ordena, excluye sin
  // posición y deriva el estado de cada módulo (Requisitos 5.1–5.5).
  const { entries, excluded } = buildLearningPath(modules, snapshot.progress);

  // Siguiente módulo sugerido: el no completado elegible de menor orden
  // (Requisito 23.5). Se calcula sobre las entradas con posición.
  const completedSlugs = entries
    .filter((entry) => entry.status === 'COMPLETADO')
    .map((entry) => entry.slug);
  const suggestedSlug = suggestNextModule(
    entries.map((entry) => ({ slug: entry.slug, order: entry.order })),
    completedSlugs,
  );

  return (
    <section class="learning-path" aria-label="Ruta de aprendizaje">
      {snapshot.noPersist && (
        <p class="learning-path__notice" role="status">
          El progreso no se guardará en este navegador.
        </p>
      )}

      {entries.length === 0 ? (
        <p class="learning-path__empty">
          No hay módulos con posición definida en esta ruta.
        </p>
      ) : (
        <ol class="learning-path__list">
          {entries.map((entry) => {
            const status = STATUS_META[entry.status];
            const isSuggested = entry.slug === suggestedSlug;
            const isCompleted = entry.status === 'COMPLETADO';
            return (
              <li
                key={entry.slug}
                class={`learning-path__item${
                  isSuggested ? ' learning-path__item--suggested' : ''
                }`}
                data-status={entry.status}
                aria-current={isSuggested ? 'step' : undefined}
              >
                <a
                  class="learning-path__link"
                  href={`/projects/${projectSlug}/${entry.slug}`}
                >
                  <span class="learning-path__order" aria-hidden="true">
                    {entry.order}
                  </span>

                  <span class="learning-path__title">{entry.title}</span>

                  <span
                    class={`difficulty-badge difficulty-badge--${entry.difficulty.toLowerCase()}`}
                  >
                    {DIFFICULTY_LABEL[entry.difficulty] ?? entry.difficulty}
                  </span>

                  <span
                    class={`status-badge status-badge--${status.slug}`}
                    data-status={entry.status}
                  >
                    <span class="status-badge__dot" aria-hidden="true"></span>
                    <span class="status-badge__label">{status.label}</span>
                  </span>

                  {isCompleted && (
                    <span class="learning-path__challenge" title="Challenge completado">
                      <span aria-hidden="true">✓</span>
                      <span class="sr-only">Challenge completado</span>
                    </span>
                  )}

                  {isSuggested && (
                    <span class="learning-path__suggested-tag">Siguiente</span>
                  )}
                </a>
              </li>
            );
          })}
        </ol>
      )}

      {excluded.length > 0 && (
        <div class="learning-path__excluded" role="note">
          <p class="learning-path__excluded-title">
            Módulos sin posición en la ruta (no se muestran en la secuencia):
          </p>
          <ul class="learning-path__excluded-list">
            {excluded.map((module) => (
              <li key={module.slug}>{module.title}</li>
            ))}
          </ul>
        </div>
      )}

      <style>{`
        .learning-path {
          display: flex;
          flex-direction: column;
          gap: 1rem;
        }

        .learning-path__notice {
          margin: 0;
          padding: 0.5rem 0.75rem;
          border: 1px solid #f3cf9e;
          border-radius: 0.5rem;
          background: #fff4e5;
          color: #8a4b00;
          font-size: 0.875rem;
        }

        .learning-path__empty {
          margin: 0;
          color: #555;
          font-size: 0.9375rem;
        }

        .learning-path__list {
          list-style: none;
          margin: 0;
          padding: 0;
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }

        .learning-path__item {
          display: flex;
        }

        .learning-path__link {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          width: 100%;
          padding: 0.6rem 0.75rem;
          border: 1px solid #e0e0e0;
          border-radius: 0.5rem;
          background: #fff;
          color: inherit;
          text-decoration: none;
          transition: border-color 0.15s ease, box-shadow 0.15s ease;
        }

        .learning-path__link:hover,
        .learning-path__link:focus-visible {
          border-color: #326ce5;
          text-decoration: none;
        }

        .learning-path__item--suggested .learning-path__link {
          border-color: #326ce5;
          box-shadow: 0 0 0 1px #326ce5 inset;
        }

        .learning-path__order {
          flex: none;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 1.75rem;
          height: 1.75rem;
          border-radius: 50%;
          background: #f0f0f0;
          color: #1a1a1a;
          font-size: 0.8125rem;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
        }

        .learning-path__title {
          flex: 1 1 auto;
          font-weight: 600;
          color: #1a1a1a;
        }

        .difficulty-badge {
          flex: none;
          padding: 0.15em 0.6em;
          border: 1px solid currentColor;
          border-radius: 999px;
          font-size: 0.75rem;
          font-weight: 600;
          white-space: nowrap;
        }

        .difficulty-badge--beginner {
          color: #146c43;
          background: #eafaf0;
          border-color: #a8e0bf;
        }

        .difficulty-badge--intermediate {
          color: #8a4b00;
          background: #fff4e5;
          border-color: #f3cf9e;
        }

        .difficulty-badge--advanced {
          color: #a11650;
          background: #fdeef4;
          border-color: #f3b9d2;
        }

        /* Insignias de estado de progreso. Son estados (no categorías de
           tecnología), pero reutilizan las convenciones visuales de
           TechnologyBadge: cápsula con punto + etiqueta y contraste suficiente. */
        .status-badge {
          flex: none;
          display: inline-flex;
          align-items: center;
          gap: 0.4em;
          padding: 0.15em 0.6em;
          border: 1px solid var(--status-border, currentColor);
          border-radius: 999px;
          font-size: 0.8125rem;
          font-weight: 600;
          line-height: 1.4;
          white-space: nowrap;
          color: var(--status-fg, #1a1a1a);
          background: var(--status-bg, #f0f0f0);
        }

        .status-badge__dot {
          width: 0.5em;
          height: 0.5em;
          border-radius: 50%;
          background: var(--status-accent, currentColor);
          flex: none;
        }

        .status-badge--no-iniciado {
          --status-bg: #f0f0f0;
          --status-fg: #555;
          --status-border: #cfcfcf;
          --status-accent: #9e9e9e;
        }

        .status-badge--en-progreso {
          --status-bg: #e8f0fe;
          --status-fg: #1a4fbf;
          --status-border: #a8c3f5;
          --status-accent: #326ce5;
        }

        .status-badge--completado {
          --status-bg: #eafaf0;
          --status-fg: #146c43;
          --status-border: #a8e0bf;
          --status-accent: #1f9d57;
        }

        .learning-path__challenge {
          flex: none;
          color: #146c43;
          font-weight: 700;
        }

        .learning-path__suggested-tag {
          flex: none;
          padding: 0.1em 0.5em;
          border-radius: 999px;
          background: #326ce5;
          color: #fff;
          font-size: 0.6875rem;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.03em;
        }

        .learning-path__excluded {
          padding: 0.6rem 0.75rem;
          border: 1px dashed #cfcfcf;
          border-radius: 0.5rem;
          background: #fafafa;
          font-size: 0.875rem;
          color: #555;
        }

        .learning-path__excluded-title {
          margin: 0 0 0.25rem;
          font-weight: 600;
        }

        .learning-path__excluded-list {
          margin: 0;
          padding-left: 1.25rem;
        }

        .sr-only {
          position: absolute;
          width: 1px;
          height: 1px;
          padding: 0;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
          border: 0;
        }
      `}</style>
    </section>
  );
}
