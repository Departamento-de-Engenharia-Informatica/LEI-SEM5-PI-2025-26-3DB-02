# C4 Model - Views

	## Indice / Contents
- [C4 Model - Views](#c4-model---views)
    - [Introduction](#introduction)
    - [Nível 1](#nível-1)
        - [Vista Lógica](#vista-lógica)
        - [Vista de Processos](#vista-de-processos)
        - [Vista de Cenários](#vista-de-cenários)
    - [Nível 2](#nível-2)
        - [Vista Lógica](#vista-lógica-1)
        - [Vista de Implementação](#vista-de-implementação)
        - [Vista Física](#vista-física)
        - [Mapeamento](#mapeamento)
          - [Vista Lógica e Vista de Implementação](#vista-lógica-e-vista-de-implementação)
          - [Vista de Implementação e Vista Física](#vista-de-implementação-e-vista-física)
    - [Nível 3](#nível-3)
        - [Backend](#backend)
          - [Vista Lógica](#vista-lógica-2)
          - [Vista de Implementação](#vista-de-implementação-1)
          - [Mapeamento](#mapeamento-1)
            - [Vista Lógica e Vista de Implementação](#vista-lógica-e-vista-de-implementação)
        - [Frontend](#frontend)
          - [Vista Lógica](#vista-lógica-3)
          - [Vista de Implementação](#vista-de-implementação-2)
          - [Mapeamento](#mapeamento-2)
              - [Vista Lógica e Vista de Implementação](#vista-lógica-e-vista-de-implementação-1)    
        - [OE-Management Backend](#oe-management-backend)
          - [Vista Lógica](#vista-lógica-4)
          - [Vista de Implementação](#vista-de-implementação-3)
          - [Mapeamento](#mapeamento-3)
              - [Vista Lógica e Vista de Implementação](#vista-lógica-e-vista-de-implementação-2)
        - [Planning](#planning)
          - [Vista Lógica](#vista-lógica-5)
          - [Vista de Implementação](#vista-de-implementação-4)
          - [Mapeamento](#mapeamento-4)
              - [Vista Lógica e Vista de Implementação](#vista-lógica-e-vista-de-implementação-3)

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
Os diagramas são representados utilizando **PUML** [[PUML-2020]](References.md#PUML-2020) [[PUMLDiagrams-2020]](References.md#PUMLDiagrams-2020), refletindo tanto a estrutura implementada como as decisões arquiteturais consideradas.

## Nível 1
### Vista Lógica
![N1-VL](diagramas/nivel1/N1-VL.png)

### Vista de Processos
![N1-VP](diagramas/nivel1/N1-VP.png)

### Vista de Cenários
![N1-VC](diagramas/nivel1/N1-VC.png)

## Nível 2
### Vista Lógica
![N2-VL](diagramas/nivel2/N2-VL.png)

### Vista de Implementação
![N2-VL](diagramas/nivel2/N2-VI.png)

### Vista Física
![N2-VF](diagramas/nivel2/N2-VF.png)

### Mapeamento
### Vista Lógica e Vista de Implementação
![N2-VL-VI](diagramas/nivel2/mapping/N2-VL-VI.png)

### Vista de Implementação e Vista Física
![N2-VI-VF](diagramas/nivel2/mapping/N2-VI-VF.png)

## Nível 3
### Backend
### Vista Lógica
![N3-VL](diagramas/nivel3/Backend-VL.jpg)

### Vista de Implementação
![N3-VI](diagramas/nivel3/Backend-VI.jpg)

### Mapeamento
### Vista Lógica e Vista de Implementação
![N3-VL-VI](diagramas/nivel3/mapping/Backend-VI-VL.jpg)

### Frontend
### Vista Lógica
![N3-VL](diagramas/nivel3/Frontend-VL.jpg)

### Vista de Implementação
![N3-VI](diagramas/nivel3/Frontend-VI.jpg)

### Mapeamento
### Vista Lógica e Vista de Implementação
![N3-VL-VI](diagramas/nivel3/mapping/Frontend-VI-VL.jpg)

### OE-Management Backend
### Vista Lógica
![N3-VL](diagramas/nivel3/OE-ManagementBackend-VL.jpg)

### Vista de Implementação
![N3-VI](diagramas/nivel3/OE-ManagementBackend-VI.jpg)

### Mapeamento
### Vista Lógica e Vista de Implementação
![N3-VL-VI](diagramas/nivel3/mapping/OE-ManagementBackend-VI-VL.jpg)

### Planning
### Vista Lógica
![N3-VL](diagramas/nivel3/Planning-VL.jpg)

### Vista de Implementação
![N3-VI](diagramas/nivel3/Planning-VI.jpg)

### Mapeamento
### Vista Lógica e Vista de Implementação
![N3-VL-VI](diagramas/nivel3/mapping/Planning-VI-VL.jpg)