import { describe, it, expect } from 'vitest';
import {
  getErrorMessage,
  getLoadingMessage,
  getSuccessMessage,
  getMotivationalMessage,
} from '../lib/funMessages';

const EMOJI = /\p{Extended_Pictographic}/u;
const SAMPLES = 200; // cada lista tem poucas frases: 200 sorteios passam por todas

describe('funMessages', () => {
  describe('getErrorMessage', () => {
    it('returns a non-empty string', () => {
      const msg = getErrorMessage();
      expect(msg).toBeTruthy();
      expect(typeof msg).toBe('string');
    });

    it('includes technical detail when provided', () => {
      const msg = getErrorMessage('Connection timeout');
      expect(msg).toContain('Connection timeout');
    });

    it('is serious: says what to do, with no joke, emoji or person name', () => {
      const msg = getErrorMessage();
      expect(msg).toBe(
        'Não foi possível concluir a operação. Tente de novo; se continuar, avise a equipe de software.',
      );
      expect(msg).not.toMatch(EMOJI);
      expect(msg).not.toMatch(/Lucas|Roraima|curto|fusível|disjuntor|capacitor/i);
    });

    it('is always the same message, so an error never turns into a joke', () => {
      const first = getErrorMessage();
      for (let i = 0; i < 20; i++) expect(getErrorMessage()).toBe(first);
    });
  });

  describe('getLoadingMessage', () => {
    it('returns a non-empty string', () => {
      const msg = getLoadingMessage();
      expect(msg).toBeTruthy();
      expect(typeof msg).toBe('string');
    });

    it('ends with ellipsis and has no emoji', () => {
      for (let i = 0; i < SAMPLES; i++) {
        const msg = getLoadingMessage();
        expect(msg).toMatch(/\.\.\.$/);
        expect(msg).not.toMatch(EMOJI);
      }
    });
  });

  describe('getSuccessMessage', () => {
    it('returns a non-empty string without emoji', () => {
      for (let i = 0; i < SAMPLES; i++) {
        const msg = getSuccessMessage();
        expect(msg).toBeTruthy();
        expect(typeof msg).toBe('string');
        expect(msg).not.toMatch(EMOJI);
      }
    });
  });

  describe('getMotivationalMessage', () => {
    it('returns a non-empty one-line phrase without emoji', () => {
      for (let i = 0; i < SAMPLES; i++) {
        const msg = getMotivationalMessage();
        expect(msg).toBeTruthy();
        expect(typeof msg).toBe('string');
        expect(msg).not.toMatch(EMOJI);
        expect(msg).not.toContain('\n');
      }
    });
  });
});
