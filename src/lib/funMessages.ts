// Mensagens do sistema. Os trocadilhos elétricos ficam só onde o risco é baixo e a pessoa já está
// dentro da equipe: carregando, sucesso e a frase do dia. Sem emoji, no máximo um por tela.
// Erro é sério: diz o que houve e o que fazer, sem piada e sem nome de pessoa.

const ERROR_MESSAGE =
  'Não foi possível concluir a operação. Tente de novo; se continuar, avise a equipe de software.';

const LOADING_MESSAGES = [
  'Calibrando o osciloscópio...',
  'Medindo a impedância...',
  'Otimizando o circuito...',
  'Energizando os capacitores...',
  'Sincronizando os relés...',
  'Aquecendo as válvulas...',
  'Regulando a tensão...',
  'Conectando os terminais...',
  'Verificando o barramento...',
  'Alinhando os elétrons...',
];

const SUCCESS_MESSAGES = [
  'Circuito fechado com sucesso!',
  'Sinal limpo! Operação concluída.',
  'Tensão estável! Tudo certo por aqui.',
  'Conexão estabelecida! Dados fluindo.',
  'Barramento livre! Operação finalizada.',
];

// Frase do dia (uma linha no cabeçalho do painel)
const DAILY_PHRASES = [
  'A resistência só fortalece quem não desiste. Continue firme.',
  'A tensão é alta, mas o projeto é maior.',
  'Todo grande circuito começa com um único fio.',
  'Engenharia é transformar café em soluções.',
  'O melhor aterramento é uma equipe unida.',
  'Não existe curto-circuito que uma boa equipe não resolva.',
  'Corrente contínua: nunca pare de fluir.',
  'Se deu errado, faltou redundância no projeto.',
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Mensagem de erro: sempre a mesma, séria, com o detalhe técnico quando houver. */
export function getErrorMessage(technicalDetail?: string): string {
  return technicalDetail
    ? `${ERROR_MESSAGE}\n\nDetalhe técnico: ${technicalDetail}`
    : ERROR_MESSAGE;
}

/** Retorna mensagem de loading aleatória */
export function getLoadingMessage(): string {
  return pickRandom(LOADING_MESSAGES);
}

/** Retorna mensagem de sucesso aleatória */
export function getSuccessMessage(): string {
  return pickRandom(SUCCESS_MESSAGES);
}

/** Retorna a frase do dia (aleatória) */
export function getMotivationalMessage(): string {
  return pickRandom(DAILY_PHRASES);
}
