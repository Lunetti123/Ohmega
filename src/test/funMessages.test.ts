import { describe, it, expect } from 'vitest';
import { getErrorMessage, getLoadingMessage, getSuccessMessage, getMotivationalMessage } from '../lib/funMessages';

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

    it('always returns a string even without detail', () => {
      // Call multiple times to test randomness
      for (let i = 0; i < 20; i++) {
        const msg = getErrorMessage();
        expect(msg.length).toBeGreaterThan(10);
      }
    });
  });

  describe('getLoadingMessage', () => {
    it('returns a non-empty string', () => {
      const msg = getLoadingMessage();
      expect(msg).toBeTruthy();
      expect(typeof msg).toBe('string');
    });

    it('ends with ellipsis', () => {
      for (let i = 0; i < 20; i++) {
        const msg = getLoadingMessage();
        expect(msg).toMatch(/\.\.\.$/);
      }
    });
  });

  describe('getSuccessMessage', () => {
    it('returns a non-empty string', () => {
      const msg = getSuccessMessage();
      expect(msg).toBeTruthy();
      expect(typeof msg).toBe('string');
    });
  });

  describe('getMotivationalMessage', () => {
    it('returns a non-empty string', () => {
      const msg = getMotivationalMessage();
      expect(msg).toBeTruthy();
      expect(typeof msg).toBe('string');
    });
  });
});
