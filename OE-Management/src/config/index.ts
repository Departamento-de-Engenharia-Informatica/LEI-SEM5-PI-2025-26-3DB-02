export default {
    port: process.env.PORT ? parseInt(process.env.PORT, 10) : 4000,

    api: {
        prefix: '/api/oem',
    },

    db: {
        // BD - OEM (Ligação ao Localhost for development)
        mongoUri: process.env.MONGO_URI ?? 'mongodb://localhost:27017/oem',
        // BD - OEM (Ligação ao Atlas if needed and for deploy)
        // mongoUri: 'mongodb+srv://user:gyQ1sQ933UP6JwWQ@oe-management-apba.wjd2i85.mongodb.net/oem?retryWrites=true&w=majority',
    },

    portManagement: {
        baseUrl: process.env.PORT_MANAGEMENT_URL || 'https://localhost:7096',
        endpoints: {
            vessels: '/api/Vessel',
            vesselVisits: '/api/VesselVisit'
        }
    },

    planning: {
        baseUrl: process.env.PLANNING_BASE_URL || 'https://localhost:7124',
        scheduleRoute: '/api/planning/schedule',

        endpoints: {
            daily: '/daily',
            heuristics: '/dailyHeuristics',
            multiple_resources: '/dailyMultipleResources',
            genetic: '/dailyGenetic',
            auto: '/daily',
        }
    },

    auth: {
        devHeaderAuth: process.env.DEV_HEADER_AUTH === 'true'
    },

    controllers: {
        operationPlans: {
            name: "operationPlansController"
        },
        complementaryTask: {
            name: "complementaryTaskController"
        },
        complementaryTaskCategory: {
            name: "complementaryTaskCategoryController"
        },
        vve: { name: "vveController" },
        incidents: { name: "incidentsController" },
        incidentTypes: { name: "incidentTypesController" }
    },

    services: {
        operationPlans: {
            name: "operationPlansService"
        },
        complementaryTask: {
            name: "complementaryTaskService"
        },
        complementaryTaskCategory: {
            name: "complementaryTaskCategoryService"
        },
        vve: { name: "vveService" },
        incidents: { name: "incidentsService" },
        incidentTypes: { name: "incidentTypesService" }
    },

    repos: {
        operationPlans: {
            name: "operationPlansRepo"
        },
        complementaryTask: {
            name: "complementaryTaskRepo"
        },
        complementaryTaskCategory: {
            name: "complementaryTaskCategoryRepo"
        },
        vve: { name: "vveRepo" },
        incidents: { name: "incidentsRepo" },
        incidentTypes: { name: "incidentTypesRepo" }
    }
};
