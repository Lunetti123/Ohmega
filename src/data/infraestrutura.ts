/**
 * Dados públicos de infraestrutura física, laboratorial e digital da equipe Ohmega,
 * bem como os procedimentos operacionais de acesso, agendamento e utilização.
 */

export const INFRA_META = {
  titulo: 'Infraestrutura e Procedimentos',
  resumo:
    'Ambientes, recursos técnicos e procedimentos oficiais para acesso, agendamento online e utilização da infraestrutura da equipe Ohmega na Engenharia Elétrica da UFMT.',
  vinculo:
    'Faculdade de Arquitetura, Engenharia e Tecnologia · Departamento de Engenharia Elétrica (FAET/DENE — UFMT)',
  campus: 'Campus Cuiabá · Cuiabá, Mato Grosso',
  orientacao: 'Profa. Camila Fantin',
} as const;

export interface AmbienteInfra {
  codigo: string;
  categoria: string;
  nome: string;
  descricao: string;
  recursos: string[];
}

export const AMBIENTES_INFRA: AmbienteInfra[] = [
  {
    codigo: '01',
    categoria: 'Espaço físico',
    nome: 'Sala da Equipe e Ambiente Colaborativo',
    descricao:
      'Espaço dedicado às atividades permanentes da equipe na Engenharia Elétrica da UFMT, estruturado para estudo técnico, planejamento Scrum, reuniões de subgrupos e recepção de ações de extensão.',
    recursos: [
      'Postos de trabalho para documentação técnica, projetos e reuniões de alinhamento',
      'Armários identificados com controle de chaves para guarda de ferramentas, insumos e protótipos',
      'Ambiente para capacitações internas, oficinas práticas e integração entre integrantes',
    ],
  },
  {
    codigo: '02',
    categoria: 'Eletrônica e controle',
    nome: 'Bancada de Sistemas Embarcados e Prototipagem',
    descricao:
      'Estrutura voltada à montagem, integração e depuração de circuitos das frentes de Baterias e Eletrônica e de Motores e Controle aplicadas à mobilidade elétrica.',
    recursos: [
      'Plataformas embarcadas e microcontroladores (ESP32 e Arduino) para controle e telemetria',
      'Módulos de acionamento, pontes H, conversores CC-CC, reguladores de tensão e atuadores',
      'Matrizes de contato (protoboards), estação de soldagem, chicotes, conectores e componentes passivos',
    ],
  },
  {
    codigo: '03',
    categoria: 'Instrumentação e ensaios',
    nome: 'Instrumentação de Bancada e Ensaios em Escala',
    descricao:
      'Conjunto de equipamentos de alimentação, aferição elétrica e bancadas experimentais em escala reduzida utilizadas para validar subsistemas antes da aplicação em escala real.',
    recursos: [
      'Fontes de alimentação CC reguláveis e conjuntos de baterias para ensaios controlados',
      'Multímetros e instrumentos para diagnóstico de tensão, corrente, continuidade e isolação',
      'Bancada experimental em escala reduzida para validação de diferencial eletrônico (geometria de Ackermann) e controle de motores',
    ],
  },
  {
    codigo: '04',
    categoria: 'Simulação e software',
    nome: 'Modelagem Computacional e Sistemas de Energia',
    descricao:
      'Apoio metodológico e computacional para estudos de impacto na rede elétrica, dimensionamento veicular, pesquisa acadêmica e minicursos abertos à comunidade.',
    recursos: [
      'Simulação de fluxo de potência, veículos elétricos, estratégias V2G e microrredes em OpenDSS com Python',
      'Ferramentas de cálculo de parâmetros dinâmicos e dimensionamento eletromecânico de protótipos',
      'Acervo didático para minicursos de eletrônica básica, Arduino e sistemas de distribuição',
    ],
  },
  {
    codigo: '05',
    categoria: 'Gestão digital',
    nome: 'Sistema de Agendamento e Almoxarifado Digital',
    descricao:
      'Plataforma web própria da Ohmega para agendamento público do laboratório, controle patrimonial, acompanhamento de projetos e rastreabilidade das operações da equipe.',
    recursos: [
      'Sistema Público de Agendamento (/agendamento) para solicitação estruturada de uso de bancada, equipamentos e visitas',
      'Catálogo digital do almoxarifado com quantidade, localização física e estado de conservação de cada item',
      'Agenda Oficial e Painel de Projetos (/dashboard) com registro auditável de atividades e reservas',
    ],
  },
];

export interface ModalidadeAcesso {
  perfil: string;
  regime: string;
  descricao: string;
  canal: string;
}

export const MODALIDADES_ACESSO: ModalidadeAcesso[] = [
  {
    perfil: 'Integrantes ativos da Ohmega',
    regime: 'Acesso regular regimental',
    descricao:
      'Utilização contínua do escritório, da oficina, das bancadas e do acervo conforme o Regimento Interno, mediante reserva registrada e respeito ao Código de Conduta e Dress Code.',
    canal: 'Sistema Público de Agendamento (/agendamento) e Painel da Equipe (/dashboard)',
  },
  {
    perfil: 'Comunidade acadêmica da UFMT',
    regime: 'Acesso mediante agendamento e aprovação',
    descricao:
      'Atendimento a discentes, docentes, pesquisadores e grupos acadêmicos da UFMT para atividades conjuntas, uso supervisionado de bancada, ensaios didáticos ou intercâmbio técnico.',
    canal: 'Sistema Público de Agendamento (/agendamento) ou e-mail ohmega.ufmt@gmail.com',
  },
  {
    perfil: 'Escolas públicas e parceiros externos',
    regime: 'Visitas técnicas, oficinas e extensão',
    descricao:
      'Atendimento programado para palestras sobre eletromobilidade, oficinas introdutórias de eletrônica e Arduino, demonstrações de protótipos e projetos institucionais em parceria.',
    canal: 'Sistema Público de Agendamento (/agendamento) ou e-mail com validação docente',
  },
];

export interface EtapaProcedimento {
  ordem: string;
  eixo: 'Acesso' | 'Agendamento' | 'Utilização' | 'Encerramento';
  titulo: string;
  resumo: string;
  acoes: string[];
}

export const PROCEDIMENTOS_USO: EtapaProcedimento[] = [
  {
    ordem: '01',
    eixo: 'Acesso',
    titulo: 'Solicitação de reserva ou credenciamento',
    resumo:
      'Todo uso da infraestrutura parte do registro formal da pessoa responsável, do vínculo institucional e da finalidade técnica.',
    acoes: [
      'Preencher o formulário oficial no Sistema Público de Agendamento (/agendamento) informando solicitante, vínculo, ambiente ou bancada, data, faixa de horário e objetivo da atividade.',
      'Para demandas institucionais complexas, parcerias ou visitas em grupo, também está disponível o canal direto pelo e-mail ohmega.ufmt@gmail.com.',
    ],
  },
  {
    ordem: '02',
    eixo: 'Agendamento',
    titulo: 'Análise de disponibilidade e confirmação na agenda',
    resumo:
      'As solicitações são verificadas previamente para evitar conflito de bancada e assegurar acompanhamento técnico habilitado.',
    acoes: [
      'A gestão verifica a Agenda Oficial e a disponibilidade dos instrumentos e insumos no Almoxarifado Digital.',
      'Quando o atendimento envolve visitante ou usuário externo à equipe, um integrante habilitado é designado para acompanhamento presencial.',
      'A confirmação registra data, horário reservado, bancada ou recurso alocado e responsável técnico pelo turno.',
    ],
  },
  {
    ordem: '03',
    eixo: 'Utilização',
    titulo: 'Recepção, inspeção prévia e execução segura',
    resumo:
      'A operação das bancadas segue verificação elétrica inicial, registro de materiais e cumprimento do Código de Conduta.',
    acoes: [
      'Comparecer obrigatoriamente com calçado fechado (sendo expressamente proibido o uso de chinelos em qualquer ambiente técnico ou de oficina) e observar o Dress Code institucional.',
      'Conferir visualmente o estado da bancada, cabos, fontes e instrumentos antes de energizar qualquer circuito.',
      'Registrar toda retirada de ferramentas ou componentes e operar os equipamentos dentro dos limites nominais de tensão e corrente.',
    ],
  },
  {
    ordem: '04',
    eixo: 'Encerramento',
    titulo: 'Desligamento, devolução e registro final',
    resumo:
      'O turno só é concluído após a restituição organizada do ambiente, conferência de chaves e baixa dos itens utilizados.',
    acoes: [
      'Desenergizar fontes, estação de solda e protótipos, mantendo bancadas, armários e oficina limpos e organizados.',
      'Conferir a integridade dos materiais utilizados, restituir chaves de armários ou bancadas e registrar a devolução no sistema.',
      'Comunicar imediatamente à Diretoria ou ao Head responsável qualquer anomalia técnica, desgaste de insumo ou avaria observada.',
    ],
  },
];

export interface ParametroOperacional {
  item: string;
  regra: string;
}

export const PARAMETROS_OPERACIONAIS: ParametroOperacional[] = [
  {
    item: 'Canal primário de reserva online',
    regra: 'Sistema Público de Agendamento disponível diretamente em /agendamento no portal web',
  },
  {
    item: 'Antecedência para reserva de bancada ou instrumentos',
    regra: 'Mínimo de 48 horas úteis antes do horário pretendido',
  },
  {
    item: 'Antecedência para visitas técnicas, palestras ou oficinas',
    regra: 'Mínimo de 5 dias úteis para organização da equipe e do espaço',
  },
  {
    item: 'Cancelamento ou reagendamento de reserva confirmada',
    regra: 'Comunicação com pelo menos 24 horas de antecedência',
  },
  {
    item: 'Tolerância de atraso no início do horário reservado',
    regra: 'Até 20 minutos; após esse prazo, o horário pode ser liberado para outra atividade',
  },
  {
    item: 'Vestimenta mínima obrigatória em oficina e bancada',
    regra: 'Calçado fechado obrigatório; proibido o uso de chinelos conforme Regimento Interno',
  },
  {
    item: 'Canal institucional complementar para ofícios e parcerias',
    regra: 'E-mail institucional ohmega.ufmt@gmail.com sob supervisão da Diretoria e orientação docente',
  },
];
