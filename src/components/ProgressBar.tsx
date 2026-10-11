/** @jsxImportSource preact */
/**
 * ProgressBar.tsx — isla Preact de la barra de progreso del proyecto.
 *
 * Muestra el porcentaje entero 0–100 de módulos completados de un proyecto
 * (Requisito 23.3). Es una isla hidratada en cliente (la directiva
 * `client:load` / `client:visible` la fija el layout que la consume); el resto
 * del sitio permanece HTML estático (Requisito 26.2).
 *
 * El estado del Progress_Tracker se lee de `localStorage` a través de
 * `lib/storage.ts` (`readProgress`), y el porcentaje se calcula con la lógica
 * pura de `lib/progress.ts` (`projectProgressPercentage`). Esta isla NO duplica
 * ninguna de esas dos responsabilidades: solo orquesta lectura + cálculo +
 * render reactivo.
 *
 * Fallback sin `localStorage` (Requisito 23.6): si `readProgress` indica
 * `noPersist`, la barra se renderiza igualmente a partir del estado en memoria
 * (0 % si no hay nada) y se muestra un aviso de que el progreso no se guardará.
 *
 * Requisitos: 23.3, 23.6, 26.2.
 */
import { useEffect, useState } from 'preact/hooks';
import { projectProgressPercentage, type ModuleProgress } from '../lib/progress';
import { readProgress, storageKey, type ProgressState } from '../lib/storage';

export interface ProgressBarProps {
  /** Slug del proyecto cuyo progreso se muestra (clave de `localStorage`). */
  projectSlug: string;
  /**
   * Número total de módulos del proyecto. Es el denominador del porcentaje
   * (`floor(100 * completados / total)`, Requisito 23.3). Para el
   * Tetragon_Project son 15.
   */
  totalModules: number;
  /**
   * Lista opcional de slugs de los módulos del proyecto. Si se proporciona, se
   * usa como fuente del total (`moduleSlugs.length`) cuando `totalModules` no
   * es un entero positivo, de modo que la isla pueda alimentarse directamente
   * desde la colección de módulos del proyecto.
   */
  moduleSlugs?: readonly string[];
}

/**
 * Resultado de resolver el estado de progreso de `localStorage`: el porcentaje
 * entero a mostrar y si la persistencia está disponible.
 */
interface ProgressView {
  percentage: number;
  noPersist: boolean;
}

/** Total efectivo: `totalModules` si es un entero positivo; si no, el nº de slugs. */
function resolveTotal(totalModules: number, moduleSlugs?: readonly string[]): number {
  if (Number.isInteger(totalModules) && totalModules > 0) {
    return totalModules;
  }
  return moduleSlugs?.length ?? 0;
}

/**
 * Deriva el porcentaje a mostrar a partir de un `ProgressState` (o `null`) y el
 * total de módulos. Delega el cálculo en `projectProgressPercentage` (lógica
 * pura) sin duplicarlo. Un estado nulo (sin nada guardado) equivale a 0 %.
 */
function computePercentage(state: ProgressState | null, total: number): number {
  if (!state) {
    return projectProgressPercentage({}, total);
  }
  // `ProgressState.modules` es estructuralmente compatible con el
  // `Record<string, ModuleProgress>` que espera la lógica pura (el campo extra
  // `status` del modelo persistido se ignora en el cálculo).
  const modules: Record<string, ModuleProgress> = state.modules;
  return projectProgressPercentage(modules, total);
}

/**
 * Lee `localStorage` y resuelve la vista de progreso. Nunca lanza: `storage.ts`
 * encapsula la indisponibilidad y devuelve `noPersist` (Requisito 23.6).
 */
function readView(projectSlug: string, total: number): ProgressView {
  const { state, noPersist } = readProgress(projectSlug);
  return { percentage: computePercentage(state, total), noPersist };
}

export default function ProgressBar({
  projectSlug,
  totalModules,
  moduleSlugs,
}: ProgressBarProps) {
  const total = resolveTotal(totalModules, moduleSlugs);

  // Estado inicial determinista para la hidratación (0 %, persistencia asumida).
  // La lectura real de `localStorage` ocurre en el efecto, ya en el cliente,
  // para no divergir del HTML renderizado en build.
  const [view, setView] = useState<ProgressView>({ percentage: 0, noPersist: false });

  useEffect(() => {
    // Lectura inicial del estado persistido tras hidratar.
    setView(readView(projectSlug, total));

    // Re-render ante cambios: otra pestaña escribe (`storage`) o esta misma isla
    // actualiza el progreso y emite un evento interno. Ambas rutas revalidan.
    const refresh = () => setView(readView(projectSlug, total));

    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === storageKey(projectSlug)) {
        refresh();
      }
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('storage', onStorage);
      window.addEventListener('kll:progress-changed', refresh as EventListener);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('storage', onStorage);
        window.removeEventListener('kll:progress-changed', refresh as EventListener);
      }
    };
  }, [projectSlug, total]);

  const { percentage, noPersist } = view;

  return (
    <div class="progress-bar">
      <div
        class="progress-bar__track"
        role="progressbar"
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`Progreso del proyecto: ${percentage}%`}
      >
        <div class="progress-bar__fill" style={{ width: `${percentage}%` }} />
      </div>
      <span class="progress-bar__label">{percentage}%</span>
      {noPersist && (
        <p class="progress-bar__notice" role="note">
          El progreso no se guardará en este navegador.
        </p>
      )}

      <style>{`
        .progress-bar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 0.5rem 0.75rem;
        }
        .progress-bar__track {
          flex: 1 1 10rem;
          min-width: 8rem;
          height: 0.6rem;
          border-radius: 999px;
          background: var(--progress-track-bg, #e4e4e7);
          overflow: hidden;
        }
        .progress-bar__fill {
          height: 100%;
          border-radius: inherit;
          background: var(--progress-fill-bg, #326ce5);
          transition: width 180ms ease-out;
        }
        .progress-bar__label {
          font-size: 0.875rem;
          font-weight: 600;
          font-variant-numeric: tabular-nums;
          color: var(--progress-label-fg, #1a1a1a);
        }
        .progress-bar__notice {
          flex-basis: 100%;
          margin: 0;
          font-size: 0.8125rem;
          color: var(--progress-notice-fg, #8a4b00);
        }
      `}</style>
    </div>
  );
}
