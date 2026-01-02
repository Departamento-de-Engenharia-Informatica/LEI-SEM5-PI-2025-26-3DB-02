/**
 * Bootstrap orchestrator for the OEM service.
 *
 * This module coordinates all bootstrap tasks required to initialize
 * core system data before the OEM service starts normal operation.
 *
 * Responsibilities:
 * - Seed baseline Complementary Task Categories
 * - Seed example Complementary Tasks based on those categories
 * - Seed Operation Plans
 * - Seed Vessel Visit Executions (VVE)
 * - Seed Incident Types and example Incidents
 * - Keep bootstrap idempotent
 *
 * Notes:
 * - Categories are created first, then tasks reference those categories
 * - If an entity already exists, it is skipped and logged as info
 */

import { Container } from 'typedi';
import config from '../config';
import Logger from '../loaders/logger';

import { IComplementaryTaskCategoryService } from '../services/IServices/IComplementaryTaskCategoryService';
import { IComplementaryTaskService } from '../services/IServices/IComplementaryTaskService';
import { IOperationPlansService } from '../services/IServices/IOperationPlansService';
import { IVVEService } from '../services/IServices/IVVEService';
import { IIncidentsService } from '../services/IServices/IIncidentsService';
import { IIncidentTypesService } from '../services/IServices/IIncidentTypesService';

import { IComplementaryTaskCategoryDTO } from '../dto/IComplementaryTaskCategoryDTO';
import { IComplementaryTaskDTO } from '../dto/IComplementaryTaskDTO';
import { IOperationPlansDTO } from '../dto/IOperationPlansDTO';
import { ICreateVVEDTO } from '../dto/ICreateVVEDTO';
import { IIncidentDTO } from '../dto/IIncidentDTO';
import { IIncidentTypeDTO } from '../dto/IIncidentTypeDTO';

import { Result } from '../core/logic/Result';
import { IncidentsSeverity } from '../domain/Incidents/IncidentsType/IncidentsSeverity';

export const bootstrapOrchestrator = {
    async run(): Promise<void> {
        await this.seedComplementaryTaskCategories();
        await this.seedOperationPlans();
        await this.seedVVEs();
        await this.seedComplementaryTasks();
        await this.seedIncidentTypes();
        await this.seedIncidents();
    },

    // -----------------------------
    // Complementary Task Categories
    // -----------------------------
    async seedComplementaryTaskCategories(): Promise<void> {
        Logger.info('Bootstrap, seeding complementary task categories');
        const categorySvc = this.getComplementaryTaskCategoryService();

        await this.seedCategoryOrSkip(categorySvc, {
            code: 'CAT01',
            name: 'Safety and Security',
            description: 'Safety and security checks and inspections',
            duration: 45
        });

        await this.seedCategoryOrSkip(categorySvc, {
            code: 'CAT02',
            name: 'Maintenance',
            description: 'Maintenance and calibration activities',
            duration: 60
        });

        await this.seedCategoryOrSkip(categorySvc, {
            code: 'CAT03',
            name: 'Cleaning and Housekeeping',
            description: 'Cleaning and waste handling activities',
            duration: 30
        });

        Logger.info('Bootstrap, complementary task categories seeded');
    },

    // -----------------------------
    // Complementary Tasks
    // -----------------------------
    async seedComplementaryTasks(): Promise<void> {
        Logger.info('Bootstrap, seeding complementary tasks');
        const taskSvc = this.getComplementaryTaskService();
        const base = Date.now();

        const tasks: IComplementaryTaskDTO[] = [
            {
                id: 'BOOTSTRAP-TASK-001',
                category: { code: 'CAT01' } as any,
                responsibleTeam: 'SecurityTeamA',
                startTime: new Date(base + 10 * 60 * 1000).toISOString(),
                status: 'ongoing',
                impactsOperations: true,
                vveId: 'Visit-ULCV-003-EXE-01'
            }
        ];

        for (const dto of tasks) {
            await this.seedTaskOrSkip(taskSvc, dto);
        }

        Logger.info('Bootstrap, complementary tasks seeded');
    },

    // -----------------------------
    // Operation Plans
    // -----------------------------
    async seedOperationPlans(): Promise<void> {
        Logger.info('Bootstrap, seeding operation plans');
        const planSvc = this.getOperationPlansService();
        Logger.info('Bootstrap, operation plans seeded');
    },

    // -----------------------------
    // VVEs
    // -----------------------------
    async seedVVEs(): Promise<void> {
        Logger.info('Bootstrap, seeding Vessel Visit Executions (VVE)');
        const vveSvc = this.getVVEService();
        const userEmail = "diogomsgoncalves566@gmail.com";

        const vves: ICreateVVEDTO[] = [
            { vvnId: 'VVN-001', actualArrivalTime: new Date().toISOString() }
        ];

        for (const vve of vves) {
            try {
                const result = await vveSvc.createVVE(vve, userEmail);
                if (result.isSuccess) Logger.info(`Bootstrap VVE created: ${vve.vvnId}`);
            } catch (e) {
                Logger.error(`Bootstrap VVE unexpected error: ${e instanceof Error ? e.message : String(e)}`);
            }
        }

        Logger.info('Bootstrap, VVEs seeded successfully');
    },

    // -----------------------------
    // Incident Types
    // -----------------------------
    async seedIncidentTypes(): Promise<void> {
        Logger.info('Bootstrap, seeding incident types');
        const svc = this.getIncidentTypesService();

        const types: IIncidentTypeDTO[] = [
            { id: 'T-INC0001', name: 'Safety Incident', description: 'Incidents related to safety', severity: IncidentsSeverity.MAJOR },
            { id: 'T-INC0002', name: 'Equipment Failure', description: 'Equipment malfunctions', severity: IncidentsSeverity.CRITICAL },
            { id: 'T-INC0003', name: 'Operational Delay', description: 'Delays impacting operations', severity: IncidentsSeverity.MINOR },
        ];

        const typeMap = new Map<string, IIncidentTypeDTO>();

        for (const dto of types) {
            try {
                const result = await svc.createType(dto as IIncidentTypeDTO) as Result<IIncidentTypeDTO>;
                if (result.isSuccess) {
                    const domainDto = result.getValue();   // <- full DTO returned by service
                    Logger.info(`Bootstrap incident type ${dto.id} created with domainId ${domainDto.id}`);
                } else {
                    Logger.error(`Bootstrap incident type ${dto.id} failed: ${this.toErrorText(result)}`);
                }
            } catch (err: any) {
                Logger.error(`Bootstrap incident type ${dto.id} failed: ${err.message || err}`);
            }
        }
    },


    // -----------------------------
// Incidents
// -----------------------------
    async seedIncidents(): Promise<void> {
        Logger.info('Bootstrap, seeding incidents');
        const svc = this.getIncidentsService();
        const userEmail = 'diogomsgoncalves566@gmail.com';

        const incidents: IIncidentDTO[] = [
            {
                id: 'INC-001',
                incidentTypeId: 'T-INC0001',
                startTime: new Date().toISOString(),
                description: 'Worker slipped in yard',
                createdBy: userEmail,
                scope: 'ALL_ONGOING',
                affectedVveIds: [],
                status: 'ACTIVE'
            },
            {
                id: 'INC-002',
                incidentTypeId: 'T-INC0002',
                startTime: new Date().toISOString(),
                description: 'Crane malfunction on Dock-PPX-1',
                createdBy: userEmail,
                scope: 'ALL_ONGOING',
                affectedVveIds: [],
                status: 'ACTIVE'
            }
        ];

        for (const dto of incidents) {
            Logger.info('recordIncident called with DTO:', dto);
            const result = await svc.recordIncident(dto) as Result<IIncidentDTO>;
            if (result.isSuccess) {
                Logger.info(`Bootstrap incident ${dto.id} created`);
            } else {
                const err = this.toErrorText(result);
                if (err.toLowerCase().includes('already exists')) {
                    Logger.info(`Bootstrap incident ${dto.id} skipped`);
                } else {
                    Logger.error(`Bootstrap incident ${dto.id} failed: ${err}`);
                }
            }
        }
    },


    // -----------------------------
    // Helpers
    // -----------------------------
    async seedCategoryOrSkip(svc: IComplementaryTaskCategoryService, dto: IComplementaryTaskCategoryDTO): Promise<void> {
        const result = await svc.createCategory(dto as any) as Result<IComplementaryTaskCategoryDTO>;
        if (!(result as any).isFailure) {
            Logger.info(`Bootstrap category ${dto.code} created`);
            return;
        }
        const errText = this.toErrorText(result);
        if (errText.toLowerCase().includes('already exists')) {
            Logger.info(`Bootstrap category ${dto.code} skipped`);
            return;
        }
        Logger.error(`Bootstrap category ${dto.code} failed: ${errText}`);
    },

    async seedTaskOrSkip(svc: IComplementaryTaskService, dto: IComplementaryTaskDTO): Promise<void> {
        const result = await svc.recordTask(dto as any) as Result<IComplementaryTaskDTO>;
        if (!(result as any).isFailure) {
            Logger.info(`Bootstrap task ${dto.id} created`);
            return;
        }
        const errText = this.toErrorText(result);
        if (errText.toLowerCase().includes('already exists') || errText.toLowerCase().includes('duplicate') || errText.toLowerCase().includes('time conflict')) {
            Logger.info(`Bootstrap task ${dto.id} skipped`);
            return;
        }
        Logger.error(`Bootstrap task ${dto.id} failed: ${errText}`);
    },

    toErrorText(r: Result<any>): string {
        const anyR = r as any;
        const err = anyR.errorValue?.() ?? anyR.errorValue ?? anyR.error ?? 'Unknown error';
        return typeof err === 'string' ? err : JSON.stringify(err);
    },

    getComplementaryTaskCategoryService(): IComplementaryTaskCategoryService {
        return Container.get(config.services.complementaryTaskCategory.name) as IComplementaryTaskCategoryService;
    },
    getComplementaryTaskService(): IComplementaryTaskService {
        return Container.get(config.services.complementaryTask.name) as IComplementaryTaskService;
    },
    getOperationPlansService(): IOperationPlansService {
        return Container.get(config.services.operationPlans.name) as IOperationPlansService;
    },
    getVVEService(): IVVEService {
        return Container.get(config.services.vve.name) as IVVEService;
    },
    getIncidentsService(): IIncidentsService {
        return Container.get(config.services.incidents.name) as IIncidentsService;
    },
    getIncidentTypesService(): IIncidentTypesService {
        return Container.get(config.services.incidentTypes.name) as IIncidentTypesService;
    }
};
