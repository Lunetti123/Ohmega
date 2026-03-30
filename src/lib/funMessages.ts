// ─── Mensagens divertidas com trocadilhos elétricos ⚡ ────────────────────────

const ERROR_MESSAGES = [
  'Opa, deu curto no sistema! 🔥 Tem como avisar o Lucas (Roraima)?',
  'Resistência alta demais! O circuito não fechou. 🔌',
  'Fusível queimou! Tenta de novo ou manda um SOS pro dev. ⚡',
  'Tensão excessiva detectada! Algo deu errado aqui. 🧲',
  'Sinal perdido! O servidor tá com ruído. 📡',
  'Capacitor descarregou inesperadamente! 💥 Tenta de novo.',
  'Disjuntor saltou! O sistema cortou a energia da operação. 🔋',
  'Impedância infinita! Não conseguimos completar a conexão. ∞',
];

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
  'Circuito fechado com sucesso! ✅',
  'Sinal limpo! Operação concluída. 📶',
  'Tensão estável! Tudo certo por aqui. ⚡',
  'Conexão estabelecida! Dados fluindo. 🔗',
  'Barramento livre! Operação finalizada. 🟢',
];

const MOTIVATIONAL_MESSAGES = [
  'A resistência só fortalece quem não desiste. Continue firme! 💪⚡',
  'A tensão é alta, mas o projeto é maior. Bora! 🔋',
  'Todo grande circuito começa com um único fio. 🔌',
  'Engenharia é transformar café em soluções. ☕→⚡',
  'O melhor aterramento é uma equipe unida. ⏚',
  'Não existe curto-circuito que uma boa equipe não resolva. 🛠️',
  'Corrente contínua: nunca pare de fluir! 🌊',
  'Se deu ruim, é que faltou redundância no projeto. 😄',
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Retorna mensagem de erro aleatória com trocadilho elétrico */
export function getErrorMessage(technicalDetail?: string): string {
  const base = pickRandom(ERROR_MESSAGES);
  return technicalDetail ? `${base}\n\n📋 Detalhe: ${technicalDetail}` : base;
}

/** Retorna mensagem de loading aleatória */
export function getLoadingMessage(): string {
  return pickRandom(LOADING_MESSAGES);
}

/** Retorna mensagem de sucesso aleatória */
export function getSuccessMessage(): string {
  return pickRandom(SUCCESS_MESSAGES);
}

/** Retorna frase motivacional aleatória */
export function getMotivationalMessage(): string {
  return pickRandom(MOTIVATIONAL_MESSAGES);
}
