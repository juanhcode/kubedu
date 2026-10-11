import { describe, it, expect } from 'vitest';
import {
  Difficulty,
  DIFFICULTY_ORDER,
  TechnologyCategory,
  PedagogicalSection,
  PEDAGOGICAL_SECTIONS,
} from './schema';

describe('Difficulty (Requisitos 5.2, 6.4)', () => {
  it('acepta los tres niveles válidos', () => {
    expect(Difficulty.parse('BEGINNER')).toBe('BEGINNER');
    expect(Difficulty.parse('INTERMEDIATE')).toBe('INTERMEDIATE');
    expect(Difficulty.parse('ADVANCED')).toBe('ADVANCED');
  });

  it('rechaza valores fuera del conjunto', () => {
    expect(Difficulty.safeParse('EXPERT').success).toBe(false);
    expect(Difficulty.safeParse('beginner').success).toBe(false);
  });

  it('expone el orden ascendente de exigencia', () => {
    expect(DIFFICULTY_ORDER).toEqual(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']);
    // El orden coincide con los valores permitidos por el enum.
    expect([...Difficulty.options]).toEqual([...DIFFICULTY_ORDER]);
  });
});

describe('TechnologyCategory (Requisitos 18.2, 18.3, 27)', () => {
  it('acepta las nueve categorías válidas del ecosistema', () => {
    // Ampliado en la Fase G (Req 27) a las tecnologías del ecosistema
    // Kubernetes + Docker con icono oficial.
    for (const cat of [
      'Kubernetes',
      'Docker',
      'Tetragon',
      'eBPF',
      'AWS-EKS',
      'Helm',
      'Prometheus',
      'Grafana',
      'Loki',
    ]) {
      expect(TechnologyCategory.parse(cat)).toBe(cat);
    }
  });

  it('rechaza categorías desconocidas y variantes mal escritas', () => {
    expect(TechnologyCategory.safeParse('OpenShift').success).toBe(false);
    expect(TechnologyCategory.safeParse('aws-eks').success).toBe(false);
    expect(TechnologyCategory.safeParse('docker').success).toBe(false);
  });
});

describe('PedagogicalSection (Requisito 7.1)', () => {
  it('define las ocho secciones en el orden canónico', () => {
    expect(PEDAGOGICAL_SECTIONS).toEqual([
      'Contexto',
      'Concepto',
      'Hands-on',
      'Observación',
      'Ejercicio',
      'Challenge',
      'Solución',
      'Reflexión',
    ]);
    expect(PEDAGOGICAL_SECTIONS).toHaveLength(8);
  });

  it('el enum permite exactamente esas ocho secciones', () => {
    expect([...PedagogicalSection.options]).toEqual([...PEDAGOGICAL_SECTIONS]);
    expect(PedagogicalSection.safeParse('Introducción').success).toBe(false);
    expect(PedagogicalSection.parse('Reflexión')).toBe('Reflexión');
  });
});
