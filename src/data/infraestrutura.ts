/**
 * Dados públicos de infraestrutura física, laboratorial e digital da equipe Ohmega,
 * bem como os procedimentos operacionais de acesso, agendamento e utilização.
 */

export const INFRA_META = {
  titulo: 'Infraestrutura e Procedimentos',
  resumo:
    'Ambientes, recursos técnicos e procedimentos oficiais para acesso, agendamento e utilização da infraestrutura da equipe Ohmega na Engenharia Elétrica da UFMT.',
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
      'Espaço dedicado às atividades permanentes da equipe na Engenharia Elétrica da UFMT, estruturado para estudo técnico, planejamento de projetos, reuniões de subgrupos e recepção de ações de extensão.',
    recursos: [
      'Postos de trabalho para documentação técnica, projetos e reuniões de alinhamento',
      'Armários identificados para guarda organizada de ferramentas, insumos e protótipos',
      'Ambiente para capacitações internas, oficinas práticas e integração entre integrantes',
    ],
  },
  {
    codigo: '02',
    categoria: 'Eletrônica e controle',
    nome: 'Bancada de Sistemas Embarcados e Prototipagem',
    descricao:
      'Estrutura voltada à montagem, integração e depuração de circuitos eletrônicos, controle de tração e acionamentos elétricos aplicados à mobilidade elétrica.',
    recursos: [
      'Plataformas embarcadas e microcontroladores (ESP32 e Arduino) para controle e telemetria',
      'Módulos de acionamento, pontes H, conversores CC-CC, reguladores de tensão e atuadores',
      'Matrizes de contato (protoboards), insumos de soldagem, chicotes, conectores e componentes passivos',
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
    nome: 'Almoxarifado Digital e Plataforma Operacional',
    descricao:
      'Plataforma web própria da Ohmega para controle patrimonial, reservas de agenda, registro de atividades técnicas e rastreabilidade das operações da equipe.',
    recursos: [
      'Catálogo digital do almoxarifado com quantidade, localização física e estado de conservação de cada item',
      'Agenda Oficial centralizada para reserva de horários, reuniões, oficinas, uso de bancada e entregas',
      'Registro auditável de retiradas, devoluções, diário técnico de projetos e carga horária das atividades',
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
    regime: 'Acesso regular credenciado',
    descricao:
      'Utilização contínua da sala, das bancadas e do acervo mediante conta aprovada na plataforma interna e reserva registrada na Agenda Oficial.',
    canal: 'Plataforma web (Agenda Oficial e Almoxarifado)',
  },
  {
    perfil: 'Comunidade acadêmica da UFMT',
    regime: 'Acesso mediante agendamento e aprovação',
    descricao:
      'Atendimento a discentes, docentes, pesquisadores e grupos acadêmicos para atividades conjuntas, uso supervisionado de bancada, ensaios didáticos ou intercâmbio técnico.',
    canal: 'Solicitação formal pelo e-mail institucional da equipe',
  },
  {
    perfil: 'Escolas públicas e parceiros externos',
    regime: 'Visitas técnicas, oficinas e extensão',
    descricao:
      'Atendimento programado para palestras sobre eletromobilidade, oficinas introdutórias de eletrônica e Arduino, demonstrações de protótipos e projetos em parceria.',
    canal: 'Agendamento prévio pelo e-mail institucional com validação da orientação docente',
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
    titulo: 'Solicitação de acesso ou credenciamento',
    resumo:
      'Todo uso da infraestrutura parte da identificação formal da pessoa responsável pela atividade.',
    acoes: [
      'Integrantes da equipe realizam cadastro na plataforma web e aguardam aprovação de perfil pela gestão.',
      'Solicitantes da comunidade universitária ou externos enviam pedido para ohmega.ufmt@gmail.com informando nome completo, vínculo institucional, finalidade acadêmica ou técnica, recursos necessários e período pretendido.',
    ],
  },
  {
    ordem: '02',
    eixo: 'Agendamento',
    titulo: 'Análise de disponibilidade e confirmação na agenda',
    resumo:
      'As reservas são organizadas previamente para evitar conflito de bancada e garantir acompanhamento técnico.',
    acoes: [
      'A gestão consulta a Agenda Oficial e a disponibilidade dos itens no Almoxarifado Digital.',
      'Quando o atendimento envolve visitante ou usuário externo, um integrante habilitado é designado como responsável pelo acompanhamento.',
      'A confirmação do agendamento informa data, faixa de horário, espaço ou equipamento reservado e responsável pelo turno.',
    ],
  },
  {
    ordem: '03',
    eixo: 'Utilização',
    titulo: 'Recepção, inspeção prévia e execução segura',
    resumo:
      'A operação das bancadas e dos instrumentos segue verificação técnica e registro no início do turno.',
    acoes: [
      'Conferir visualmente o estado da bancada, cabos, fontes e instrumentos antes de energizar qualquer circuito.',
      'Registrar no módulo Almoxarifado toda retirada ou utilização de componentes, ferramentas e instrumentos.',
      'Respeitar os limites nominais de tensão e corrente dos equipamentos e as normas de segurança elétrica.',
    ],
  },
  {
    ordem: '04',
    eixo: 'Encerramento',
    titulo: 'Desligamento, devolução e registro final',
    resumo:
      'O turno só é concluído após a restituição organizada do ambiente e a baixa dos itens utilizados.',
    acoes: [
      'Desenergizar fontes, estação de solda e protótipos, mantendo a bancada limpa e desimpedida.',
      'Conferir a integridade dos materiais e registrar a devolução no Almoxarifado Digital.',
      'Comunicar imediatamente à gestão qualquer anomalia técnica, desgaste de insumo ou avaria observada.',
    ],
  },
];

export interface ParametroOperacional {
  item: string;
  regra: string;
}

export const PARAMETROS_OPERACIONAIS: ParametroOperacional[] = [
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
    item: 'Canal público para solicitações externas e parcerias',
    regra: 'E-mail institucional ohmega.ufmt@gmail.com',
  },
  {
    item: 'Canal interno para integrantes credenciados',
    regra: 'Módulos Agenda Oficial e Almoxarifado na plataforma ohmega.vercel.app',
  },
];
