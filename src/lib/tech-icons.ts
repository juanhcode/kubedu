/**
 * Registro tipado de iconos oficiales por categoría tecnológica.
 *
 * Asocia cada valor de `TechnologyCategory` (fuente de verdad en `schema.ts`)
 * con el SVG local servido desde `public/icons/*.svg` y una etiqueta accesible.
 * Los iconos se sirven como assets estáticos bajo `/icons/...`, por lo que las
 * rutas aquí son absolutas respecto a la raíz del sitio.
 *
 * El registro es un `Record<TechnologyCategory, TechIcon>`: TypeScript obliga a
 * cubrir todas las categorías del enum, de modo que ampliar `TechnologyCategory`
 * sin añadir su icono aquí produce un error de compilación en lugar de un icono
 * ausente en runtime (Requisitos 27.1, 27.3).
 *
 * Requisitos: 27.1, 27.3, 27.5, 27.6.
 */
import { TechnologyCategory } from './schema';

/** Entrada del registro: ruta al SVG y etiqueta accesible. */
export interface TechIcon {
  /** Ruta absoluta al SVG bajo `/icons/...`. Vacía si no hay icono (fallback). */
  src: string;
  /** Texto accesible usado como `alt`/`aria-label` (Requisito 27.5). */
  label: string;
}

/**
 * Mapa categoría → icono. Al ser `Record<TechnologyCategory, TechIcon>`, el
 * compilador exige una entrada por cada categoría del enum (Requisito 27.1).
 */
export const TECH_ICONS: Record<TechnologyCategory, TechIcon> = {
  Kubernetes: { src: '/icons/kubernetes.svg', label: 'Kubernetes' },
  Docker: { src: '/icons/docker.svg', label: 'Docker' },
  Tetragon: { src: '/icons/tetragon.svg', label: 'Tetragon' },
  eBPF: { src: '/icons/ebpf.svg', label: 'eBPF' },
  'AWS-EKS': { src: '/icons/aws-eks.svg', label: 'AWS EKS' },
  Helm: { src: '/icons/cncf/helm.svg', label: 'Helm' },
  Prometheus: { src: '/icons/prometheus.svg', label: 'Prometheus' },
  Grafana: { src: '/icons/grafana.svg', label: 'Grafana' },
  Loki: { src: '/icons/loki.svg', label: 'Loki' },
};

/**
 * Entrada de reserva para una categoría desconocida o sin icono registrado
 * (Requisito 27.6). Lleva `src` vacío a propósito: el componente consumidor debe
 * interpretar esto como "no hay imagen" y renderizar un indicador genérico
 * accesible en lugar de una imagen rota.
 */
export const FALLBACK_TECH_ICON: TechIcon = {
  src: '',
  label: 'Tecnología',
};

/**
 * Resuelve el icono de una categoría. Devuelve la entrada registrada cuando la
 * categoría es válida y conocida; en cualquier otro caso devuelve
 * `FALLBACK_TECH_ICON` (Requisito 27.6).
 *
 * Acepta `string` además de `TechnologyCategory` para blindar la resolución
 * frente a valores no tipados (p. ej. provenientes de datos externos): una
 * cadena que no sea una categoría conocida cae al fallback en lugar de fallar.
 */
export function techIcon(category: TechnologyCategory | string): TechIcon {
  return (
    TECH_ICONS[category as TechnologyCategory] ?? FALLBACK_TECH_ICON
  );
}
