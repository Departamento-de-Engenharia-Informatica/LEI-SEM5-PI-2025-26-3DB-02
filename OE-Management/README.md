# OEM — Operations & Execution Management Service
**Sprint C — ARQSI | Projecto Integrador LEI-SEM5-PI 2025/2026**

O módulo **OEM (Operations & Execution Management)** é um microserviço independente
responsável por gerir dados reais de execução operacional no porto, tais como:

- Operation Plans (planos de operações gerados pelo módulo de Scheduling)
- Vessel Visit Executions (execução real das visitas)
- Incidents & Incident Types
- Complementary Tasks & Categories

Este módulo foi desenvolvido de forma **desacoplada**, seguindo os princípios da arquitetura de sistemas,
com a sua própria base de dados, ambiente de execução e API REST documentada.

---

## ✨ **1. Tecnologias Principais**

- **Node.js + Express**
- **TypeScript**
- **MongoDB** (base de dados **independente** do resto do sistema)
- **Docker Compose** (para garantir ambiente reprodutível)
- **Swagger / OpenAPI 3**
- **Winston** (logging estruturado)
- **Mongoose** (mapeamento ODM)
- **JWT + Auth0 Ready** (para integração com IAM da Sprint B)
- **Modular Architecture (Loaders / Routes / Controllers / Repos / Schemas)**

---

## 📁 **2. Estrutura de Diretórios**
```md
OE-Management/
│
├── src/
│   │
│   ├── api/                               # !!! Camada HTTP (Express)
│   │   ├── routes/
│   │   │   └── healthRoute.ts             # Health check técnico do serviço
│   │   ├── middlewares/                   # Middlewares HTTP
│   │   │   └── index.ts
│   │   └── index.ts                       # Registo global das rotas
│   │
│   ├── config/                            # !!! Configuração central do serviço
│   │   └── index.ts                       # Porta, prefixo API, MongoDB, Auth (IAM ready)
│   │
│   ├── controllers/                       # !!! Controllers REST
│   │   ├── IControllers/                  # Interfaces dos controllers
│   │   │   └── IHealthController.ts
│   │   └── healthController.ts            # Controller do health endpoint
│   │
│   ├── core/                              # !!! Núcleo arquitetural (DDD / Clean Architecture)
│   │   ├── domain/
│   │   │   ├── events/
│   │   │   │   ├── DomainEvents.ts
│   │   │   │   └── IDomainEvent.ts
│   │   │   ├── AggregateRoot.ts
│   │   │   ├── Entity.ts
│   │   │   ├── Identifier.ts
│   │   │   ├── UniqueEntityID.ts
│   │   │   ├── ValueObject.ts
│   │   │   └── WatchedList.ts
│   │   │
│   │   ├── infra/
│   │   │   ├── BaseController.ts
│   │   │   ├── Mapper.ts
│   │   │   └── Repo.ts
│   │   │
│   │   ├── logic/
│   │   │   ├── AppError.ts
│   │   │   ├── Guard.ts
│   │   │   ├── Result.ts
│   │   │   └── UseCaseError.ts
│   │   │
│   │   └── tests/
│   │       └── BaseFakeRepo.ts
│   │
│   ├── dataschema/                       # !!! DTOs / validações genéricas (vazio na 4.1.1)
│   │
│   ├── domain/                           # Domínio OEM (ainda vazio na 4.1.1)
│   │
│   ├── loaders/                          # !!! Pipeline de arranque
│   │   ├── dependencyInjector.ts         # Registo do TypeDI (preparação)
│   │   ├── express.ts                    # Configuração do Express
│   │   ├── index.ts                      # Loader principal
│   │   ├── logger.ts                     # Winston logger
│   │   ├── mongoose.ts                   # Ligação MongoDB
│   │   └── swagger.ts                    # Swagger / OpenAPI
│   │
│   ├── middleware/                       # !!! Middleware transversal
│   │   ├── auth.ts                       # JWT + RBAC (IAM ready)
│   │   └── errorHandler.ts               # Handler global de erros
│   │
│   ├── persistence/                      # !!! Persistência MongoDB
│   │   ├── repos/
│   │   │   └── IRepos/                   # Interfaces de repositórios
│   │   └── schemas/                      # Schemas Mongoose (vazio na 4.1.1)
│   │
│   ├── services/                         # !!! Serviços de aplicação (vazios na 4.1.1)
│   │   ├── IRepos/
│   │   └── IServices/
│   │
│   ├── utils/                            # !!! Utilitários genéricos
│   │   ├── ParseUtil.ts
│   │   └── TextUtil.ts
│   │
│   └── app.ts                            # Entry point da aplicação
│
├── .gitignore                            # Ignora node_modules, builds, etc.
├── package.json                          # Scripts e dependências
├── package-lock.json                     # Lockfile npm
├── tsconfig.json                         # Configuração TypeScript
└── README.md                             # README da US 4.1.1
````

---

## 🧱 **3. Instalação – Pré-requisitos para TODOS os membros do grupo**

Cada membro do grupo precisa de ter instalado:

### ✔ Node.js LTS
https://nodejs.org

### ✔ Docker Desktop
https://www.docker.com/products/docker-desktop/  
*(necessário para correr a base de dados MongoDB)*

### ✔ Git
https://git-scm.com/

### ✔ Editor recomendado
- JetBrains Rider
- VS Code

---

## 🐳 **4. Base de Dados (MongoDB) — via Docker Compose**

Na raiz do projeto (`LEI-SEM5-PI-2025-26-3DB-02/`), existe o ficheiro:

docker-compose.yml

Para iniciar a base de dados OEM:

```bash
docker compose up -d mongo-oem
````

A BD ficará disponível em:
```bash
mongodb://localhost:27017/oem
````

Para parar:
```bash
docker compose down
````

---

## 🚀 5. Executar o Serviço OEM

Na raiz do projeto:
```powershell
./Scripts/run-oem-app.ps1
````

O script:
- navega automaticamente para `OE-Management`
- instala dependências (se necessário)
- arranca o serviço em modo DEV usando `ts-node-dev`

Se tudo estiver ok, verás:
```nginx
Connected to OEM MongoDB at mongodb://localhost:27017/oem
OEM service listening on port 4000
````

---

## 📡 6. Endpoints Técnicos

### ✔ Health Check
Verifica se o serviço está ativo:
```bash
GET http://localhost:4000/api/oem/health
````

### ✔ Swagger / OpenAPI
Documentação completa da API:
```bash
GET http://localhost:4000/api/oem/docs
````

---

## 🔐 7. Autenticação (IAM – Sprint B)

O módulo OEM está preparado para integração com:
- Auth0 (via JWT)
- RBAC
- ABAC

O middleware `auth.ts` implementa:
```ts
authenticateJWT   // valida tokens
authorizeRoles    // valida RBAC
````

O serviço OEM nunca acede diretamente à base de dados de outro módulo —
toda a comunicação é feita via REST API, de acordo com as boas práticas exigidas.

---

## 📦 8. Instalação de dependências (apenas se necessário)

Manual:
```bash
npm install
````
Ou automaticamente ao executar:
```bash
./Scripts/run-oem-app.ps1
````

---

## 🧪 9. Testes rápidos
Após iniciar o serviço OEM:

### **Health Endpoint**
```bash
curl http://localhost:4000/api/oem/health
````
### **Swagger**
Abra no browser:
```bash
http://localhost:4000/api/oem/docs
````

---

## 📝 10. Notas finais para avaliação (ARQSI)
Este módulo cumpre os requisitos da **User Story 4.1.1**:
- ✔ Independent backend service
- ✔ REST API
- ✔ Swagger/OpenAPI documentation
- ✔ MongoDB private database
- ✔ No direct DB access to other services
- ✔ Authentication-ready (IAM Sprint B compatible)
- ✔ Proper architecture: loaders, layers, clean separation
- ✔ Start scripts + Docker reproducibility

