# Projeto OHMEGA — Diferencial Eletrônico em Veículo Elétrico de Pequena Escala
## Registro de Atividades e Progresso Técnico

> **Equipe de Simulação e Implementação**  
> Lucas (Software e Lógica de Controle) · Wagner · Misael · Matheus (Integração e Montagem)  
> Projeto vinculado à FAET/DENE — Universidade Federal de Mato Grosso (UFMT)

---

## 1. Contextualização do Projeto

O Projeto OHMEGA é uma equipe de engenharia estudantil da FAET/DENE da UFMT dedicada ao desenvolvimento de protótipos de veículos elétricos. Dentro dessa estrutura, o subgrupo responsável por este registro foi designado para abordar um dos desafios centrais de qualquer veículo elétrico com tração em múltiplas rodas: o **diferencial eletrônico**.

A proposta deste subgrupo não é implementar o diferencial eletrônico diretamente no protótipo principal de imediato, mas sim construir uma bancada de simulação funcional em escala reduzida — utilizando um chassi de carrinho de controle remoto — para validar a lógica de controle, entender os parâmetros críticos do sistema e identificar os requisitos reais antes de escalar a solução para o veículo definitivo.

Este documento tem o objetivo de funcionar como um **registro vivo de atividades**, capturando o raciocínio da equipe, as decisões técnicas, os problemas encontrados e as soluções adotadas ao longo do desenvolvimento. A intenção é que este material sirva de base para a elaboração posterior de um relatório técnico completo, banner científico e apresentação em eventos acadêmicos.

---

## 2. Fundamentação Técnica — Diferencial Mecânico vs. Eletrônico

### 2.1 Diferencial Mecânico Tradicional

Em veículos convencionais com motor a combustão, o diferencial mecânico é um conjunto de engrenagens planetárias interposto entre o motor e as rodas motrizes. Sua função é permitir que as rodas de um mesmo eixo girem a velocidades angulares diferentes quando o veículo realiza curvas, compensando a diferença de raio de curvatura entre a roda interna e a externa.

Quando um veículo faz uma curva, a roda do lado externo percorre um arco maior do que a roda do lado interno. Se ambas as rodas fossem rigidamente acopladas ao mesmo eixo, uma delas necessariamente escorregaria, gerando perda de tração, desgaste irregular dos pneus e instabilidade direcional. O diferencial mecânico distribui o torque de forma passiva entre as duas rodas, absorvendo essa diferença cinemática por meio do movimento relativo das engrenagens internas.

A limitação fundamental do diferencial mecânico é que ele é um sistema **passivo e não controlável em tempo real**. Ele divide o torque igualmente entre as rodas em condições normais, e quando uma das rodas perde aderência (como em terrenos irregulares ou pisos escorregadios), o torque é redirecionado para a roda com menor resistência — que é exatamente a que está patinando — comprometendo a tração do veículo como um todo. Sistemas de travamento mecânico do diferencial existem, mas adicionam complexidade e peso.

### 2.2 Diferencial Eletrônico

O diferencial eletrônico substitui o conjunto mecânico de engrenagens por **algoritmos de controle**, utilizando motores elétricos independentes em cada roda para regular individualmente a velocidade e o torque aplicados. Em vez de uma distribuição passiva determinada pela geometria das engrenagens, o diferencial eletrônico calcula em tempo real qual deve ser a velocidade de cada roda com base em dados como ângulo de esterçamento, velocidade translacional do veículo e raio de curvatura da trajetória.

A lógica central é derivada da cinemática do movimento circular. Para um veículo realizando uma curva com raio **R** e largura de via (track width) **W**, as velocidades angulares das rodas interna (**ω_i**) e externa (**ω_e**) são dadas por:

```
ω_e = v * (R + W/2) / R
ω_i = v * (R - W/2) / R
```

Onde **v** é a velocidade linear do centro do veículo. Um microcontrolador com acesso ao ângulo de esterçamento (medido, por exemplo, por um potenciômetro acoplado à coluna de direção ou por um servo que simula a direção) e à velocidade do veículo pode calcular continuamente esses valores e enviar os sinais PWM adequados para os controladores de cada motor.

As vantagens do diferencial eletrônico sobre o mecânico para veículos elétricos incluem:

- **Ausência de partes móveis mecânicas** na transmissão do diferencial, reduzindo manutenção e falhas;
- **Controle preciso e individualizável** do torque em cada roda, permitindo estratégias avançadas como torque vectoring;
- **Resposta ativa a condições de baixa aderência**, podendo reduzir o torque da roda que está patinando em milissegundos;
- **Integração natural com sistemas de estabilidade eletrônica**, como ABS e controle de tração, sem necessidade de hardware adicional de acoplamento;
- **Leveza e compacidade**, já que elimina completamente o conjunto de engrenagens diferenciais do eixo.

Para veículos elétricos de competição universitária, como o desenvolvido pelo Projeto OHMEGA, o diferencial eletrônico representa não apenas uma simplificação mecânica mas uma oportunidade de ganho real de desempenho em pista.

---

## 3. Primeira Reunião de Alinhamento — Definição de Escopo e Abordagem

Na primeira semana de atividades formais do subgrupo, os quatro integrantes se reuniram para discutir a melhor abordagem para cumprir o objetivo proposto: simular o funcionamento de um diferencial eletrônico em escala reduzida.

A conversa girou inicialmente em torno da plataforma de controle a ser utilizada. O nome mais imediato para qualquer projeto de prototipagem na área é o **Arduino UNO**, pela sua ampla disponibilidade, documentação extensa e familiaridade prévia da equipe. No entanto, ao aprofundar a discussão sobre os requisitos do sistema — que inclui cálculo de velocidades de roda em tempo real, geração de múltiplos sinais PWM simultâneos, controle de servo motor e capacidade de expansão futura para comunicação sem fio — ficou evidente que o Arduino UNO apresentaria limitações significativas para este projeto.

A equipe pesquisou e concluiu que a alternativa mais adequada seria o **ESP32**.

---

## 4. Justificativa Técnica — Por que ESP32 em vez de Arduino UNO

A decisão de migrar do Arduino UNO para o ESP32 não foi tomada por preferência, mas por necessidade técnica. A seguir estão descritas as razões objetivas que levaram a essa conclusão.

O Arduino UNO é baseado no microcontrolador ATmega328P, que opera a apenas **16 MHz** com um único núcleo de processamento e **2 KB de RAM**. Para um sistema de diferencial eletrônico que precisa calcular velocidades de roda em tempo real, processar o ângulo de esterçamento do servo e gerar sinais PWM de forma simultânea e precisa, esse poder computacional é insuficiente. Além disso, o Arduino UNO possui apenas **6 pinos PWM**, o que limita o número de canais de controle disponíveis.

O ESP32, por outro lado, é um SoC (System on Chip) com **processador dual-core Xtensa LX6 a 240 MHz**, equipado com **520 KB de RAM** e suporte a PWM em qualquer um dos seus pinos digitais via módulo LEDC. Isso representa uma diferença de processamento da ordem de 15 vezes em frequência de clock e mais de 250 vezes em memória RAM em relação ao Arduino UNO. Para sistemas de controle com múltiplas tarefas concorrentes, essa diferença é determinante.

Além disso, o ESP32 possui **conectividade Wi-Fi e Bluetooth integrados**, o que abre a possibilidade de controlar o carrinho de forma remota por smartphone ou computador durante os testes, sem a necessidade de módulos adicionais. Isso é especialmente relevante para o subgrupo, pois permite futuramente monitorar em tempo real os valores de velocidade calculados para cada roda e comparar com o comportamento físico observado.

O ESP32 também conta com **dois canais DAC** (conversor digital-analógico), **múltiplos canais ADC** de 12 bits e suporte a protocolos de comunicação como I2C, SPI e UART simultaneamente, o que garante flexibilidade para integrar sensores adicionais caso o escopo do projeto seja expandido.

Do ponto de vista do controle de motores DC via ponte H, o ESP32 gera sinais PWM com resolução de até 16 bits e frequências configuráveis, o que permite um controle de velocidade muito mais suave e preciso do que o Arduino UNO conseguiria entregar.

A conclusão foi unânime: **o ESP32 é a plataforma correta para este projeto**.

---

## 5. Definição dos Componentes e Justificativa

Após a decisão pela plataforma ESP32, a equipe listou e avaliou os componentes necessários para a montagem da bancada de simulação. A escolha de cada componente foi discutida com base nos requisitos do sistema.

**ESP32 (módulo de desenvolvimento):** Microcontrolador principal responsável pela lógica do diferencial eletrônico. Executa os cálculos de cinemática, processa o sinal do servo (que representa a direção) e gera os sinais PWM para a ponte H.

**Ponte H de dois canais para motor DC (L298N ou equivalente):** Módulo de acionamento responsável por controlar a velocidade e o sentido de giro dos dois motores DC independentes. A ponte H recebe os sinais PWM do ESP32 e entrega a corrente necessária para os motores, funcionando como a interface de potência entre o microcontrolador e os atuadores. A escolha de um módulo com dois canais independentes é essencial para o conceito do diferencial, pois cada canal controla uma roda separadamente.

**2 motores DC:** Representam as rodas motrizes do carrinho. Cada motor é controlado independentemente pela ponte H, permitindo que o sistema aplique velocidades diferentes nos dois lados do eixo durante as curvas, simulando exatamente o comportamento do diferencial eletrônico.

**1 servo motor de 90 graus:** Representa o sistema de direção do veículo. O ângulo do servo é o parâmetro de entrada principal do algoritmo de diferencial — a partir dele, o ESP32 calcula qual deve ser a relação de velocidades entre os motores internos e externos à curva. O uso de um servo de 90 graus (±45° em cada direção a partir do centro) é adequado para representar o esterçamento de um veículo de pequeno porte.

**3 baterias de íon-lítio 18650, 3,7V:** Fonte de energia de todo o sistema. As células de íon-lítio foram escolhidas pela alta densidade energética, pela tensão nominal que se adapta bem a reguladores lineares e pela disponibilidade. A configuração em série das três células resulta em uma tensão nominal de **11,1V** (e até aproximadamente 12,6V quando completamente carregadas), fornecendo tensão suficiente para alimentar os motores DC através da ponte H diretamente, com boa reserva de potência.

**Chassi kit 4WD:** Chassi padronizado de quatro rodas utilizado como estrutura física para a montagem de todos os componentes. Fornece os pontos de fixação para os motores, a plataforma para o ESP32 e a ponte H, e a estrutura mecânica para o servo de direção. O uso de um kit comercial acelera o desenvolvimento e permite que a equipe foque no sistema de controle em vez de fabricar peças mecânicas.

**Protoboard e jumpers:** Componentes de suporte para a montagem experimental, permitindo conexões rápidas e modificáveis durante a fase de testes. Essencial para a abordagem iterativa de desenvolvimento adotada pela equipe.

---

## 6. Divisão de Responsabilidades

Com o escopo e os componentes definidos, a equipe formalizou a divisão de trabalho de acordo com as habilidades e disponibilidade de cada integrante.

**Lucas** ficou responsável pelo desenvolvimento do firmware, ou seja, todo o código que será executado no ESP32. Isso inclui a lógica do algoritmo de diferencial eletrônico, as rotinas de leitura do servo motor (ângulo de esterçamento), o cálculo das velocidades relativas para cada roda, a geração dos sinais PWM para a ponte H, e o código de calibração dos atuadores. Lucas é também o responsável por documentar a lógica de controle e validar os resultados dos testes.

**Wagner, Misael e Matheus** ficaram responsáveis pela integração física dos componentes no chassi. Isso envolve decidir o posicionamento de cada componente no chassi de forma funcional e ergonômica, realizar o cabeamento elétrico, fixar mecanicamente os motores, o servo, a ponte H e as baterias, e garantir que a montagem seja robusta o suficiente para os testes práticos.

É importante registrar que, apesar dessa divisão, todas as decisões técnicas relevantes — especialmente aquelas relacionadas à lógica do diferencial, à escolha de componentes e à solução do problema de alimentação (descrito na seção seguinte) — foram discutidas e deliberadas em conjunto por todos os quatro integrantes. A divisão de responsabilidades reflete a execução, não o processo decisório.

---

## 7. Estado Atual do Desenvolvimento

### 7.1 Progresso na Montagem

Wagner, Misael e Matheus estão ativamente instalando os componentes no chassi. A etapa envolve não apenas a fixação física, mas também a definição do roteamento dos cabos para evitar interferências e garantir que o layout final seja funcional para manutenção e acesso durante os testes. A ponte H, os motores e o servo já têm posições definidas na estrutura, e o processo de cabeamento está em andamento.

### 7.2 Progresso no Firmware

Lucas está desenvolvendo o código do ESP32 de forma incremental, testando cada módulo individualmente antes de integrá-los ao sistema completo. Essa abordagem é deliberada: testar tudo de uma vez em um sistema embarcado dificulta o isolamento de problemas.

A etapa mais recente concluída no firmware foi o **código de calibração do servo motor**. Esse código tem como objetivo mapear a faixa de operação real do servo (os limites angulares físicos do mecanismo de direção do chassi) e determinar o valor central de posição neutra. Essa calibração é fundamental porque os valores nominais de um servo (geralmente 0°, 90° e 180° em termos de pulso PWM) raramente correspondem exatamente ao comportamento mecânico real após a instalação no chassi. Sem essa calibração, o algoritmo de diferencial não teria uma referência correta para o ângulo de esterçamento, comprometendo a precisão de todos os cálculos subsequentes.

### 7.3 Problema Identificado: Alimentação do Sistema

Durante a fase de planejamento da montagem elétrica, a equipe identificou um problema que não havia sido antecipado na fase de projeto inicial: **como alimentar corretamente o ESP32 a partir das três baterias de íon-lítio em série**.

O raciocínio inicial era simples — conectar as baterias à ponte H para alimentar os motores, o que é direto já que a ponte H suporta a tensão de entrada. O problema surge quando se considera o ESP32: o módulo de desenvolvimento opera com uma tensão de entrada máxima de **5V no pino VIN** (com regulador interno para 3,3V) ou **3,3V diretamente no pino 3V3**. A tensão nominal das três baterias em série é de **11,1V**, e a tensão de plena carga pode atingir **12,6V**. Aplicar essa tensão diretamente no ESP32 o destruiria instantaneamente.

O servo motor apresenta o mesmo problema, com a necessidade de ser alimentado a 5V.

Esse impasse técnico foi identificado em uma das últimas reuniões e gerou uma discussão sobre as possíveis soluções, que são detalhadas a seguir.

---

## 8. Análise das Opções de Alimentação e Solução Adotada

### 8.1 Opções Consideradas

A equipe considerou algumas abordagens para resolver o problema de alimentação:

**Reguladores de tensão chaveados (step-down / buck converter):** São módulos como o MP1584 ou XL4016 que convertem tensões mais altas em tensões menores com alta eficiência (tipicamente 85–95%). A grande vantagem é que dissipam muito menos calor do que reguladores lineares. A desvantagem para o contexto imediato da equipe foi a disponibilidade: esses módulos não estavam imediatamente acessíveis para os testes iniciais.

**Reguladores lineares (LDO):** Convertem a tensão de entrada em uma tensão de saída menor, dissipando a diferença como calor. São menos eficientes que os chaveados, mas são simples, robustos, bem documentados e a equipe tinha componentes disponíveis em mãos.

### 8.2 Solução Temporária Adotada: LM317 + LM350T

A equipe optou por utilizar reguladores lineares como solução de curto prazo para viabilizar os primeiros testes do firmware e da integração. A ideia é conseguir verificar se a lógica do código e o comportamento dos motores estão corretos antes de investir tempo na solução definitiva de alimentação.

Os componentes encontrados disponíveis foram o **LM317** e o **LM350T**.

O **LM317** é um regulador de tensão ajustável capaz de fornecer tensões de saída entre 1,25V e 37V com corrente máxima de saída de **1,5A**. Configurando-se o divisor resistivo externo (R1 e R2) adequadamente, é possível obter uma saída de 5V estável a partir dos 11,1V das baterias. A corrente máxima de 1,5A é suficiente para alimentar o ESP32, que em operação normal (com Wi-Fi ativo) consome entre 80mA e 500mA, com picos que raramente ultrapassam 800mA e que em curtos intervalos podem ser absorvidos pelos capacitores de desacoplamento.

O **LM350T** é essencialmente uma versão aprimorada do LM317 com capacidade de corrente máxima de **3A**. A decisão da equipe foi utilizar o LM350T para alimentar o **servo motor**, já que servos sob carga podem demandar correntes entre 500mA e 2A dependendo do torque aplicado. Usar o LM317 (1,5A) para o servo representaria um risco de sobrecorrente e possível destruição do regulador durante manobras mais agressivas do mecanismo de direção.

A configuração final da solução de alimentação temporária ficou definida como:

- **Baterias (11,1V)** → Ponte H diretamente (alimentação dos motores DC)
- **Baterias (11,1V)** → **LM317** configurado para 5V → ESP32 (VIN)
- **Baterias (11,1V)** → **LM350T** configurado para 5V → Servo motor

Essa separação dos reguladores garante que picos de corrente do servo não afetem a alimentação do ESP32, que é mais sensível a flutuações de tensão.

> **Nota importante registrada pela equipe:** Esta é uma solução de conveniência para a fase de testes iniciais, **não** a solução definitiva de alimentação. Os reguladores lineares irão dissipar como calor a diferença de tensão: com entrada de 11,1V e saída de 5V, cada regulador dissipa aproximadamente **6,1W por ampere de corrente fornecida**. Em uso contínuo e com correntes elevadas, os reguladores precisarão de dissipadores de calor adequados para não entrar em proteção térmica. A solução definitiva deverá utilizar conversores buck de alta eficiência, o que será discutido e implementado na próxima etapa do projeto.

---

## 9. Próximas Atividades Planejadas

### 9.1 Curto Prazo — Validação Funcional do Sistema

A etapa imediata é finalizar o circuito com os reguladores de tensão (LM317 e LM350T) e verificar se o sistema completo opera corretamente. Os objetivos específicos dessa fase são:

- Confirmar que o ESP32 inicializa e opera normalmente com a alimentação fornecida pelo LM317;
- Confirmar que o servo motor responde aos comandos do ESP32 com a alimentação fornecida pelo LM350T;
- Executar o código de calibração do servo e registrar os valores de offset e limites angulares para o chassi específico utilizado;
- Executar os primeiros testes do algoritmo de controle dos motores DC via ponte H, verificando se os sinais PWM gerados pelo ESP32 resultam nos comportamentos esperados (aceleração, frenagem, controle de velocidade diferencial).

### 9.2 Médio Prazo — Implementação do Algoritmo de Diferencial

Com o hardware validado, a próxima grande etapa é a implementação e teste do algoritmo central do projeto:

- Implementar a lógica cinemática do diferencial eletrônico no firmware, relacionando o ângulo de esterçamento do servo à relação de velocidades dos dois motores;
- Realizar testes em bancada (carrinho suspenso) para verificar a relação de rotações entre os motores em diferentes ângulos de esterçamento;
- Realizar testes dinâmicos com o carrinho se movendo em trajetórias circulares e em slalom para avaliar o comportamento real do sistema;
- Comparar o comportamento observado com os valores teóricos calculados pela cinemática.

### 9.3 Longo Prazo — Refinamento e Documentação

- Discutir e implementar a solução definitiva de alimentação (conversores buck);
- Avaliar a inclusão de sensores de velocidade nas rodas (encoders) para implementar controle em malha fechada, aumentando a precisão do diferencial;
- Documentar todos os resultados de forma estruturada para subsidiar a elaboração do relatório técnico final, do banner científico e da apresentação em eventos;
- Extrair lições aprendidas sobre dimensionamento de componentes, lógica de controle e estratégias de alimentação para subsidiar a implementação no protótipo real do Projeto OHMEGA.

---

## 10. Reflexões e Pontos em Aberto

A equipe identificou algumas questões que ainda precisam ser resolvidas e que merecem investigação adicional nas próximas reuniões:

**Solução definitiva de alimentação:** O uso de reguladores lineares é funcional para testes, mas inviável para operação prolongada por conta da dissipação de calor. A transição para conversores buck é necessária e precisa ser planejada com tempo suficiente para aquisição dos componentes adequados.

**Controle em malha aberta vs. malha fechada:** O algoritmo atual de diferencial eletrônico opera em malha aberta — ou seja, calcula as velocidades desejadas e envia os sinais PWM correspondentes, mas não verifica se as velocidades reais dos motores estão correspondendo ao esperado. Para uma simulação mais fidedigna do comportamento de um veículo real, seria necessário adicionar encoders ou sensores de efeito Hall nas rodas para implementar controle em malha fechada com PID. Essa é uma melhoria identificada que pode ser implementada dependendo dos recursos e tempo disponíveis.

**Escalabilidade para o protótipo real:** Os parâmetros levantados neste projeto (relações de velocidade, tempo de resposta do sistema, comportamento em curva) deverão ser analisados criticamente para avaliar o que pode ser diretamente escalado para o veículo do OHMEGA e o que precisará de ajustes em função das diferenças de massa, inércia e potência do motor real.

---

*Documento elaborado com base nas discussões e atividades do subgrupo de simulação do Projeto OHMEGA. Este registro deve ser atualizado continuamente conforme o projeto evolui, servindo como base para a elaboração do relatório técnico final.*

*Última atualização: Abril de 2026*
