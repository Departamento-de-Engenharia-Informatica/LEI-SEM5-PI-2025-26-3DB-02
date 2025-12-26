# OE-Management – Operation & Execution Management Module
## User Story 4.1.2 – Operation Plans Generation

---

## 1. Contexto Geral

Este módulo faz parte do sistema **Operations & Execution Management (OEM)**, responsável por gerir a execução operacional de visitas de navios no porto, incluindo planeamento, acompanhamento e registo de operações.

A presente documentação descreve **exclusivamente a implementação da User Story 4.1.2**, pertencente ao Sprint C do projeto.

---

## 2. User Story 4.1.2 – Descrição

**Como Operador Logístico**,  
quero gerar automaticamente **Operation Plans** para todas as Vessel Visit Notifications (VVN) de um determinado dia,  
para que as operações portuárias possam ser planeadas, avaliadas e posteriormente executadas de forma controlada.

### Objetivos principais
- Gerar planos de operação a partir de um algoritmo de planeamento.
- Permitir pré-visualização (preview) antes da gravação.
- Persistir os planos aprovados.
- Garantir rastreabilidade e consistência dos dados.
- Evitar duplicação de planos para o mesmo dia e algoritmo.

---

## 3. Arquitetura e Organização

O módulo segue uma **arquitetura limpa (Clean Architecture)**, com clara separação entre camadas:

```md
src/
├── api/
│ └── routes/
│ └── operationPlansRoute.ts
├── controllers/
│ └── operationPlansController.ts
├── services/
│ └── OperationPlansService.ts
├── domain/
│ └── operationPlan/
│ ├── OperationPlan.ts
│ ├── OperationPlans.ts
│ ├── OperationPlanStatus.ts
│ └── PlanningAlgorithm.ts
├── repos/
│ └── OperationPlansRepo.ts
├── dto/
│ ├── IOperationPlanDTO.ts
│ ├── IOperationPlansDTO.ts
│ └── IGeneratePlanRequestDTO.ts
├── tests/
│ ├── unit/
│ │ ├── operationPlanService.test.ts
│ │ └── planningClient.test.ts
│ └── integration/
│ └── operationPlanRoute.test.ts
```

---

## 4. Fluxo Funcional da US 4.1.2

### 4.1 Geração de Plano (Preview)

Endpoint:

`POST /api/oem/operation-plans/preview`


Fluxo:
1. Recebe data e algoritmo.
2. Valida parâmetros.
3. Solicita planeamento ao serviço de planeamento externo.
4. Constrói estrutura de `OperationPlans`.
5. Retorna os dados sem persistir.

---

### 4.2 Gravação do Plano

Endpoint:

`POST /api/oem/operation-plans/save`


Fluxo:
1. Verifica se já existe plano para a mesma data e algoritmo.
2. Caso exista → retorna **409 Conflict**.
3. Caso contrário:
    - Gera plano através do serviço de planeamento.
    - Persiste os dados.
    - Retorna objeto criado.

---

## 5. Diagramas

### 5.1 Diagrama de Sequência (simplificado)

```mermaid
sequenceDiagram
    participant U as User
    participant API as API
    participant S as OperationPlansService
    participant P as Planning Service
    participant DB as Database

    U->>API: POST /operation-plans/preview
    API->>S: generateDailyPlans()
    S->>P: request schedule
    P-->>S: planning result
    S-->>API: preview response

    U->>API: POST /operation-plans/save
    API->>S: saveOperationPlans()
    S->>DB: persist plans
    DB-->>S: OK
    S-->>API: 201 Created
```

---

## 6. Testes Implementados
   
### Testes Unitários

- `planningClient.test.ts`
    - Validação de chamadas ao serviço de planeamento
    - Tratamento de erros (network, validation)

- `operationPlanService.test.ts`
    - Geração correta de planos
    - Persistência
    - Prevenção de duplicados

### Testes de Integração

- `operationPlanRoute.test.ts`
    - Validação de endpoints REST
    - Testes de erro (400, 401, 409)
    - Confirmação de payloads corretos

### Execução dos testes

```bash
npm test
```

---

## 7. Estados e Erros Tratados

| Situação            | Código | Descrição                              |
|--------------------|--------|----------------------------------------|
| Sucesso            | 200 / 201 | Plano gerado ou gravado               |
| Data inválida       | 400    | Data inválida ou no passado            |
| Plano duplicado     | 409    | Já existe plano para a data            |
| Falha externa       | 500    | Erro no serviço de planeamento         |
| Não autenticado     | 401    | Token ausente                          |

---

## 8. Conclusão

A User Story 4.1.2 encontra-se totalmente implementada e validada:
- Código modular e testável
- Separação clara de responsabilidades
- Testes unitários e de integração completos
- Preparada para integração com frontend
- Alinhada com os requisitos do Sprint C

Este módulo está pronto para ser integrado com a camada de apresentação (frontend) e para servir de base às próximas user stories relacionadas com execução operacional.