/**
 * Regulamento público formalizado de acesso, agendamento e utilização da infraestrutura
 * física, de bancada e de almoxarifado da equipe Ohmega (FAET/DENE — UFMT), integrado às
 * Diretrizes de Gerenciamento e Código de Conduta oficiais (Cuiabá, 12/09/2022).
 */

export const REGRAS_META = {
  codigo: 'Norma Interna Ohmega-UFMT nº 01/2026 · Integrada ao Regimento Interno',
  titulo: 'Regras de Acesso, Agendamento e Utilização',
  resumo:
    'Normas institucionais que disciplinam o agendamento do laboratório, a segurança em bancada, o controle de almoxarifado e o Código de Conduta do Regimento Interno da equipe Ohmega na UFMT.',
  unidade:
    'Faculdade de Arquitetura, Engenharia e Tecnologia · Departamento de Engenharia Elétrica (FAET/DENE — UFMT)',
  vigencia: 'Em vigor · Publicação eletrônica pública permanente',
  orientacao: 'Profa. Camila Fantin',
} as const;

export const REGIMENTO_OFICIAL = {
  selo: 'Documento Oficial · PDF Integral',
  origem: 'UFMT · FAET / Departamento de Engenharia Elétrica · Cuiabá, 12/09/2022',
  titulo: 'Regimento Interno — Diretrizes de Gerenciamento da Ohmega',
  subtitulo:
    'Diretrizes de Gerenciamento, Estrutura Organizacional e Código de Conduta — FAET/DENE UFMT',
  descricao:
    'Documento normativo oficial da equipe que estabelece a divisão nas Macroáreas de Gestão e Negócios e de Projetos (Baterias e Eletrônica e Motores e Controle), as atribuições da Presidência, Diretoria, Heads, Analistas, Conselheiros e Especialistas, a rotina ágil com Scrum, o Termo de Responsabilidade em regime voluntário (Lei nº 9.608/1998) e o Dress Code obrigatório.',
  destaques: [
    {
      rotulo: 'Macroáreas e Scrum',
      detalhe: 'Gestão e Negócios; Projetos (Baterias e Eletrônica · Motores e Controle) sob rotina Scrum.',
    },
    {
      rotulo: 'Regime Voluntário',
      detalhe: 'Lei nº 9.608/1998, dedicação mínima de 10h semanais (3h para Conselho) e aviso prévio de 15 dias.',
    },
    {
      rotulo: 'Patrimônio e Chaves',
      detalhe: 'Zelo estrito por escritório, oficina, salas da UFMT, bancadas, armários, chaves e acervo físico.',
    },
    {
      rotulo: 'Dress Code Oficial',
      detalhe: 'Calçado fechado obrigatório e proibição expressa de chinelos em qualquer ambiente de trabalho.',
    },
  ],
} as const;

export interface DiretrizResumo {
  rotulo: string;
  texto: string;
}

export const DIRETRIZES_RESUMO: DiretrizResumo[] = [
  {
    rotulo: 'Acesso identificado',
    texto:
      'Uso destinado a integrantes vinculados ao Regimento Interno e a solicitantes acadêmicos ou parceiros com reserva aprovada e acompanhamento.',
  },
  {
    rotulo: 'Agendamento obrigatório',
    texto:
      'Toda utilização de bancada, instrumento ou visita técnica deve ser registrada previamente no Sistema de Agendamento (/agendamento) ou por e-mail.',
  },
  {
    rotulo: 'Conduta e Dress Code',
    texto:
      'Obrigatório calçado fechado em oficina e bancadas (vedado o uso de chinelos), zelo por chaves e armários e desligamento seguro ao final do turno.',
  },
  {
    rotulo: 'Rastreabilidade do acervo',
    texto:
      'Retirada, empréstimo e devolução de ferramentas, componentes e instrumentos exigem conferência funcional e registro no Almoxarifado Digital.',
  },
];

export interface ArtigoRegra {
  numero: string;
  texto: string;
  incisos?: string[];
}

export interface CapituloRegra {
  id: string;
  numero: string;
  titulo: string;
  artigos: ArtigoRegra[];
}

export const CAPITULOS_REGRAS: CapituloRegra[] = [
  {
    id: 'disposicoes-gerais',
    numero: '01',
    titulo: 'Disposições Gerais e Finalidade',
    artigos: [
      {
        numero: 'Art. 1º',
        texto:
          'Este documento consolida as regras públicas de acesso, agendamento, utilização, segurança, conduta e conservação da infraestrutura sob responsabilidade da equipe Ohmega, em consonância com o Regimento Interno (Diretrizes de Gerenciamento — FAET/DENE UFMT).',
      },
      {
        numero: 'Art. 2º',
        texto:
          'As normas aplicam-se ao escritório e à oficina da equipe, às salas cedidas na UFMT, às bancadas de prototipagem e ensaios, aos armários, chaves, instrumentos de medição, ferramentas, insumos do almoxarifado e plataformas digitais do projeto.',
      },
      {
        numero: 'Art. 3º',
        texto:
          'A infraestrutura destina-se exclusivamente a atividades de ensino, pesquisa, extensão universitária, desenvolvimento tecnológico em mobilidade elétrica e capacitação acadêmica, sendo vedado o uso para fins particulares ou comerciais alheios aos objetivos institucionais da UFMT.',
      },
    ],
  },
  {
    id: 'acesso',
    numero: '02',
    titulo: 'Regras de Acesso, Vínculo e Credenciamento',
    artigos: [
      {
        numero: 'Art. 4º',
        texto:
          'Estão habilitados a acessar e utilizar a infraestrutura, observadas as condições desta norma e do Regimento Interno:',
        incisos: [
          'I — integrantes ativos do Quadro Principal (Presidência, Diretoria, Heads, Analistas e Trainees), Conselheiros e Especialistas/Estagiários regularmente vinculados em regime voluntário (Lei nº 9.608/1998);',
          'II — docente orientadora, docentes colaboradores e servidores técnicos vinculados ao Departamento de Engenharia Elétrica da UFMT;',
          'III — discentes, pesquisadores e grupos acadêmicos da UFMT com agendamento previamente aprovado para atividade técnica, pesquisa ou extensão;',
          'IV — estudantes de escolas públicas, visitantes e representantes de instituições parceiras em visitas técnicas, cursos ou oficinas agendadas.',
        ],
      },
      {
        numero: 'Art. 5º',
        texto:
          'O acesso às plataformas digitais, e-mail institucional, ambientes físicos e informações técnicas deve observar estrita responsabilidade e confidencialidade, sendo vedada a cessão a entidades externas sem autorização por escrito da Diretoria.',
      },
      {
        numero: 'Art. 6º',
        texto:
          'Usuários externos à equipe e integrantes em fase inicial do Programa Trainee somente podem operar bancadas energizadas, ferramentas de corte ou solda e instrumentos de medição sob acompanhamento presencial de integrante habilitado.',
      },
      {
        numero: 'Art. 7º',
        texto:
          'Cabe a todos os usuários zelar pelas chaves da oficina, das bancadas e dos armários, bem como pelas salas emprestadas (salas de reunião, auditórios e salas de aula da UFMT), sendo proibida a permanência de pessoas não autorizadas nas áreas técnicas.',
      },
    ],
  },
  {
    id: 'agendamento',
    numero: '03',
    titulo: 'Regras de Agendamento, Prioridades e Cancelamento',
    artigos: [
      {
        numero: 'Art. 8º',
        texto:
          'O uso programado de bancadas, instrumentos compartilhados, reuniões técnicas, oficinas e visitas exige agendamento prévio pelos canais oficiais:',
        incisos: [
          'I — Sistema Público de Agendamento disponível diretamente no portal institucional (/agendamento), aberto para integrantes, comunidade acadêmica da UFMT e solicitantes externos;',
          'II — Agenda Oficial da plataforma web para cronogramas das Macroáreas de Gestão e Negócios e de Projetos (Baterias e Eletrônica e Motores e Controle);',
          'III — e-mail institucional ohmega.ufmt@gmail.com para ofícios, parcerias interinstitucionais e ações de extensão em grupo.',
        ],
      },
      {
        numero: 'Art. 9º',
        texto:
          'As solicitações de agendamento devem respeitar antecedência mínima de 48 horas úteis para uso de bancada ou equipamentos e de 5 dias úteis para visitas técnicas, palestras ou oficinas, contendo identificação do solicitante, vínculo institucional, finalidade, recursos requeridos, data e faixa horária.',
      },
      {
        numero: 'Art. 10',
        texto:
          'Em caso de coincidência de horários, a alocação da infraestrutura segue a seguinte ordem de prioridade:',
        incisos: [
          'I — entregas e ensaios programados nos sprints Scrum das áreas de Baterias e Eletrônica e de Motores e Controle;',
          'II — cursos, minicursos, oficinas e ações de extensão universitária com calendário divulgado;',
          'III — pesquisas acadêmicas, trabalhos de conclusão de curso e práticas vinculadas à Engenharia Elétrica da UFMT;',
          'IV — demais solicitações compatíveis, atendidas por ordem cronológica de registro.',
        ],
      },
      {
        numero: 'Art. 11',
        texto:
          'Cancelamentos ou pedidos de reagendamento devem ser comunicados com antecedência mínima de 24 horas. A ausência não justificada após 20 minutos do início reservado autoriza a liberação do recurso para outra atividade.',
      },
    ],
  },
  {
    id: 'utilizacao',
    numero: '04',
    titulo: 'Regras de Utilização de Bancadas, Oficina e Escritório',
    artigos: [
      {
        numero: 'Art. 12',
        texto:
          'Antes de iniciar qualquer montagem ou ensaio, a pessoa responsável pelo turno deve verificar as condições físicas da bancada, a integridade de cabos e conectores e a configuração de tensão e limite de corrente das fontes de alimentação.',
      },
      {
        numero: 'Art. 13',
        texto:
          'Durante a utilização do escritório, da oficina, dos armários e das bancadas de eletrônica, é obrigatório:',
        incisos: [
          'I — manter líquidos, alimentos e recipientes abertos fora das bancadas de instrumentação, soldagem e montagem eletrônica;',
          'II — operar instrumentos, módulos de potência, baterias e motores estritamente dentro de suas especificações nominais;',
          'III — não alterar conexões ou desmontar bancadas experimentais em andamento sem alinhamento com o Head ou Analistas responsáveis;',
          'IV — preservar a organização dos espaços físicos e virtuais da equipe, mantendo armários fechados e ferramentas identificadas.',
        ],
      },
      {
        numero: 'Art. 14',
        texto:
          'Ao encerrar a atividade, todas as fontes de alimentação, ferros de solda e circuitos em teste devem ser desligados e desconectados, restituindo ferramentas, componentes e chaves aos seus locais de origem e deixando a bancada limpa.',
      },
    ],
  },
  {
    id: 'almoxarifado',
    numero: '05',
    titulo: 'Empréstimo, Movimentação e Controle de Almoxarifado',
    artigos: [
      {
        numero: 'Art. 15',
        texto:
          'Todo equipamento, ferramenta, microcontrolador, módulo eletrônico ou insumo pertencente ao patrimônio físico da equipe deve estar catalogado no módulo Almoxarifado da plataforma, com indicação atualizada de quantidade, localização e estado de conservação.',
      },
      {
        numero: 'Art. 16',
        texto:
          'A retirada de itens para uso em projeto ou empréstimo temporário exige registro vinculando o material ao responsável. A saída de equipamentos ou protótipos das dependências da UFMT depende de autorização expressa da Diretoria e da orientação docente, restrita a eventos oficiais, mostras, testes externos ou atividades de extensão.',
      },
      {
        numero: 'Art. 17',
        texto:
          'Na devolução, o item deve ter sua condição funcional conferida. Caso apresente defeito ou desgaste, seu estado no sistema deve ser atualizado para danificado ou manutenção, vedado o retorno silencioso ao estoque disponível.',
      },
    ],
  },
  {
    id: 'seguranca',
    numero: '06',
    titulo: 'Segurança Elétrica, Dress Code e Conduta em Oficina',
    artigos: [
      {
        numero: 'Art. 18',
        texto:
          'Nos termos do Código de Conduta do Regimento Interno, o ingresso e a permanência nos ambientes de trabalho, oficina e bancadas exigem cumprimento estrito do Dress Code e das normas de proteção individual:',
        incisos: [
          'I — é obrigatório o uso de calçado fechado e expressamente proibido o uso de chinelos em qualquer ambiente de trabalho, oficina ou laboratório da equipe;',
          'II — no ambiente de trabalho técnico são vedadas camisetas de festas ou eventos que incentivem o consumo de álcool, bem como camisetas de times não relacionados ao automobilismo;',
          'III — em representações internas na UFMT aplica-se o Dress Code Casual (polo Ohmega da temporada vigente, calça jeans e calçado fechado) e, em eventos externos, o Dress Code Formal (polo da temporada, calça jeans escura sem rasgos e tênis ou sapato), sendo vedado usar o uniforme em festas, bares ou manifestações;',
          'IV — em atividades de soldagem ou ensaio eletromecânico exige-se recolhimento de cabelos longos e remoção de adornos metálicos condutores próximos a barramentos, baterias ou partes móveis.',
        ],
      },
      {
        numero: 'Art. 19',
        texto:
          'Ensaios envolvendo acumuladores de energia, baterias de tração, inversores ou circuitos de maior corrente não devem ser executados de forma isolada por uma única pessoa sem ciência de outro integrante presente.',
      },
      {
        numero: 'Art. 20',
        texto:
          'Diante de aquecimento anormal, odor de queima, fumaça, curto-circuito ou falha mecânica em bancada, a alimentação elétrica deve ser interrompida imediatamente, isolando-se o conjunto para inspeção antes de nova energização.',
      },
    ],
  },
  {
    id: 'responsabilidades',
    numero: '07',
    titulo: 'Responsabilidades, Compromissos Regimentais e Disposições Finais',
    artigos: [
      {
        numero: 'Art. 21',
        texto:
          'Quem utiliza a infraestrutura responde pelo zelo do patrimônio público e dos materiais da equipe. Aos membros regulares e especialistas aplica-se a dedicação mínima de 10 horas semanais (3 horas semanais para Conselheiros) em regime voluntário (Lei nº 9.608/1998) e a comunicação de desligamento voluntário com antecedência mínima de 15 dias corridos.',
      },
      {
        numero: 'Art. 22',
        texto:
          'O descumprimento destas regras ou o desrespeito acentuado ao Código de Conduta sujeita a pessoa envolvida, conforme avaliação individual da Diretoria e de Gestão de Pessoas:',
        incisos: [
          'I — orientação técnica corretiva e registro interno de ocorrência;',
          'II — suspensão temporária de permissões de agendamento ou empréstimo de itens do almoxarifado;',
          'III — desligamento por justa causa do quadro da equipe e encaminhamento à orientação docente e às instâncias competentes da UFMT, quando aplicável.',
        ],
      },
      {
        numero: 'Art. 23',
        texto:
          'Nos casos omissos ou de interpretação divergente, compete à Diretoria da Ohmega deliberar em conjunto com a orientação docente junto ao Departamento de Engenharia Elétrica da UFMT, conforme previsto nas Diretrizes de Gerenciamento.',
      },
      {
        numero: 'Art. 24',
        texto:
          'Estas regras e a íntegra em PDF do Regimento Interno permanecem publicadas de forma pública e contínua no portal oficial da equipe para consulta aberta de integrantes, comunidade universitária, comissões avaliadoras e parceiros externos.',
      },
    ],
  },
];
