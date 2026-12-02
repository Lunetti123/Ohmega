/**
 * Texto público da equipe, usado na Home e no Sobre. A fonte é a apresentação oficial dos calouros
 * (PIC calouro 2026-1). Missão e visão são texto institucional: só mude com a equipe.
 * Não há número de integrantes nem datas de propósito: confirme com a equipe antes de incluir.
 */

export const EQUIPE = {
  resumo: 'Equipe de mobilidade elétrica da Engenharia Elétrica da UFMT.',
  quemSomos:
    'Equipe de graduandos de Engenharia Elétrica da UFMT, sob orientação da Profa. Camila Fantin.',
  missao:
    'Desenvolver projetos que contribuam com a expansão da mobilidade elétrica e o futuro sustentável, capacitando pessoas para se tornarem profissionais de referência.',
  visao:
    'Ser referência regional no desenvolvimento de mobilidade elétrica, funcionando como um impulso para o setor, aliado ao foco nas pessoas e entrega de resultados.',
} as const;

export const CONTATO = {
  instagram: { usuario: '@ohmegaufmt', url: 'https://www.instagram.com/ohmegaufmt/' },
  email: 'ohmega.ufmt@gmail.com',
} as const;

export type ProjetoStatus = 'andamento' | 'novo' | 'concluido';

export interface GrupoProjetos {
  status: ProjetoStatus;
  rotulo: string;
  itens: string[];
}

export const PROJETOS: GrupoProjetos[] = [
  {
    status: 'andamento',
    rotulo: 'Em andamento',
    itens: [
      'Pesquisa sobre veículos elétricos e V2G com microgrids em um sistema de distribuição de Cuiabá, usando OpenDSS',
      'Minicurso de OpenDSS com Python',
    ],
  },
  {
    status: 'novo',
    rotulo: 'Novo',
    itens: ['Sistema de controle das rodas (diferencial eletrônico)'],
  },
  {
    status: 'concluido',
    rotulo: 'Concluídos',
    itens: [
      'Palestras em escolas públicas sobre eletromobilidade',
      'Cursos de eletrônica básica e Arduino para a comunidade',
      'Protótipo de veículo elétrico carregado com energia solar',
    ],
  },
];
