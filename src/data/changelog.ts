export type ChangelogType = 'nova_funcao' | 'melhoria' | 'correcao' | 'seguranca';

export interface ChangelogEntry {
  id: number;
  version: string;
  date: string;
  title: string;
  description: string;
  type: ChangelogType;
}

export const changelog: ChangelogEntry[] = [
  {
    id: 22,
    version: '4.4',
    date: '2026-12-27',
    title: 'Agendamento do Laboratório, Regimento Interno em PDF e Acesso Público',
    description:
      'Lançamos o Sistema de Agendamento da Sala e Bancadas da Ohmega (/agendamento) com validação automática de conflitos e exportação de calendário, disponibilizamos o PDF oficial do Regimento Interno no portal, redesenhamos a interface pública com padrão editorial institucional e liberamos o modo de consulta pública sem barreira de login para avaliação.',
    type: 'nova_funcao',
  },
  {
    id: 21,
    version: '4.3',
    date: '2026-12-27',
    title: 'Páginas públicas de Infraestrutura e Regras de Uso',
    description:
      'Publicamos duas novas páginas abertas no site da equipe: Infraestrutura e Procedimentos (/infraestrutura) e Regras de Acesso, Agendamento e Utilização (/regras), com consulta aberta para editais, parceiros e comunidade da UFMT.',
    type: 'nova_funcao',
  },
  {
    id: 20,
    version: '4.2',
    date: '2026-12-01',
    title: 'Assistente de IA removido',
    description:
      'O assistente de IA saiu do sistema para a equipe focar nas funções do dia a dia. A importação de itens do almoxarifado agora lê planilhas CSV e Excel com um modelo, e o painel mostra a atividade do dia.',
    type: 'melhoria',
  },
  {
    id: 19,
    version: '4.1',
    date: '2026-04-25',
    title: 'IA Mais Inteligente nos Projetos',
    description:
      'A IA agora sabe QUEM fez cada atividade, quantas horas cada membro trabalhou e que tipo de tarefa realizou. Relatórios e sugestões ficaram muito mais precisos!',
    type: 'melhoria',
  },
  {
    id: 18,
    version: '4.1',
    date: '2026-04-25',
    title: 'Barra de Horas no Projeto',
    description:
      'O header do projeto agora mostra uma barra visual de progresso das horas registradas vs estimadas, em tempo real.',
    type: 'nova_funcao',
  },
  {
    id: 17,
    version: '4.0',
    date: '2026-04-24',
    title: 'Ohmega v4.0 Lançado!',
    description:
      'Nova inteligência (GPT-4o) para relatórios, Diário de Atividades integrado e Horas estimadas calculadas automaticamente no projeto! A aba de membros também exibe as horas técnicas da equipe de forma individualizada.',
    type: 'nova_funcao',
  },
  {
    id: 16,
    version: '3.3',
    date: '2026-04-01',
    title: 'Página Inicial Mais Viva',
    description:
      'Arrumamos as fotos na Tela Inicial! Agora mais membros aparecem circulando nossa logo e tem efeitos legais ao passar o mouse por cima (tenta lá!).',
    type: 'melhoria',
  },
  {
    id: 15,
    version: '3.3',
    date: '2026-04-01',
    title: 'Página "Sobre o Projeto"',
    description:
      'Adicionamos uma página novinha para contar quem a gente é, nossa Missão, Visão e Valores (tudo baseado no nosso guia do calouro).',
    type: 'nova_funcao',
  },
  {
    id: 14,
    version: '3.2',
    date: '2026-03-24',
    title: 'Exports CSV corrigidos',
    description:
      'Agora os exports CSV abrem corretamente no Excel com acentos e colunas separadas.',
    type: 'correcao',
  },
  {
    id: 13,
    version: '3.2',
    date: '2026-03-24',
    title: 'Última atualização no Dashboard',
    description:
      'O painel agora mostra qual a versão mais recente do sistema e quando foi atualizado.',
    type: 'nova_funcao',
  },
  {
    id: 12,
    version: '3.2',
    date: '2026-03-24',
    title: 'Mensagens mais divertidas',
    description:
      'Novas mensagens de erro e loading com trocadilhos elétricos. Deu curto? Agora com mais humor!',
    type: 'melhoria',
  },
  {
    id: 11,
    version: '3.2',
    date: '2026-03-24',
    title: 'Correção Agenda — projetos sem prazo',
    description:
      'Projetos sem data final não aparecem mais como atrasados na agenda. Início já passado agora mostra como concluído.',
    type: 'correcao',
  },
  {
    id: 10,
    version: '3.1',
    date: '2026-03-23',
    title: 'Página de Atualizações',
    description: 'Agora você pode ver tudo que mudou no sistema diretamente por aqui.',
    type: 'nova_funcao',
  },
  {
    id: 9,
    version: '3.1',
    date: '2026-03-23',
    title: 'Rascunhos salvos automaticamente',
    description:
      'Formulários de criação salvam o que você digitou. Feche e abra o site: seu rascunho continua lá.',
    type: 'nova_funcao',
  },
  {
    id: 8,
    version: '3.1',
    date: '2026-03-23',
    title: 'Melhorias de segurança',
    description: 'Proteções adicionadas contra conteúdo malicioso e uploads inválidos.',
    type: 'seguranca',
  },
  {
    id: 7,
    version: '3.0',
    date: '2026-03-20',
    title: 'Sino de notificações clicável',
    description: 'O sino na barra agora abre um painel com as notificações recentes.',
    type: 'melhoria',
  },
  {
    id: 6,
    version: '3.0',
    date: '2026-03-19',
    title: 'Agenda — recorrência e prioridades',
    description:
      'Eventos podem ser recorrentes (semanal, mensal) e agora têm níveis de prioridade.',
    type: 'nova_funcao',
  },
  {
    id: 5,
    version: '3.0',
    date: '2026-03-15',
    title: 'Assistente IA Ohmega',
    description: 'O botão Ω na tela abre o assistente de inteligência artificial da equipe.',
    type: 'nova_funcao',
  },
  {
    id: 4,
    version: '2.5',
    date: '2026-02-28',
    title: 'Chat em tempo real nos projetos',
    description:
      'Cada projeto tem um chat interno para a equipe discutir andamento e tirar dúvidas.',
    type: 'nova_funcao',
  },
  {
    id: 3,
    version: '2.5',
    date: '2026-02-20',
    title: 'Notificações por email e push',
    description:
      'Ative notificações no seu Perfil para receber alertas de novos comunicados e eventos.',
    type: 'nova_funcao',
  },
  {
    id: 2,
    version: '2.0',
    date: '2026-01-15',
    title: 'Almoxarifado digital',
    description: 'Controle de materiais e equipamentos da equipe, com histórico de movimentações.',
    type: 'nova_funcao',
  },
  {
    id: 1,
    version: '1.0',
    date: '2025-11-01',
    title: 'Lançamento do Ohmega',
    description: 'Plataforma de gestão da equipe entrou no ar com Dashboard, Agenda e Comunicados.',
    type: 'nova_funcao',
  },
];

export const LATEST_CHANGELOG_ID = Math.max(...changelog.map(e => e.id));
