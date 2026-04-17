import { describe, it, expect } from 'vitest';
import { extractBalancedJson } from '../lib/jsonUtils';

const ACTION_PATTERN = /"action"\s*:\s*"execute"/;
const FILL_PATTERN   = /"action"\s*:\s*"fill_form"/;

describe('extractBalancedJson', () => {
  it('extrai JSON puro quando a IA retorna só o objeto', () => {
    const text = '{"action":"execute","command":"criar_projeto","title":"Teste"}';
    const result = extractBalancedJson(text, ACTION_PATTERN);
    expect(result).not.toBeNull();
    expect(JSON.parse(result!)).toMatchObject({ action: 'execute' });
  });

  it('extrai JSON de dentro de um texto com prose ao redor', () => {
    const text = 'Certo! Vou criar o projeto para você. {"action":"execute","command":"criar_projeto"} Pronto!';
    const result = extractBalancedJson(text, ACTION_PATTERN);
    expect(result).not.toBeNull();
    expect(JSON.parse(result!).command).toBe('criar_projeto');
  });

  it('extrai JSON dentro de bloco de código markdown', () => {
    const text = '```json\n{"action":"execute","command":"atualizar_status"}\n```';
    const result = extractBalancedJson(text, ACTION_PATTERN);
    expect(result).not.toBeNull();
    expect(JSON.parse(result!).command).toBe('atualizar_status');
  });

  it('não confunde chaves dentro de strings com delimitadores de objeto', () => {
    const text = '{"action":"execute","description":"use { e } aqui","command":"criar_membro"}';
    const result = extractBalancedJson(text, ACTION_PATTERN);
    expect(result).not.toBeNull();
    const parsed = JSON.parse(result!);
    expect(parsed.description).toBe('use { e } aqui');
    expect(parsed.command).toBe('criar_membro');
  });

  it('retorna null quando o padrão não é encontrado', () => {
    const text = '{"action":"fill_form","form_id":"comunicado"}';
    expect(extractBalancedJson(text, ACTION_PATTERN)).toBeNull();
  });

  it('retorna null para texto sem JSON', () => {
    expect(extractBalancedJson('sem json aqui', ACTION_PATTERN)).toBeNull();
  });

  it('lida com JSON aninhado corretamente', () => {
    const text = '{"action":"fill_form","fields":{"title":"Reunião","body":"Texto com {chaves}"}}';
    const result = extractBalancedJson(text, FILL_PATTERN);
    expect(result).not.toBeNull();
    const parsed = JSON.parse(result!);
    expect(parsed.fields.title).toBe('Reunião');
  });

  it('lida com escape de aspas dentro de strings', () => {
    const text = '{"action":"execute","title":"Projeto \\"Omega\\"","command":"criar_projeto"}';
    const result = extractBalancedJson(text, ACTION_PATTERN);
    expect(result).not.toBeNull();
    expect(JSON.parse(result!).title).toBe('Projeto "Omega"');
  });
});
