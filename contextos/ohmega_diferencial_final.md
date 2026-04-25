# Projeto OHMEGA — Diferencial Eletrônico em Veículo Elétrico de Pequena Escala
## Registro de Atividades e Progresso Técnico

> **Equipe de Simulação e Implementação**  
> Lucas (Software e Lógica de Controle) · Wagner · Misael · Matheus (Integração e Montagem)  
> Projeto vinculado à FAET/DENE — Universidade Federal de Mato Grosso (UFMT)

---

## 1. Contextualização do Projeto

O Projeto OHMEGA é uma equipe de engenharia estudantil da FAET/DENE da UFMT dedicada ao desenvolvimento de protótipos de veículos elétricos. Dentro dessa estrutura, o subgrupo responsável por este registro foi designado para abordar um dos desafios centrais de qualquer veículo elétrico com tração em múltiplas rodas: o **diferencial eletrônico**.

A proposta deste subgrupo não é implementar o diferencial eletrônico diretamente no protótipo principal de imediato, mas sim construir uma bancada de simulação funcional em escala reduzida — utilizando um chassi de carrinho de controle remoto — para validar a lógica de controle, entender os parâmetros críticos do sistema e identificar os requisitos reais antes de escalar a solução para o veículo definitivo.

Este documento funciona como um **registro vivo de atividades**, capturando o raciocínio da equipe, as decisões técnicas, os problemas encontrados e as soluções adotadas ao longo de todo o desenvolvimento — do planejamento inicial até a conclusão e validação do projeto.

---

## 2. Fundamentação Técnica — Diferencial Mecânico vs. Eletrônico

### 2.1 Diferencial Mecânico Tradicional

Em veículos convencionais com motor a combustão, o diferencial mecânico é um conjunto de engrenagens planetárias interposto entre o motor e as rodas motrizes. Sua função é permitir que as rodas de um mesmo eixo girem a velocidades angulares diferentes quando o veículo realiza curvas, compensando a diferença de raio de curvatura entre a roda interna e a externa.

Quando um veículo faz uma curva, a roda do lado externo percorre um arco maior do que a roda do lado interno. Se ambas as rodas fossem rigidamente acopladas ao mesmo eixo, uma delas necessariamente escorregaria, gerando perda de tração, desgaste irregular dos pneus e instabilidade direcional. O diferencial mecânico distribui o torque de forma passiva entre as duas rodas, absorvendo essa diferença cinemática por meio do movimento relativo das engrenagens internas.

A limitação fundamental do diferencial mecânico é que ele é um sistema **passivo e não controlável em tempo real**. Ele divide o torque igualmente entre as rodas em condições normais, e quando uma das rodas perde aderência, o torque é redirecionado para a roda com menor resistência — que é exatamente a que está patinando — comprometendo a tração.

### 2.2 Diferencial Eletrônico

O diferencial eletrônico substitui o conjunto mecânico de engrenagens por **algoritmos de controle**, utilizando motores elétricos independentes em cada roda para regular individualmente a velocidade e o torque aplicados. Em vez de uma distribuição passiva, o diferencial eletrônico calcula em tempo real qual deve ser a velocidade de cada roda com base no ângulo de esterçamento e na velocidade do veículo.

As vantagens sobre o diferencial mecânico incluem:

- **Ausência de partes móveis mecânicas** na transmissão, reduzindo manutenção e falhas
- **Controle preciso e individualizável** do torque em cada roda
- **Resposta ativa a condições de baixa aderência**, podendo reduzir o torque da roda que está patinando em milissegundos
- **Leveza e compacidade**, já que elimina completamente o conjunto de engrenagens

---

## 3. A Lógica do Diferencial — Geometria de Ackermann

Esta seção detalha o raciocínio matemático que está no coração do projeto: como o código decide a velocidade de cada roda durante uma curva.

### 3.1 O Problema Geométrico

Imagine o carro visto de cima fazendo uma curva. Todas as rodas giram em torno de um mesmo ponto invisível no chão — chamado de **Centro Instantâneo de Rotação (CIR)**. A roda de dentro da curva está mais perto desse ponto, então percorre um caminho menor. A de fora está mais longe, então percorre um caminho maior. Se as duas girassem na mesma velocidade, o carro arrastaria os pneus.

A pergunta que o código precisa responder a cada instante é: **"dado que o volante está virado X graus, quanto mais devagar a roda de dentro deve girar em relação à de fora?"**

### 3.2 Por que Escolhemos Ackermann

Pesquisamos duas abordagens principais:

**Abordagem simples (descartada):** somar e subtrair uma constante arbitrária da velocidade base conforme o ângulo.

```
V_esquerda = V_base + (ângulo × k)
V_direita  = V_base - (ângulo × k)
```

O problema dessa abordagem é que a constante `k` não tem significado físico — seria preciso calibrá-la "no olho" para cada chassi. Para ângulos maiores, o comportamento diverge do real.

**Ackermann (adotada):** usa as dimensões reais do chassi e trigonometria para calcular o raio exato da curva. A partir dele, calcula fatores proporcionais para cada roda.

Escolhemos Ackermann porque:
- Usa as **medidas reais** do nosso chassi (distância entre eixos e largura entre rodas)
- É baseada em **trigonometria** — não tem constante arbitrária
- É **escalável**: se trocar o chassi, basta mudar dois números e o cálculo continua correto
- Tem uma propriedade legal: a soma dos fatores é sempre 2, o que garante que a velocidade média das rodas é igual à velocidade desejada

### 3.3 Parâmetros Medidos no Chassi

Para aplicar as fórmulas, medimos dois valores diretamente no chassi do carrinho RC:

| Parâmetro | Símbolo | Valor | O que é |
|-----------|---------|-------|---------|
| Distância entre eixos | **L** | 0,15 m (15 cm) | Do eixo dianteiro ao traseiro |
| Largura entre rodas | **d** | 0,13 m (13 cm) | De centro a centro das rodas traseiras |

Esses valores estão definidos no código como constantes (`DIST_EIXOS` e `LARG_RODAS`).

### 3.4 O Cálculo Passo a Passo

O cálculo que o código executa a cada 50ms (20 vezes por segundo) segue estes passos:

#### Passo 1 — Verificar se está em Linha Reta

Se o ângulo de esterçamento δ é menor que 0,5°, o código considera como reta e não faz cálculo nenhum — as duas rodas giram na mesma velocidade. Isso evita um problema matemático: quando δ → 0°, a tangente tende a zero, e a divisão `L / tan(δ)` tenderia a infinito.

```
Se |δ| < 0,5°:
    fator_esquerda = 1,0
    fator_direita  = 1,0
    → ambas as rodas giram igual
```

#### Passo 2 — Converter Graus para Radianos

As funções trigonométricas do C trabalham em radianos, não em graus. A conversão é direta:

```
δ_rad = δ_graus × π / 180
```

**Exemplo:** se o volante está virado a 20°:
```
δ_rad = 20 × 3,14159 / 180 = 0,3491 rad
```

#### Passo 3 — Calcular o Raio da Curva (R)

Esta é a fórmula central. A partir do ângulo de esterçamento e da distância entre eixos, descobrimos o raio da curva que o carro está fazendo:

```
        L
R = ─────────
    tan(|δ|)
```

**De onde vem essa fórmula?** Se você desenhar o carro visto de cima durante uma curva, ele forma um triângulo retângulo entre o eixo traseiro, o CIR, e a projeção do eixo dianteiro. Nesse triângulo:
- O cateto oposto ao ângulo δ é a distância entre eixos (L)
- O cateto adjacente é o raio da curva (R)
- A tangente do ângulo é cateto oposto / cateto adjacente = L / R
- Reorganizando: R = L / tan(δ)

**Continuando o exemplo (δ = 20°):**
```
R = 0,15 / tan(0,3491)
R = 0,15 / 0,3640
R = 0,4121 m  (≈ 41 cm)
```

O carro está fazendo uma curva com raio de ~41 cm.

#### Passo 4 — Calcular os Fatores de Velocidade

Agora vem a sacada: a roda de dentro está a uma distância `R - d/2` do centro da curva, e a de fora está a `R + d/2`. Como as duas giram com a mesma velocidade angular (o carro é um corpo rígido), a velocidade linear de cada roda é proporcional ao raio que ela está percorrendo.

```
                R - d/2                     R + d/2
F_interno = ───────────       F_externo = ───────────
                 R                            R
```

- **F_interno** → sempre menor que 1 → roda fica mais lenta
- **F_externo** → sempre maior que 1 → roda fica mais rápida
- **F_int + F_ext = 2** (sempre! a velocidade média se mantém)

**Continuando o exemplo (R = 0,4121 m, d = 0,13 m):**
```
F_int = (0,4121 - 0,065) / 0,4121 = 0,3471 / 0,4121 = 0,8422
F_ext = (0,4121 + 0,065) / 0,4121 = 0,4771 / 0,4121 = 1,1578

Verificação: 0,8422 + 1,1578 = 2,0000 ✓
```

A roda de dentro gira a **84,2%** da velocidade base. A de fora gira a **115,8%**.

#### Passo 5 — Atribuir os Fatores às Rodas

Qual roda é a "de dentro" e qual é a "de fora" depende da direção da curva:

| Direção | Roda Esquerda | Roda Direita |
|---------|---------------|--------------|
| Curva à **direita** (δ > 0) | F_externo (mais rápida) | F_interno (mais lenta) |
| Curva à **esquerda** (δ < 0) | F_interno (mais lenta) | F_externo (mais rápida) |
| **Reta** (δ ≈ 0) | 1,0 | 1,0 |

#### Passo 6 — Calcular a Velocidade Final de Cada Motor

```
V_esquerda = V_base × F_esquerda
V_direita  = V_base × F_direita
```

O resultado é limitado ao intervalo [-255, +255] (resolução de 8 bits do PWM).

**Exemplo completo (curva à direita, V_base = 200, δ = 20°):**
```
V_esquerda = 200 × 1,1578 = 231  (roda de fora — mais rápida)
V_direita  = 200 × 0,8422 = 168  (roda de dentro — mais lenta)

Diferença: 231 - 168 = 63 unidades de PWM
```

Essa diferença de 63 é o que faz o carro virar suavemente sem arrastar pneu.

### 3.5 Resumo das Fórmulas

| Fórmula | Expressão | O que faz |
|---------|-----------|-----------|
| Conversão angular | δ_rad = δ × π / 180 | Graus → radianos |
| Raio da curva | R = L / tan(\|δ\|) | Descobre o raio do arco |
| Fator interno | F_int = (R − d/2) / R | Multiplicador da roda lenta (< 1) |
| Fator externo | F_ext = (R + d/2) / R | Multiplicador da roda rápida (> 1) |
| Velocidade final | V = V_base × F | Cada roda recebe seu fator |

---

## 4. Primeira Reunião de Alinhamento — Definição de Escopo

Na primeira semana de atividades formais do subgrupo, os quatro integrantes se reuniram para discutir a abordagem. A conversa girou inicialmente em torno da plataforma de controle. O Arduino UNO era o candidato natural, mas ao aprofundar a discussão sobre os requisitos — cálculo de velocidades em tempo real, múltiplos sinais PWM, controle do atuador de direção e comunicação Wi-Fi — ficou evidente que o Arduino UNO apresentaria limitações significativas.

A equipe pesquisou e concluiu que o **ESP32** era a alternativa adequada.

---

## 5. Justificativa Técnica — Por que ESP32

A decisão foi por necessidade técnica, não por preferência. O Arduino UNO (ATmega328P, 16 MHz, 1 núcleo, 2 KB de RAM, 6 pinos PWM) simplesmente não teria capacidade para rodar o algoritmo de diferencial enquanto gerencia Wi-Fi, WebSocket e PWM simultâneos.

O ESP32 oferece:
- **Processador dual-core Xtensa LX6 a 240 MHz** (~15× mais rápido)
- **520 KB de RAM** (~260× mais memória)
- **PWM em qualquer pino digital** via módulo LEDC
- **Wi-Fi e Bluetooth integrados** — sem módulos extras
- **Resolução PWM de até 16 bits** para controle suave de velocidade

A decisão foi unânime: **o ESP32 é a plataforma correta para este projeto**.

---

## 6. Componentes Utilizados — Versão Final

A lista de componentes foi evoluindo ao longo do projeto conforme problemas foram identificados e resolvidos. A configuração **final** que levou ao funcionamento completo:

| Componente | Modelo | Função |
|------------|--------|--------|
| Microcontrolador | ESP32 Dev Module | Processamento, cálculos e Wi-Fi |
| Ponte H | L298N (2 canais) | Acionamento dos 2 motores DC traseiros |
| Motor de passo | 28BYJ-48 + ULN2003 | Controle da direção (substituiu o servo) |
| Motores DC | 2× com caixa de redução | Tração independente das rodas traseiras |
| Regulador de tensão | LM350T | Conversão 12V → 5V para ESP32 e motor de passo |
| Baterias | 3× Li-ion 18650 em série | Alimentação (~11,1V a 12,6V) |
| Chassi | Carrinho de controle remoto | Estrutura mecânica (substituiu o kit 4WD) |
| LEDs indicadores | 4× (2 verdes + 2 vermelhos) | Sinalização visual de curva e ré |

---

## 7. Divisão de Responsabilidades

**Lucas** ficou responsável pelo firmware completo do ESP32: algoritmo de Ackermann, controle dos motores, interface web, comunicação WebSocket e documentação da lógica de controle.

**Wagner, Misael e Matheus** ficaram responsáveis pela integração física: posicionamento dos componentes no chassi, cabeamento elétrico, fixação mecânica e montagem geral.

Todas as decisões técnicas relevantes — lógica do diferencial, escolha de componentes, solução de alimentação, troca de chassi — foram discutidas e deliberadas em conjunto pelos quatro integrantes.

---

## 8. Evolução do Projeto — Problemas e Soluções

### 8.1 Problema: Alimentação do ESP32

As 3 baterias Li-ion em série entregam ~11,1V. O ESP32 aceita no máximo 5V no pino VIN. Aplicar 11,1V diretamente o destruiria.

**Primeira tentativa:** usar LM317 (regulador ajustável, até 1,5A) para o ESP32 e LM350T (até 3A) para o servo motor, em reguladores separados para isolar os picos de corrente do servo.

**Solução final:** após a troca do servo pelo motor de passo (seção 8.2), simplificamos: apenas o **LM350T** configurado para 5V, alimentando tanto o ESP32 quanto o motor de passo. O LM350T aguenta até 3A, o que é mais que suficiente para os dois juntos. As 12V das baterias vão direto para a ponte H L298N que alimenta os motores DC.

Configuração final da alimentação:
```
Baterias (≈12V) ──┬──→ L298N (direto) ──→ Motores DC
                  └──→ LM350T ──→ 5V ──→ ESP32 + Motor de passo
```

### 8.2 Problema: Servo Motor Dando Interferência

O servo motor original (SG90/MG996R) foi a primeira escolha para controlar a direção, mas apresentou problemas sérios na prática:
- **Interferência elétrica**: o sinal PWM do servo causava instabilidade no ESP32
- **Imprecisão mecânica**: os valores nominais de ângulo (0° a 180°) não correspondiam ao comportamento real após instalação
- **Picos de corrente**: ao se mover sob carga, o servo gerava picos que afetavam o restante do circuito

**Solução:** trocamos por um **motor de passo 28BYJ-48** com driver **ULN2003**. Vantagens:
- **Sem interferência**: o ULN2003 é um simples array de transistores Darlington, não gera ruído PWM
- **Precisão muito maior**: o 28BYJ-48 tem 4096 passos por volta em half-step — posicionamento extremamente preciso
- **Controle não-bloqueante**: implementamos o controle passo-a-passo no firmware de forma que ele nunca trava o loop principal (dá um passo por vez a cada chamada, sem `delay()`)
- **Economia de energia**: após chegar na posição, o código desliga as bobinas — a redução interna de 64:1 do motor mantém a posição mecanicamente

No código, o ângulo de direção (-30° a +30°) é mapeado para uma faixa de ±300 passos a partir do centro, e o motor vai se movendo um passo por vez até chegar na posição alvo.

### 8.3 Problema: Chassi Genérico Sem Estrutura

O chassi kit 4WD original era uma plataforma genérica de acrílico que não tinha mecanismo de direção integrado. A equipe teria que improvisar toda a mecânica do volante, o que se mostrou complexo e instável.

**Solução:** adotamos o **chassi de um carrinho de controle remoto** que já tinha:
- Estrutura muito mais robusta
- **Mecanismo de direção pronto** (rack and pinion ou equivalente nas rodas dianteiras)
- Pontos de fixação adequados para os componentes
- Facilidade para controlar — o mecanismo do volante já existia, bastou acoplar o motor de passo

Isso eliminou várias dificuldades mecânicas de uma vez e permitiu focar no que realmente importava: o controle eletrônico.

---

## 9. Arquitetura Final do Sistema

### 9.1 Visão Geral

```
┌────────────┐    WiFi     ┌──────────┐    GPIOs    ┌───────────────────┐
│ Celular ou │◄──────────►│  ESP32   │────────────►│  L298N (Ponte H)  │──► 2× Motores DC
│ Notebook   │  WebSocket  │(servidor)│             │                   │
└────────────┘             │          │────────────►│  ULN2003 (Driver) │──► Motor de Passo
                           └──────────┘             └───────────────────┘
```

1. O **ESP32** cria uma rede Wi-Fi própria ("DiferencialEletronico") — não precisa de roteador
2. O **usuário** conecta e acessa a interface web no navegador
3. A **interface web** captura teclas (WASD ou setas) e envia via **WebSocket**
4. O **ESP32** processa os comandos, calcula o diferencial e controla os motores
5. A cada 100ms, o ESP32 envia telemetria de volta para o dashboard mostrar em tempo real

### 9.2 Por que WebSocket

O HTTP normal (GET/POST) exigiria uma nova requisição para cada comando, com overhead de cabeçalhos e tempo de conexão. Para controle em tempo real, isso seria lento demais. O WebSocket mantém uma conexão aberta e bidirecional — o envio de comandos é praticamente instantâneo.

### 9.3 Interface Web — Dashboard

A interface (servida diretamente pelo ESP32 como HTML) mostra em tempo real:
- Visualização SVG do carro com rodas girando conforme o ângulo
- Barras de velocidade de cada motor (com cores para frente/ré)
- O cálculo passo-a-passo do diferencial com os valores atuais
- Gauge semicircular do ângulo de esterçamento
- Sistema de 5 marchas, controle de inércia e trava de direção

### 9.4 Fluxo de Processamento

O loop principal executa a cada 50ms (20 Hz):
```
1. Receber comandos do WebSocket (teclas)
        ↓
2. Processar teclas → aceleração/desaceleração gradual
        ↓
3. Calcular diferencial de Ackermann (a cada ciclo)
        ↓
4. Enviar PWM pros motores DC + atualizar posição do motor de passo
        ↓
5. Atualizar LEDs indicadores
        ↓
6. A cada 100ms: enviar telemetria pro dashboard
```

O motor de passo é atualizado a cada iteração do loop (não a cada 50ms), um passo por vez, com delay mínimo de 1ms entre passos. Isso garante movimento suave sem bloquear o restante do sistema.

---

## 10. Resultado Final — Validação e Testes

### 10.1 O Projeto Funciona

Após resolver todos os problemas descritos nas seções anteriores, o sistema foi **validado com sucesso**. O carro anda, faz curvas, e o diferencial atua corretamente — a roda de dentro desacelera e a de fora acelera de forma proporcional ao ângulo de esterçamento, exatamente como previsto pela geometria de Ackermann.

### 10.2 O que Foi Comprovado na Prática

- O **algoritmo de Ackermann funciona**: a diferença de velocidade entre as rodas é visível e proporcional ao ângulo, e o carro faz curvas suaves sem arrastar pneus
- A **troca do servo pelo motor de passo** eliminou a interferência e deu precisão muito maior à direção
- A **migração para o chassi RC** resolveu os problemas estruturais e de mecanismo de direção
- A **alimentação via LM350T** se mostrou estável — o regulador entrega os 5V contínuos que o ESP32 precisa
- A **ponte H L298N alimentada diretamente com 12V** dá potência suficiente para os motores DC
- A **interface web via WebSocket** é responsiva o suficiente para controle em tempo real

### 10.3 Configuração Final que Funciona

| Componente | Alimentação | Observação |
|------------|-------------|------------|
| Motores DC (via L298N) | 12V direto das baterias | Potência total |
| ESP32 | 5V via LM350T | Estável e sem quedas |
| Motor de passo 28BYJ-48 | 5V via LM350T | Compartilha o regulador com o ESP32 |

---

## 11. Lições Aprendidas

### O que deu certo desde o início
- A escolha do ESP32 como plataforma
- A geometria de Ackermann como base matemática
- A comunicação via WebSocket
- O desenvolvimento incremental do firmware (testar cada módulo separado antes de integrar)

### O que precisou ser mudado no caminho
- **Servo motor → motor de passo**: a interferência elétrica do servo era imprevisível e nos tomou tempo até identificar como causa raiz
- **Chassi genérico → chassi RC**: tentar improvisar mecanismo de direção em um chassi sem previsão para isso foi mais trabalho que benefício
- **Dois reguladores separados → um LM350T**: simplificar o circuito de alimentação reduziu pontos de falha

### Lições para projetos futuros
- Sempre testar a alimentação sob carga real antes de montar tudo — interferências entre atuadores e microcontrolador são difíceis de diagnosticar depois
- Motor de passo com driver dedicado (ULN2003) é uma alternativa robusta e barata ao servo em sistemas embarcados
- Chassis prontos com mecanismo de direção integrado economizam mais tempo do que parece
- Controle não-bloqueante é essencial: nunca usar `delay()` em sistemas que precisam manter comunicação ativa

---

## 12. Trabalhos Futuros

Melhorias que podem ser implementadas em uma próxima versão:

- **Encoders nos motores**: adicionar sensores de velocidade real nas rodas para controle em malha fechada (PID), comparando a velocidade comandada com a real
- **Sensores inerciais (IMU)**: usar acelerômetro/giroscópio para correção de trajetória e detecção de derrapagem
- **Conversores buck**: trocar o LM350T (regulador linear, desperdiça energia como calor) por um conversor chaveado mais eficiente
- **Escalabilidade**: aplicar os mesmos algoritmos e parâmetros no protótipo real do veículo OHMEGA, ajustando L e d para as dimensões do chassi real

---

*Documento elaborado com base nas discussões e atividades do subgrupo de simulação do Projeto OHMEGA. Este registro cobre desde o planejamento inicial até a conclusão e validação do projeto.*

*Última atualização: Abril de 2026 — Projeto concluído e validado com sucesso.*
