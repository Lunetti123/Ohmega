/**
 * Regulamento público formalizado de acesso, agendamento e utilização da infraestrutura
 * física, de bancada e de almoxarifado da equipe Ohmega (FAET/DENE — UFMT).
 */

export const REGRAS_META = {
  codigo: 'Norma Interna Ohmega-UFMT nº 01/2026',
  titulo: 'Regras de Acesso, Agendamento e Utilização',
  resumo:
    'Normas formalizadas que disciplinam o credenciamento, a reserva de horários, o uso seguro de bancadas e instrumentos e o controle do almoxarifado técnico da equipe Ohmega na UFMT.',
  unidade:
    'Faculdade de Arquitetura, Engenharia e Tecnologia · Departamento de Engenharia Elétrica (FAET/DENE — UFMT)',
  vigencia: 'Em vigor · Publicação eletrônica pública permanente',
  orientacao: 'Profa. Camila Fantin',
} as const;

export interface DiretrizResumo {
  rotulo: string;
  texto: string;
}

export const DIRETRIZES_RESUMO: DiretrizResumo[] = [
  {
    rotulo: 'Acesso identificado',
    texto:
      'Uso restrito a integrantes com conta aprovada ou a solicitantes acadêmicos e parceiros com autorização prévia e acompanhamento.',
  },
  {
    rotulo: 'Agendamento obrigatório',
    texto:
      'Toda utilização programada de bancada, instrumento ou visita deve ser registrada previamente na Agenda Oficial ou confirmada por e-mail.',
  },
  {
    rotulo: 'Segurança em bancada',
    texto:
      'Inspeção prévia antes de energizar circuitos, respeito aos limites elétricos nominais e desligamento completo ao encerrar o turno.',
  },
  {
    rotulo: 'Rastreabilidade do acervo',
    texto:
      'Retirada, empréstimo e devolução de ferramentas, componentes e instrumentos exigem registro no Almoxarifado Digital.',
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
          'Este documento estabelece as regras oficiais de acesso, agendamento, utilização, segurança e conservação da infraestrutura sob responsabilidade da equipe Ohmega, vinculada ao curso de Engenharia Elétrica da Universidade Federal de Mato Grosso (FAET/DENE — UFMT).',
      },
      {
        numero: 'Art. 2º',
        texto:
          'As normas aplicam-se à sala da equipe, às bancadas de prototipagem e ensaios, aos instrumentos de medição, às ferramentas, aos componentes do almoxarifado e aos ambientes digitais de gestão vinculados ao projeto.',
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
    titulo: 'Regras de Acesso e Credenciamento',
    artigos: [
      {
        numero: 'Art. 4º',
        texto:
          'Estão habilitados a acessar e utilizar a infraestrutura, observadas as condições desta norma:',
        incisos: [
          'I — integrantes ativos da equipe Ohmega com cadastro aprovado na plataforma institucional;',
          'II — docente orientadora, docentes colaboradores e servidores técnicos vinculados ao Departamento de Engenharia Elétrica da UFMT;',
          'III — discentes, pesquisadores e grupos acadêmicos da UFMT com solicitação previamente aprovada para atividade técnica, pesquisa ou extensão;',
          'IV — estudantes de escolas públicas, visitantes e representantes de instituições parceiras em visitas técnicas, cursos ou oficinas agendadas.',
        ],
      },
      {
        numero: 'Art. 5º',
        texto:
          'As credenciais de acesso à plataforma digital são pessoais e intransferíveis. O cadastro novo permanece com perfil pendente até validação expressa pela equipe de gestão ou orientação docente.',
      },
      {
        numero: 'Art. 6º',
        texto:
          'Usuários externos à equipe e integrantes em fase inicial de treinamento somente podem operar bancadas energizadas, ferramentas de corte ou solda e instrumentos de medição sob acompanhamento presencial de integrante habilitado.',
      },
      {
        numero: 'Art. 7º',
        texto:
          'Não é permitida a permanência de pessoas não autorizadas nas áreas de bancada nem a cessão de chaves, senhas ou acesso físico sem ciência da gestão da equipe.',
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
          'I — para integrantes credenciados: registro direto no módulo Agenda Oficial da plataforma web;',
          'II — para comunidade acadêmica externa à equipe e instituições parceiras: solicitação enviada ao e-mail ohmega.ufmt@gmail.com.',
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
          'I — atividades oficiais de projetos ativos da equipe com entregas ou ensaios programados em cronograma;',
          'II — cursos, minicursos, oficinas e ações de extensão universitária com calendário divulgado;',
          'III — pesquisas acadêmicas, trabalhos de conclusão de curso e práticas vinculadas à Engenharia Elétrica da UFMT;',
          'IV — demais solicitações compatíveis, atendidas por ordem cronológica de recebimento.',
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
    titulo: 'Regras de Utilização de Bancadas e Equipamentos',
    artigos: [
      {
        numero: 'Art. 12',
        texto:
          'Antes de iniciar qualquer montagem ou ensaio, a pessoa responsável pelo turno deve verificar as condições físicas da bancada, a integridade de cabos e conectores e a configuração de tensão e limite de corrente das fontes de alimentação.',
      },
      {
        numero: 'Art. 13',
        texto:
          'Durante a utilização dos postos de trabalho técnicos e das bancadas de eletrônica, é obrigatório:',
        incisos: [
          'I — manter líquidos, alimentos e recipientes abertos fora das bancadas de instrumentação, soldagem e montagem eletrônica;',
          'II — operar instrumentos, módulos de potência, baterias e motores estritamente dentro de suas especificações nominais;',
          'III — não alterar conexões ou desmontar bancadas experimentais em andamento sem alinhamento com os responsáveis pelo projeto;',
          'IV — utilizar os espaços de café e convivência da sala de forma separada das superfícies de ensaio elétrico.',
        ],
      },
      {
        numero: 'Art. 14',
        texto:
          'Ao encerrar a atividade, todas as fontes de alimentação, ferros de solda e circuitos em teste devem ser desligados e desconectados, restituindo ferramentas e componentes aos seus locais de origem e deixando a bancada limpa.',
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
          'Todo equipamento, ferramenta, microcontrolador, módulo eletrônico ou insumo pertencente ao acervo deve estar catalogado no módulo Almoxarifado da plataforma, com indicação atualizada de quantidade, localização e estado de conservação.',
      },
      {
        numero: 'Art. 16',
        texto:
          'A retirada de itens para uso em projeto ou empréstimo temporário exige registro vinculando o item ao integrante responsável. A saída de equipamentos ou protótipos das dependências da UFMT depende de autorização expressa da gestão e da orientação docente, restrita a eventos oficiais, mostras, testes externos ou atividades de extensão.',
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
    titulo: 'Segurança Elétrica e Boas Práticas Operacionais',
    artigos: [
      {
        numero: 'Art. 18',
        texto:
          'Em atividades práticas de montagem, soldagem ou ensaio eletromecânico, exige-se o uso de calçado fechado, atenção ao recolhimento de cabelos longos e remoção de adornos metálicos condutores próximos a barramentos, baterias ou partes móveis.',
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
    titulo: 'Responsabilidades, Ocorrências e Disposições Finais',
    artigos: [
      {
        numero: 'Art. 21',
        texto:
          'Quem utiliza a infraestrutura responde pelo zelo do patrimônio público e dos materiais da equipe durante o período agendado, devendo comunicar de imediato à gestão qualquer incidente, falha operacional, dano ou extravio.',
      },
      {
        numero: 'Art. 22',
        texto:
          'O descumprimento destas regras sujeita a pessoa envolvida, conforme a gravidade e assegurado o esclarecimento dos fatos, às seguintes medidas administrativas:',
        incisos: [
          'I — orientação técnica corretiva e registro interno de ocorrência;',
          'II — suspensão temporária de permissões de agendamento ou empréstimo de itens do almoxarifado;',
          'III — revogação de credencial interna e encaminhamento à orientação docente e às instâncias competentes da UFMT, nos termos das normas institucionais vigentes.',
        ],
      },
      {
        numero: 'Art. 23',
        texto:
          'Os casos omissos e as solicitações excepcionais serão avaliados pela gestão da equipe Ohmega em conjunto com a docente orientadora junto ao Departamento de Engenharia Elétrica da UFMT.',
      },
      {
        numero: 'Art. 24',
        texto:
          'Estas regras permanecem publicadas de forma pública e contínua no endereço eletrônico oficial da equipe para consulta aberta de integrantes, comunidade universitária, órgãos de fomento e parceiros externos.',
      },
    ],
  },
];
