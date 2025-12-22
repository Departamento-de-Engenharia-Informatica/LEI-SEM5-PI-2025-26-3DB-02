/**
 * Bootstrap orchestrator for the OEM service.
 *
 * This module coordinates all bootstrap tasks required to initialize
 * core system data before the OEM service starts normal operation.
 *
 * Responsibilities:
 * - Seed baseline Complementary Task Categories
 * - Seed example Complementary Tasks based on those categories
 * - Keep bootstrap idempotent, running multiple times should not break
 *
 * Notes:
 * - Categories are created first, then tasks reference those categories
 * - If an entity already exists, it is skipped and logged as info
 */

import { Container } from 'typedi';
import config from '../config';
import Logger from '../loaders/logger';

import IComplementaryTaskCategoryService from '../services/IServices/IComplementaryTaskCategoryService';
import IComplementaryTaskService from '../services/IServices/IComplementaryTaskService';

import { IComplementaryTaskCategoryDTO } from '../dto/IComplementaryTaskCategoryDTO';
import { IComplementaryTaskDTO } from '../dto/IComplementaryTaskDTO';
import { Result } from '../core/logic/Result';

export const bootstrapOrchestrator = {
    /**
     * Executes the full bootstrap workflow.
     */
    async run(): Promise<void> {
        await this.seedComplementaryTaskCategories();
        await this.seedComplementaryTasks();
    },

    /**
     * Seeds the complementary task categories required by the system.
     *
     * The bootstrap is designed to be idempotent, running multiple times should not break.
     * If a category already exists, it will be skipped and logged as info.
     */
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

    /**
     * Seeds example complementary tasks based on the seeded categories.
     *
     * Notes:
     * - This assumes your task service enforces overlap rules,
     *   so tasks are created with distinct teams and time windows.
     * - Uses recordTask which should compute endTime from category duration.
     */
    async seedComplementaryTasks(): Promise<void> {
        Logger.info('Bootstrap, seeding complementary tasks');

        const taskSvc = this.getComplementaryTaskService();

        const base = Date.now();

        await this.seedTaskOrSkip(taskSvc, {
            id: 'BOOTSTRAP-TASK-001',
            category: { code: 'CAT01' } as any,
            responsibleTeam: 'SecurityTeamA',
            startTime: new Date(base + 10 * 60 * 1000).toISOString(),
            status: 'ongoing',
            impactsOperations: true,
            vveId: 'VVE-001'
        });

        await this.seedTaskOrSkip(taskSvc, {
            id: 'BOOTSTRAP-TASK-002',
            category: { code: 'CAT01' } as any,
            responsibleTeam: 'CustomsTeamA',
            startTime: new Date(base + 70 * 60 * 1000).toISOString(),
            status: 'ongoing',
            impactsOperations: true,
            vveId: 'VVE-001'
        });

        await this.seedTaskOrSkip(taskSvc, {
            id: 'BOOTSTRAP-TASK-003',
            category: { code: 'CAT02' } as any,
            responsibleTeam: 'MaintenanceTeamA',
            startTime: new Date(base + 130 * 60 * 1000).toISOString(),
            status: 'ongoing',
            impactsOperations: true,
            vveId: 'VVE-002'
        });

        await this.seedTaskOrSkip(taskSvc, {
            id: 'BOOTSTRAP-TASK-004',
            category: { code: 'CAT02' } as any,
            responsibleTeam: 'MaintenanceTeamB',
            startTime: new Date(base + 190 * 60 * 1000).toISOString(),
            status: 'completed',
            impactsOperations: false,
            vveId: 'VVE-003'
        });

        await this.seedTaskOrSkip(taskSvc, {
            id: 'BOOTSTRAP-TASK-005',
            category: { code: 'CAT03' } as any,
            responsibleTeam: 'CleaningTeamA',
            startTime: new Date(base + 250 * 60 * 1000).toISOString(),
            status: 'cancelled',
            impactsOperations: false,
            vveId: 'VVE-002'
        });

        await this.seedTaskOrSkip(taskSvc, {
            id: 'BOOTSTRAP-TASK-006',
            category: { code: 'CAT03' } as any,
            responsibleTeam: 'WasteTeamA',
            startTime: new Date(base + 300 * 60 * 1000).toISOString(),
            status: 'ongoing',
            impactsOperations: false,
            vveId: 'VVE-003'
        });

        Logger.info('Bootstrap, complementary tasks seeded');
    },

    /**
     * Seeds a single category. If it already exists, it logs and continues.
     */
    async seedCategoryOrSkip(
        svc: IComplementaryTaskCategoryService,
        dto: IComplementaryTaskCategoryDTO
    ): Promise<void> {
        const result = (await svc.createCategory(dto as any)) as Result<IComplementaryTaskCategoryDTO>;

        if (!(result as any).isFailure) {
            Logger.info(`Bootstrap category ${dto.code} created`);
            return;
        }

        const errText = this.toErrorText(result);

        if (errText.toLowerCase().includes('already exists')) {
            Logger.info(`Bootstrap category ${dto.code} skipped, already exists`);
            return;
        }

        Logger.error(`Bootstrap category ${dto.code} failed: ${errText}`);
    },

    /**
     * Seeds a single complementary task. If it already exists, it logs and continues.
     *
     * Note:
     * - This relies on your service/repo having a stable idempotency strategy.
     * - If your API generates ids server-side, consider checking existence by a unique key,
     *   for example vveId + category.code + responsibleTeam + startTime.
     */
    async seedTaskOrSkip(
        svc: IComplementaryTaskService,
        dto: IComplementaryTaskDTO
    ): Promise<void> {
        const result = (await svc.recordTask(dto as any)) as Result<IComplementaryTaskDTO>;

        if (!(result as any).isFailure) {
            Logger.info(`Bootstrap task ${dto.id} created`);
            return;
        }

        const errText = this.toErrorText(result);

        if (errText.toLowerCase().includes('already exists') || errText.toLowerCase().includes('duplicate')) {
            Logger.info(`Bootstrap task ${dto.id} skipped, already exists`);
            return;
        }

        Logger.error(`Bootstrap task ${dto.id} failed: ${errText}`);
    },

    /**
     * Extracts a readable error string from a Result instance in a safe way.
     */
    toErrorText(r: Result<any>): string {
        const anyR = r as any;
        const err = anyR.errorValue?.() ?? anyR.errorValue ?? anyR.error ?? 'Unknown error';
        return typeof err === 'string' ? err : JSON.stringify(err);
    },

    /**
     * Resolves the ComplementaryTaskCategoryService from the DI container.
     */
    getComplementaryTaskCategoryService(): IComplementaryTaskCategoryService {
        return Container.get(config.services.complementaryTaskCategory.name) as IComplementaryTaskCategoryService;
    },

    /**
     * Resolves the ComplementaryTaskService from the DI container.
     */
    getComplementaryTaskService(): IComplementaryTaskService {
        return Container.get(config.services.complementaryTask.name) as IComplementaryTaskService;
    }
};
