# C4 Model - Views - List/Search Vessel Visits

	## Indice / Contents
- [C4 Model - Views](#c4-model---views)
    - [Introduction](#introduction)
    - [Nível 1](#nível-1)
        - [Vista Lógica](#vista-lógica)
        - [Vista de Processos](#vista-de-processos)
            - [System Sequence Diagram](#ssd---system-sequence-diagram)
            - [Data Flow Diagram](#dfd---data-flow-diagram)
        - [Vista de Cenários](#vista-de-cenários)
    - [Nível 2](#nível-2)
        - [Vista Lógica](#vista-lógica-1)
        - [Vista de Processos](#vista-de-processos-1)
            - [System Sequence Diagram](#ssd---system-sequence-diagram)
            - [Data Flow Diagram](#dfd---data-flow-diagram)
        - [Vista de Implementação](#vista-de-implementação)
        - [Vista de Lógica x Implementação](#vista-lógica-x-implementação)
        - [Vista Física](#vista-física)
    - [Nível 3](#nível-3)
        - [Vista Lógica](#vista-lógica-2)
        - [Vista de Processos](#vista-de-processos-1)
            - [System Sequence Diagram](#ssd---system-sequence-diagram)
            - [Data Flow Diagram](#dfd---data-flow-diagram)
        - [Vista de Implementação](#vista-de-implementação)

## Introduction
A arquitetura do **Port Management System** é documentada combinando os modelos **C4** e **4+1**, de forma a representar o sistema em diferentes níveis de detalhe e perspetivas complementares.

O modelo **4+1** [[Krutchen-1995]](References.md#Kruchten-1995) é usado para descrever o sistema a partir de cinco vistas, cada uma dirigida a um conjunto distinto de stakeholders (utilizadores, administradores, gestores de projeto e programadores):

- **Vista lógica:** descreve a estrutura funcional do sistema e os principais módulos de negócio;
- **Vista de processos:** representa o fluxo de dados e interações entre componentes em tempo de execução;
- **Vista de desenvolvimento:** mostra a organização do ‘software’ no ambiente de implementação;
- **Vista física:** define onde cada componente é executado (infraestrutura e deployment);
- **Vista de cenários:** ilustra casos de utilização reais que validam as restantes vistas.

Em complemento, o modelo **C4** [[Brown-2020]](References.md#Brown-2020) [[C4-2020]](References.md#C4-2020) é adotado para estruturar a arquitetura em **níveis de abstração**:

- **Nível 1 — Sistema:** visão global do Port Management System e do seu contexto externo;
- **Nível 2 — Contentores:** identificação dos principais subsistemas e aplicações (APIs, UI, base de dados, etc.);
- **Nível 3 — Componentes:** decomposição interna de cada contentor em serviços, controladores e repositórios;
- **Nível 4 — Código:** detalhes de implementação (não incluído neste documento).

A combinação destes dois modelos permite representar o Port Management System **de forma coerente e multiescala**, oferecendo uma visão global (C4) e simultaneamente centrada em diferentes perspetivas de análise (4+1).  
Os diagramas são representados utilizando **UML** [[PUML-2020]](References.md#PUML-2020) [[PUMLDiagrams-2020]](References.md#PUMLDiagrams-2020), refletindo tanto a estrutura implementada como as decisões arquiteturais consideradas.

## Nível 1
### Vista Lógica
![N1-VL](diagramas/nivel1/N1-VL.png)

### Vista de Processos
#### SSD - System Sequence Diagram
![N1-VP-SSD](diagramas/nivel1/N1-VP-SSD.png)

#### DFD - Data Flow Diagram
![N1-VP](diagramas/nivel1/N1-VP.png)

### Vista de Cenários
![UCD](diagramas/nivel1/use-case-diagram.png)

## Nível 2
### Vista Lógica
![N2-VL](diagramas/nivel2/N2-VL.png)

### Vista de Processos
#### SSD - System Sequence Diagram
![N2-VP-SSD](diagramas/nivel2/N2-VP-SSD.png)

#### DFD - Data Flow Diagram
![N2-VP](diagramas/nivel2/N2-VP.png)

### Vista de Implementação
![N2-VL](diagramas/nivel2/N2-VI.png)

### Vista Lógica x Implementação
![N2-VLxVI](diagramas/nivel2/N2-VLxVI.png)

### Vista Física
![N2-VF](diagramas/nivel2/N2-VF.png)

## Nível 3
### Vista Lógica
![N3-VL](diagramas/nivel3/png/N3-VL.png)

### Vista de Processos
#### SSD - System Sequence Diagram
![N3-VP-SSD](diagramas/nivel3/png/N3-VP-SSD.png)

#### DFD - Data Flow Diagram
![N3-VP](diagramas/nivel3/png/N3-VP.png)

### Vista de Implementação
![N3-VI](diagramas/nivel3/png/N3-VI.png)

