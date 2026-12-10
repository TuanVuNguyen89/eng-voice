import type { Level, PlacementResult, PlacementTest } from './apiClient';

export const LEVEL_NAMES: Record<Level, string>;
export const PRACTICE_NAMES: Record<1 | 2 | 3, string>;
export const SCORE_NAMES: [keyof PlacementResult['scores'], string][];

export interface TestStep {
  kind: 'read' | 'question';
  id: string;
  text: string;
}

export function testSteps(test: PlacementTest): TestStep[];
export function cleanAnswers(answers: Record<string, string | null | undefined>): Record<string, string>;
export function appendAnswer(previous: string | null | undefined, heard: string | null | undefined): string;
export function scoreRows(
  result: Pick<PlacementResult, 'scores'> | null | undefined,
): { key: string; label: string; value: number }[];
