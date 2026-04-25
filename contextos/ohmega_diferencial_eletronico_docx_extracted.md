__PROJETO OHMEGA__

Diferencial Eletr├┤nico em Ve├¡culo El├®trico de Pequena Escala

__Registro de Atividades e Progresso T├®cnico__

Equipe: Lucas ┬À Wagner ┬À Misael ┬À Matheus

FAET/DENE ÔÇö Universidade Federal de Mato Grosso \(UFMT\)

Abril de 2026

# 1\. Contextualiza├º├úo do Projeto

O nosso subgrupo ficou respons├ível por abordar um dos problemas mais cl├íssicos de qualquer ve├¡culo com mais de uma roda motriz: o __diferencial__\.

A ideia n├úo foi jogar o diferencial eletr├┤nico diretamente no prot├│tipo principal de primeira\. Em vez disso, a equipe construiu uma bancada de simula├º├úo em escala menor ÔÇö um chassi de carrinho de controle remoto ÔÇö para testar a l├│gica de controle, entender os par├ómetros cr├¡ticos e descobrir os problemas reais antes de escalar para o ve├¡culo definitivo\.

Este documento registra tudo: o racioc├¡nio por tr├ís das decis├Áes, os problemas que apareceram no meio do caminho, as solu├º├Áes adotadas e os resultados obtidos\. Serve tanto como hist├│rico do projeto quanto como material t├®cnico de refer├¬ncia\.

# 2\. Diferencial Mec├ónico vs\. Eletr├┤nico

## 2\.1 Por que o Diferencial Existe

Quando um carro faz uma curva, as rodas do lado de fora percorrem um arco maior do que as do lado de dentro\. Se as duas rodas traseiras estivessem rigidamente presas no mesmo eixo, uma delas teria que arrastar no ch├úo para acompanhar a outra ÔÇö causando perda de tra├º├úo, desgaste irregular dos pneus e dificuldade de manobra\.

O diferencial resolve esse problema distribuindo o movimento entre as rodas de forma que cada uma possa girar na velocidade certa para o arco que est├í percorrendo\.

## 2\.2 Diferencial Mec├ónico Tradicional

O diferencial mec├ónico convencional resolve o problema com um conjunto de __engrenagens planet├írias__ interposto entre o motor e as rodas\. Funciona de forma completamente passiva ÔÇö sem eletr├┤nica, sem software\. A distribui├º├úo de torque acontece por geometria\.

O problema ├® que ele ├® passivo demais\. Em condi├º├Áes normais, divide o torque igualmente entre as rodas\. Mas quando uma roda perde ader├¬ncia \(patina\), o torque ├® redirecionado justamente para ela ÔÇö que ├® a que est├í patinando ÔÇö comprometendo a tra├º├úo\. Al├®m disso, ├® um conjunto mec├ónico com v├írias pe├ºas m├│veis, o que implica manuten├º├úo, peso e possibilidade de falha\.

## 2\.3 Diferencial Eletr├┤nico

O diferencial eletr├┤nico substitui as engrenagens por __algoritmos de controle__\. Cada roda tem seu pr├│prio motor el├®trico, e um microcontrolador calcula em tempo real qual deve ser a velocidade de cada uma com base no ├óngulo de ester├ºamento e na velocidade do ve├¡culo\.

As vantagens s├úo claras:

- __Sem pe├ºas m├│veis mec├ónicas__ na transmiss├úo ÔÇö menos manuten├º├úo, menos falhas
- __Controle individual__ do torque em cada roda
- __Resposta em milissegundos__ a condi├º├Áes de baixa ader├¬ncia
- __Mais leve e compacto__ ÔÇö elimina o conjunto de engrenagens

__Limita├º├úo importante do nosso prot├│tipo: __nossa implementa├º├úo atual ├® em __malha aberta__ ÔÇö n├úo h├í encoders para medir a velocidade real de cada roda\. O algoritmo calcula o que as rodas __deveriam__ fazer, mas n├úo verifica se elas est├úo obedecendo\. Para uma bancada de valida├º├úo da l├│gica, isso ├® aceit├ível; para o ve├¡culo final, a malha fechada com PID ├® essencial\.

# 3\. A L├│gica do Diferencial ÔÇö Geometria de Ackermann

## 3\.1 O Problema Geom├®trico

Imagine o carro visto de cima fazendo uma curva\. Todas as rodas giram em torno de um mesmo ponto no ch├úo ÔÇö o Centro Instant├óneo de Rota├º├úo \(CIR\)\. A roda de dentro est├í mais perto desse ponto, percorre um caminho menor\. A de fora est├í mais longe, percorre um caminho maior\. Se girassem igual, o carro arrastaria pneu\.

A pergunta que o c├│digo precisa responder a cada 50ms ├®: __"dado que o volante est├í virado ╬┤ graus, quanto mais devagar a roda de dentro deve girar em rela├º├úo ├á de fora?"__

## 3\.2 Por que Ackermann e n├úo uma F├│rmula Simples

Pesquisamos duas abordagens:

### Abordagem simples \(descartada\)

Somar e subtrair uma constante da velocidade base conforme o ├óngulo:

V\_esquerda = V\_base \+ \(├óngulo ├ù k\)

V\_direita  = V\_base \- \(├óngulo ├ù k\)

O problema: a constante k n├úo tem significado f├¡sico\. Para ├óngulos pequenos pode parecer OK, mas para ├óngulos maiores o comportamento diverge do real\. Se trocar o chassi, precisa calibrar k do zero\.

### Ackermann \(adotada\)

Usa as dimens├Áes reais do chassi e trigonometria para calcular o raio exato da curva, a partir do qual deriva os fatores de velocidade de cada roda\. Motivos da escolha:

- __Usa medidas reais__ do chassi ÔÇö sem constantes arbitr├írias
- __Escal├ível__: muda o chassi, muda s├│ dois n├║meros
- __Propriedade elegante__: F\_interno \+ F\_externo = 2 sempre \(a velocidade m├®dia se mant├®m\)

## 3\.3 Par├ómetros do Chassi

__Par├ómetro__

__S├¡mbolo__

__Valor__

__O que ├®__

Dist├óncia entre eixos

L

0,15 m \(15 cm\)

Eixo dianteiro ÔåÆ traseiro

Largura entre rodas

d

0,13 m \(13 cm\)

Centro a centro das rodas traseiras

## 3\.4 Deriva├º├úo Matem├ítica Completa

A l├│gica pode ser derivada a partir de um princ├¡pio simples de cinem├ítica circular: quando um corpo r├¡gido gira em torno de um ponto fixo, todos os seus pontos t├¬m a mesma velocidade angular ¤ë\. Portanto:

v\_interna = ¤ë ├ù \(R \- d/2\)

v\_externa = ¤ë ├ù \(R \+ d/2\)

Dividindo uma pela outra, o ¤ë cancela e ficamos com a raz├úo de velocidades:

v\_interna / v\_externa = \(R \- d/2\) / \(R \+ d/2\)

Essa ├® a ess├¬ncia do diferencial de Ackermann\. O ¤ë desaparece da conta ÔÇö a raz├úo entre as velocidades das rodas depende __s├│ da geometria da curva__, n├úo da velocidade absoluta\. Isso explica por que os fatores funcionam para qualquer velocidade base\.

## 3\.5 C├ílculo Passo a Passo \(Executado a Cada 50ms\)

### Passo 1 ÔÇö Verificar se est├í em linha reta

Se |╬┤| < 0,5┬░, considera linha reta: ambas as rodas giram igual\. Esse threshold existe para evitar divis├úo por zero ÔÇö quando ╬┤ ÔåÆ 0┬░, tan\(╬┤\) ÔåÆ 0 e L/tan\(╬┤\) ÔåÆ Ôê×\.

### Passo 2 ÔÇö Converter graus para radianos

╬┤\_rad = ╬┤\_graus ├ù ¤Ç / 180

Exemplo para ╬┤ = 20┬░:

╬┤\_rad = 20 ├ù 3,14159 / 180 = 0,3491 rad

### Passo 3 ÔÇö Calcular o raio de curvatura R

A f├│rmula vem da trigonometria b├ísica do diagrama do carro em curva visto de cima\. O eixo dianteiro, o CIR e a proje├º├úo do eixo traseiro formam um tri├óngulo ret├óngulo onde:

R = L / tan\(|╬┤|\)

Exemplo com ╬┤ = 20┬░ e L = 0,15 m:

R = 0,15 / tan\(20┬░\) = 0,15 / 0,3640 = 0,4121 m  \(~41 cm\)

__Raios de curvatura em fun├º├úo do ├óngulo \(L = 0,15 m\):__

__├éngulo ╬┤__

__tan\(╬┤\)__

__Raio R__

__Interpreta├º├úo__

5┬░

0,0875

1,71 m

Curva muito suave

10┬░

0,1763

0,85 m

Curva leve

20┬░

0,3640

0,41 m

Curva moderada

30┬░

0,5774

0,26 m

Curva fechada \(m├íximo\)

├Ç medida que o ├óngulo aumenta, o raio cai r├ípido ÔÇö curvas fechadas exigem mais diferen├ºa entre as rodas\.

### Passo 4 ÔÇö Calcular os fatores de velocidade

F\_interno = \(R \- d/2\) / R = 1 \- d/\(2R\)

F\_externo = \(R \+ d/2\) / R = 1 \+ d/\(2R\)

Repare que F\_int \+ F\_ext = 2 sempre\. Isso ├® uma propriedade matem├ítica dessas f├│rmulas ÔÇö n├úo ├® coincid├¬ncia\.

Continuando com R = 0,4121 m e d = 0,13 m:

F\_interno = \(0,4121 \- 0,065\) / 0,4121 = 0,3471 / 0,4121 = 0,8422

F\_externo = \(0,4121 \+ 0,065\) / 0,4121 = 0,4771 / 0,4121 = 1,1578

Verifica├º├úo: 0,8422 \+ 1,1578 = 2,0000 Ô£ô

A roda de dentro gira a 84,2% da velocidade base\. A de fora a 115,8%\.

### Passo 5 ÔÇö Atribuir ├ás rodas conforme a dire├º├úo

__Dire├º├úo da curva__

__Roda Esquerda__

__Roda Direita__

Curva ├á direita \(╬┤ > 0\)

F\_externo \(mais r├ípida\)

F\_interno \(mais lenta\)

Curva ├á esquerda \(╬┤ < 0\)

F\_interno \(mais lenta\)

F\_externo \(mais r├ípida\)

Reta \(|╬┤| < 0,5┬░\)

1,0

1,0

### Passo 6 ÔÇö Calcular a velocidade final de cada motor

V\_esquerda = V\_base ├ù F\_esquerda

V\_direita  = V\_base ├ù F\_direita

Resultado limitado ao intervalo \[\-255, \+255\] \(8 bits de PWM\)\.

Exemplo completo ÔÇö curva ├á direita, V\_base = 200, ╬┤ = 20┬░:

V\_esquerda = 200 ├ù 1,1578 = 231  \(roda de fora ÔÇö mais r├ípida\)

V\_direita  = 200 ├ù 0,8422 = 168  \(roda de dentro ÔÇö mais lenta\)

Diferen├ºa:  231 \- 168 = 63 unidades de PWM

Essa diferen├ºa de 63 unidades de PWM ├® o que faz o carro virar suavemente\. Em termos percentuais, as rodas diferem em __15,8%__ ÔÇö o que ├® exatamente 2 ├ù \(d/2\) / R = d/R = 0,13/0,4121 Ôëê 0,316 distribu├¡do igualmente para cada lado\.

## 3\.6 Resumo das F├│rmulas

__F├│rmula__

__Express├úo__

__O que calcula__

Convers├úo angular

╬┤\_rad = ╬┤ ├ù ¤Ç / 180

Graus para radianos

Raio de curvatura

R = L / tan\(|╬┤|\)

Raio do arco percorrido

Fator interno

F\_int = \(R ÔêÆ d/2\) / R

Multiplicador da roda mais lenta \(< 1\)

Fator externo

F\_ext = \(R \+ d/2\) / R

Multiplicador da roda mais r├ípida \(> 1\)

Propriedade

F\_int \+ F\_ext = 2

A velocidade m├®dia se conserva

Velocidade final

V = V\_base ├ù F

PWM enviado para cada motor

# 4\. Decis├Áes de Plataforma

## 4\.1 Por que o ESP32 e n├úo Arduino UNO

Na primeira reuni├úo do subgrupo, o Arduino UNO surgiu como candidato natural ÔÇö ├® o que a maioria conhece\. Mas ao listar os requisitos do sistema ficou claro que ele n├úo daria conta:

__Requisito__

__Arduino UNO \(ATmega328P\)__

__ESP32 \(Xtensa LX6\)__

Clock

16 MHz, 1 n├║cleo

240 MHz, 2 n├║cleos \(~15├ù mais r├ípido\)

RAM

2 KB

520 KB \(~260├ù mais mem├│ria\)

PWM

6 pinos fixos

Qualquer pino digital \(LEDC\)

Wi\-Fi / BT

N├úo tem ÔÇö precisa de m├│dulo externo

Integrado ÔÇö sem m├│dulo extra

Resolu├º├úo PWM

8 bits

At├® 16 bits

M├║ltiplas tarefas

Imposs├¡vel nativo

Suportado \(RTOS\)

A decis├úo foi un├ónime: o ESP32 ├® a plataforma correta\. N├úo foi por prefer├¬ncia ÔÇö foi por necessidade t├®cnica\.

# 5\. Componentes ÔÇö Vers├úo Final

A lista de componentes evoluiu bastante ao longo do projeto\. O que est├í descrito aqui ├® a configura├º├úo final que funcionou\.

__Componente__

__Modelo__

__Fun├º├úo no sistema__

Microcontrolador

ESP32 Dev Module

Processamento, c├ílculos e Wi\-Fi

Ponte H

L298N \(2 canais\)

Acionamento dos 2 motores DC traseiros

Motor de passo

28BYJ\-48 \+ ULN2003

Controle da dire├º├úo \(substituiu servo\)

Motores DC

2├ù com caixa de redu├º├úo

Tra├º├úo independente das rodas traseiras

Regulador de tens├úo

LM350T

12V ÔåÆ 5V para ESP32 e motor de passo

Baterias

3├ù Li\-ion 18650 em s├®rie

Alimenta├º├úo \(~11,1V a 12,6V\)

Chassi

Carrinho de controle remoto

Estrutura mec├ónica \(substituiu kit 4WD\)

# 6\. Divis├úo de Responsabilidades

__Lucas__: firmware completo do ESP32 ÔÇö algoritmo de Ackermann, controle dos motores, interface web, comunica├º├úo WebSocket e documenta├º├úo da l├│gica de controle\.

__Wagner, Misael e Matheus__: integra├º├úo f├¡sica ÔÇö posicionamento dos componentes no chassi, cabeamento el├®trico, fixa├º├úo mec├ónica e montagem geral\.

Todas as decis├Áes t├®cnicas relevantes foram discutidas e deliberadas em conjunto pelos quatro integrantes\.

# 7\. Evolu├º├úo do Projeto ÔÇö Problemas e Solu├º├Áes

## 7\.1 Alimenta├º├úo do ESP32

As 3 c├®lulas Li\-ion em s├®rie entregam entre __11,1V \(descarregadas\)__ e __12,6V \(carregadas\)__\. O ESP32 aceita no m├íximo 5V no pino VIN ÔÇö aplicar 12V diretamente o destruiria\.

A primeira tentativa foi usar dois reguladores separados: LM317 \(at├® 1,5A\) para o ESP32 e LM350T \(at├® 3A\) para o servo\. A ideia era isolar os picos de corrente do servo do circuito do microcontrolador\.

Ap├│s a troca do servo pelo motor de passo \(descrita na pr├│xima se├º├úo\), a solu├º├úo foi simplificada: apenas o LM350T configurado para 5V, alimentando tanto o ESP32 quanto o motor de passo\.

__An├ílise de dissipa├º├úo de calor no LM350T:__

O LM350T ├® um regulador __linear__ ÔÇö a tens├úo excedente ├® dissipada como calor, n├úo convertida em trabalho ├║til\. A efici├¬ncia dele ├®:

╬À = Vout / Vin = 5V / 12V Ôëê 42%

Isso significa que 58% da pot├¬ncia vira calor\. Para estimar o pior caso:

I\_ESP32 Ôëê 240 mA  \(ESP32 em opera├º├úo com Wi\-Fi ativo\)

I\_stepper Ôëê 300 mA  \(28BYJ\-48 com bobinas energizadas\)

I\_total Ôëê 540 mA

P\_dissipada = \(Vin \- Vout\) ├ù I = \(12 \- 5\) ├ù 0,54 = 3,78 W

Quase __4W de calor__ no regulador ÔÇö um dissipador t├®rmico adequado ├® necess├írio em uso prolongado\. O LM350T suporta at├® 3A e tem prote├º├úo t├®rmica interna, mas sem dissipador vai entrar em shutdown t├®rmico rapidamente\.

__Para vers├Áes futuras:__ trocar por um conversor buck \(ex\. LM2596 ou MP1584\) que opera com ~90% de efici├¬ncia, dissipando apenas ~0,4W no mesmo cen├írio\.

## 7\.2 Servo Motor com Interfer├¬ncia ÔÇö Troca pelo Motor de Passo

O servo motor \(SG90\) era a escolha ├│bvia para a dire├º├úo, mas trouxe tr├¬s problemas s├®rios:

- __Interfer├¬ncia el├®trica:__ o sinal PWM do servo causava instabilidade no ESP32
- __Imprecis├úo mec├ónica:__ os ├óngulos nominais \(0┬░ a 180┬░\) n├úo correspondiam ao comportamento real ap├│s instala├º├úo
- __Picos de corrente:__ o servo gerava picos ao se mover sob carga que afetavam o restante do circuito

A solu├º├úo foi trocar pelo motor de passo 28BYJ\-48 com driver ULN2003:

- __Sem interfer├¬ncia:__ o ULN2003 ├® um array de transistores Darlington ÔÇö sem PWM, sem ru├¡do
- __Alta precis├úo:__ 4096 passos por volta em modo half\-step
- __Controle n├úo\-bloqueante:__ implementado dando um passo por chamada, nunca travar o loop
- __Economia de energia:__ as bobinas s├úo desligadas ap├│s atingir a posi├º├úo ÔÇö a redu├º├úo 64:1 segura mecanicamente

__C├ílculo da resolu├º├úo angular do motor de passo:__

Resolu├º├úo por passo = 360┬░ / 4096 passos = 0,0879┬░ por passo

O ├óngulo de dire├º├úo vai de \-30┬░ a \+30┬░ \(60┬░ de faixa total\), mapeado para ┬▒300 passos:

Faixa total = 600 passos para 60┬░

Resolu├º├úo efetiva = 60┬░ / 600 = 0,1┬░ por passo

Isso ├® uma precis├úo de dire├º├úo de __0,1┬░__ ÔÇö muito mais do que o servo original conseguia oferecer\. Para compara├º├úo, o SG90 tem resolu├º├úo t├¡pica de ~1┬░\.

## 7\.3 Chassi Gen├®rico Sem Mecanismo de Dire├º├úo

O kit 4WD original era uma plataforma de acr├¡lico sem nenhum mecanismo de dire├º├úo integrado\. A equipe teria que criar toda a mec├ónica do volante do zero, o que se mostrou mais complexo e inst├ível do que parecia\.

A solu├º├úo foi adotar o chassi de um carrinho de controle remoto que j├í vinha com:

- Estrutura robusta
- Mecanismo de dire├º├úo pronto \(rack and pinion nas rodas dianteiras\)
- Pontos de fixa├º├úo para componentes

Isso eliminou v├írias dificuldades mec├ónicas e permitiu focar no que realmente importava: o controle eletr├┤nico\.

# 8\. Arquitetura Final do Sistema

## 8\.1 Vis├úo Geral

O sistema inteiro roda sem depender de roteador ou internet ÔÇö o ESP32 cria sua pr├│pria rede Wi\-Fi:

ÔöîÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÉ   Wi\-Fi/WS   ÔöîÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÉ   GPIO   ÔöîÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÉ

Ôöé Celular ou  ÔöéÔùäÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔû║Ôöé  ESP32   ÔöéÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔû║Ôöé L298N \(Ponte H\)  ÔöéÔöÇÔöÇÔû║ 2├ù Motores 

Ôöé  Notebook   Ôöé              Ôöé\(servidor\)Ôöé          Ôöé                  Ôöé

ÔööÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÿ              Ôöé          ÔöéÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔû║Ôöé ULN2003 \(Driver\) ÔöéÔöÇÔöÇÔû║ Motor de Passo

                             ÔööÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÿ          ÔööÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÇÔöÿ

O fluxo de opera├º├úo:

- O ESP32 cria a rede 'DiferencialEletronico' ÔÇö sem roteador
- O usu├írio conecta e acessa a interface web no navegador
- A interface captura teclas \(WASD ou setas\) e envia via WebSocket
- O ESP32 processa os comandos e calcula o diferencial
- A cada 100ms, telemetria ├® enviada de volta para o dashboard

## 8\.2 Por que WebSocket e n├úo HTTP

O HTTP convencional \(GET/POST\) exige uma nova conex├úo TCP para cada comando ÔÇö com handshake, cabe├ºalhos, overhead\. Para controle em tempo real isso seria lento demais\. O WebSocket mant├®m uma conex├úo aberta e bidirecional ÔÇö envio e recebimento s├úo praticamente instant├óneos\.

## 8\.3 Diagrama de Alimenta├º├úo

Baterias \(~12V\) ÔöÇÔöÇÔö¼ÔöÇÔöÇÔåÆ L298N \(direto\) ÔöÇÔöÇÔåÆ Motores DC

			  Ôö¼ÔöÇÔöÇÔåÆ Motor de Passo

                  ÔööÔöÇÔöÇÔåÆ LM350T ÔöÇÔöÇÔåÆ 5V ÔöÇÔöÇÔåÆ ESP32 

A separa├º├úo ├® intencional: os motores DC e o motor de passo precisam de 12V para ter torque ÔÇö reduzir a tens├úo reduziria o desempenho\. O ESP32 recebem os 5V estabilizados pelo LM350T\.

## 8\.4 Loop Principal \(20 Hz / 50ms\)

__Passo__

__Opera├º├úo__

__Frequ├¬ncia__

1

Receber comandos do WebSocket

A cada itera├º├úo

2

Processar teclas ÔåÆ acelera├º├úo/desacelera├º├úo gradual

A cada itera├º├úo

3

Calcular diferencial de Ackermann

A cada itera├º├úo

4

Enviar PWM para motores DC

A cada itera├º├úo

5

Dar 1 passo no motor de passo \(non\-blocking\)

A cada itera├º├úo

6

Enviar telemetria para dashboard

A cada 100ms \(a cada 2 ciclos\)

__Por que 20 Hz?  __A escolha de 50ms por ciclo ├® um balan├ºo entre responsividade e carga de processamento\. Para controle de velocidade de motores DC em escala de modelo, 20 Hz ├® mais que suficiente ÔÇö a in├®rcia mec├ónica do sistema ├® muito mais lenta\. O dashboard recebe atualiza├º├úo a 10 Hz, tamb├®m adequado para visualiza├º├úo humana\.

# 9\. Resultados ÔÇö Valida├º├úo e Testes

## 9\.1 O Sistema Funciona

Ap├│s resolver os problemas descritos nas se├º├Áes anteriores, o sistema foi validado com sucesso\. O carro anda, faz curvas, e o diferencial atua corretamente ÔÇö a roda de dentro desacelera e a de fora acelera de forma proporcional ao ├óngulo de ester├ºamento, exatamente como previsto pela geometria de Ackermann\.

## 9\.2 O que foi Comprovado na Pr├ítica

__O que foi testado__

__Resultado__

Algoritmo de Ackermann

Funciona ÔÇö diferen├ºa de velocidade proporcional ao ├óngulo, curvas suaves sem arrastar pneu

Troca do servo pelo motor de passo

Eliminou interfer├¬ncia; precis├úo muito maior \(~0,1┬░ por passo\)

Migra├º├úo para chassi RC

Resolveu problemas estruturais e de mecanismo de dire├º├úo

Alimenta├º├úo via LM350T

Est├ível ÔÇö 5V cont├¡nuos para ESP32 e motor de passo

L298N com 12V direto

Pot├¬ncia suficiente para os motores DC

Interface WebSocket

Responsiva o suficiente para controle em tempo real

## 9\.3 Configura├º├úo Final Validada

__Componente__

__Tens├úo__

__Observa├º├úo__

Motores DC \(via L298N\)

12V direto das baterias

Pot├¬ncia m├íxima

ESP32

5V via LM350T

Est├ível, sem quedas

Motor de passo 28BYJ\-48

12V direto das baterias

Pot├¬ncia m├íxima

# 10\. Li├º├Áes Aprendidas

## O que funcionou desde o in├¡cio

- ESP32 como plataforma de controle
- Geometria de Ackermann como base matem├ítica
- Comunica├º├úo via WebSocket
- Desenvolvimento incremental do firmware ÔÇö testar cada m├│dulo separado antes de integrar

## O que precisou ser mudado no caminho

- __Servo motor ÔåÆ motor de passo:__ a interfer├¬ncia el├®trica era imprevis├¡vel e levou tempo para identificar como causa raiz
- __Chassi gen├®rico ÔåÆ chassi RC:__ improvisar mecanismo de dire├º├úo em chassi sem previs├úo para isso foi mais trabalho que benef├¡cio
- __Dois reguladores separados ÔåÆ um LM350T:__ simplificar o circuito reduziu pontos de falha

## Li├º├Áes para projetos futuros

- Sempre testar a alimenta├º├úo sob carga real antes de montar tudo ÔÇö interfer├¬ncias entre atuadores e microcontrolador s├úo dif├¡ceis de diagnosticar depois
- Motor de passo com driver dedicado ├® uma alternativa robusta e barata ao servo em sistemas embarcados
- Chassi prontos com mecanismo de dire├º├úo integrado economizam muito tempo
- Controle n├úo\-bloqueante ├® essencial: nunca usar delay\(\) em sistemas que precisam manter comunica├º├úo ativa

# 11\. Trabalhos Futuros

__Melhoria__

__Descri├º├úo__

__Impacto__

Encoders nas rodas

Adicionar sensores de velocidade para malha fechada com PID

Elimina o principal ponto cego do sistema atual

IMU \(girosc├│pio/aceler├┤metro\)

Corre├º├úo de trajet├│ria e detec├º├úo de derrapagem em tempo real

Robustez em situa├º├Áes de baixa ader├¬ncia

Conversor buck

Substituir LM350T linear por conversor chaveado \(~90% efici├¬ncia\)

Reduz calor dissipado de ~4W para ~0,4W

Escalar para o ve├¡culo real

Aplicar os algoritmos no prot├│tipo principal do OHMEGA

├ë o objetivo final do projeto

__Observa├º├úo cr├¡tica sobre a malha aberta:  __A limita├º├úo mais importante a resolver ├® a aus├¬ncia de encoders\. No estado atual, se um motor ficar parado por carga mec├ónica excessiva, o algoritmo continua mandando PWM como se estivesse girando ÔÇö sem detectar o problema\. Para o prot├│tipo de bancada isso ├® aceit├ível; para o ve├¡culo definitivo, a malha fechada com PID ├® n├úo\-negoci├ível\.

*Documento elaborado pela equipe de simula├º├úo do Projeto OHMEGA\.*

*├Ültima atualiza├º├úo: Abril de 2026 ÔÇö Projeto conclu├¡do e validado\.*

