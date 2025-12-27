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
import mongoose from 'mongoose';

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
        await this.seedOperationPlans();
        await this.seedVVEs();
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

        // Mapping of available VVE IDs
        const vveEverSummit1 = 'Visit-ULCV-003-EXE-01';
        const vveEverSummit2 = 'Visit-ULCV-003-EXE-02';
        const vveMscAurora = 'Visit-PMX-002-EXE-02';
        const vveMscOrion = 'Visit-VK-EXE-01';
        const vveEverGlory1 = 'Visit-ULCV-001-EXE-01';
        const vveEverGlory2 = 'Visit-ULCV-001-EXE-02';
        
        await this.seedTaskOrSkip(taskSvc, {
            id: 'BOOTSTRAP-TASK-001',
            category: { code: 'CAT01' } as any,
            responsibleTeam: 'SecurityTeamA',
            startTime: new Date(base + 10 * 60 * 1000).toISOString(),
            status: 'ongoing',
            impactsOperations: true,
            vveId: vveEverSummit1
        });

        await this.seedTaskOrSkip(taskSvc, {
            id: 'BOOTSTRAP-TASK-002',
            category: { code: 'CAT01' } as any,
            responsibleTeam: 'CustomsTeamA',
            startTime: new Date(base + 70 * 60 * 1000).toISOString(),
            status: 'ongoing',
            impactsOperations: true,
            vveId: vveMscAurora
        });

        await this.seedTaskOrSkip(taskSvc, {
            id: 'BOOTSTRAP-TASK-003',
            category: { code: 'CAT02' } as any,
            responsibleTeam: 'MaintenanceTeamA',
            startTime: new Date(base + 130 * 60 * 1000).toISOString(),
            status: 'ongoing',
            impactsOperations: true,
            vveId: vveEverGlory1
        });

        await this.seedTaskOrSkip(taskSvc, {
            id: 'BOOTSTRAP-TASK-004',
            category: { code: 'CAT02' } as any,
            responsibleTeam: 'MaintenanceTeamB',
            startTime: new Date(base + 190 * 60 * 1000).toISOString(),
            status: 'completed',
            impactsOperations: false,
            vveId: vveMscOrion
        });

        await this.seedTaskOrSkip(taskSvc, {
            id: 'BOOTSTRAP-TASK-005',
            category: { code: 'CAT03' } as any,
            responsibleTeam: 'CleaningTeamA',
            startTime: new Date(base + 250 * 60 * 1000).toISOString(),
            status: 'cancelled',
            impactsOperations: false,
            vveId: vveEverGlory2
        });

        await this.seedTaskOrSkip(taskSvc, {
            id: 'BOOTSTRAP-TASK-006',
            category: { code: 'CAT03' } as any,
            responsibleTeam: 'WasteTeamA',
            startTime: new Date(base + 300 * 60 * 1000).toISOString(),
            status: 'ongoing',
            impactsOperations: false,
            vveId: vveEverSummit2
        });

        await this.seedTaskOrSkip(taskSvc, {
            id: 'BOOTSTRAP-TASK-007',
            category: { code: 'CAT01' } as any,
            responsibleTeam: 'SafetyInspectors',
            startTime: new Date(base + 180 * 60 * 1000).toISOString(),
            status: 'ongoing',
            impactsOperations: false,
            vveId: vveEverSummit2
        });

        Logger.info('Bootstrap, complementary tasks seeded');
    },
    
    /**
     * Seeds initial Operation Plans for testing and system demonstration.
     * Includes:
     * 1. Standard Daily (2 vessels)
     * 2. High Delay Daily (5 vessels)
     * 3. Heuristics Optimization (8 vessels)
     * 4. High-Density Plan (10 Vessels)
     */
    async seedOperationPlans(): Promise<void> {
        Logger.info('Bootstrap, seeding operation plans');

        const planSvc = this.getOperationPlansService();
        const getOffsetDate = (days: number) => {
            const date = new Date();
            date.setDate(date.getDate() + days);
            return date.toISOString().split('T')[0];
        };

        const today = getOffsetDate(0);
        const tomorrow = getOffsetDate(1);
        const nextDay = getOffsetDate(2);
        const postDay = getOffsetDate(3);

        const rawPlans: Partial<IOperationPlansDTO>[] = [
            {
                // 1. Standard Plan (2 Vessels) - Today
                id: "OPL-89F835DC",
                targetDay: today,
                totalDelayMinutes: 0,
                scheduledVessels: 2,
                algorithm: "daily",
                createdBy: "diogomsgoncalves566@gmail.com",
                createdAt: new Date().toISOString(),
                plans: [
                    { id: "PN-B41F95", sequentialId: 1, vesselId: "Ever Summit", dockId: "Dock-FDR-1", craneId: "RES-FDR-STS-01", storageId: "SA-YARD-A-NORTH", staffIds: ["Ana Pereira"], startHour: 0, endHour: 14, arrivalHour: 0, desiredDepartureHour: 26, delayMinutes: 0, status: "SCHEDULED" },
                    { id: "PN-992AA0", sequentialId: 2, vesselId: "MSC Orion", dockId: "Dock-PPX-1", craneId: "RES-PPX-STS-02", storageId: "SA-YARD-A-NORTH", staffIds: ["Ana Pereira"], startHour: 15, endHour: 28, arrivalHour: 7, desiredDepartureHour: 36, delayMinutes: 0, status: "SCHEDULED" }
                ],
                warnings: ["Algorithm used: Evaluates all possible sequences - Brute Force"]
            },
            {
                // 2. High Delay Plan (5 Vessels) - Tomorrow
                id: "OPL-3575630F",
                targetDay: tomorrow,
                totalDelayMinutes: 1620,
                scheduledVessels: 5,
                algorithm: "daily",
                createdBy: "diogomsgoncalves566@gmail.com",
                createdAt: new Date().toISOString(),
                plans: [
                    { id: "PN-9A39B4", sequentialId: 1, vesselId: "Ever Glory", dockId: "Dock-FDR-1", craneId: "RES-FDR-STS-01", storageId: "SA-YARD-A-NORTH", staffIds: ["Ana Pereira"], startHour: 0, endHour: 14, arrivalHour: 0, desiredDepartureHour: 20, delayMinutes: 0, status: "SCHEDULED" },
                    { id: "PN-DF8A95", sequentialId: 2, vesselId: "Feeder Gamma", dockId: "Dock-FDR-1", craneId: "RES-FDR-STS-01", storageId: "SA-YARD-A-NORTH", staffIds: ["Ana Pereira"], startHour: 15, endHour: 33, arrivalHour: 12, desiredDepartureHour: 40, delayMinutes: 0, status: "SCHEDULED" },
                    { id: "PN-FC34A8", sequentialId: 3, vesselId: "MSC Aurora", dockId: "Dock-PPX-1", craneId: "RES-PPX-STS-02", storageId: "SA-YARD-A-NORTH", staffIds: ["Ana Pereira"], startHour: 34, endHour: 54, arrivalHour: 21, desiredDepartureHour: 50, delayMinutes: 300, status: "SCHEDULED" },
                    { id: "PN-CBA388", sequentialId: 4, vesselId: "Ever Summit", dockId: "Dock-FDR-1", craneId: "RES-FDR-STS-01", storageId: "SA-YARD-A-NORTH", staffIds: ["Ana Pereira"], startHour: 55, endHour: 68, arrivalHour: 34, desiredDepartureHour: 60, delayMinutes: 540, status: "SCHEDULED" },
                    { id: "PN-BA955E", sequentialId: 5, vesselId: "MSC Orion", dockId: "Dock-PPX-1", craneId: "RES-PPX-STS-02", storageId: "SA-YARD-A-NORTH", staffIds: ["Ana Pereira"], startHour: 69, endHour: 82, arrivalHour: 41, desiredDepartureHour: 70, delayMinutes: 780, status: "SCHEDULED" }
                ],
                warnings: ["Algorithm used: Evaluates all possible sequences - Brute Force"]
            },
            {
                // 3. Heuristics Optimization Plan (8 Vessels) - Next Day
                id: "OPL-59F57371",
                targetDay: nextDay,
                totalDelayMinutes: 5820,
                scheduledVessels: 8,
                algorithm: "heuristics",
                createdBy: "diogomsgoncalves566@gmail.com",
                createdAt: new Date().toISOString(),
                plans: [
                    { id: "PN-722684", sequentialId: 1, vesselId: "MSC Horizon", dockId: "Dock-FDR-1", craneId: "RES-FDR-STS-01", storageId: "SA-YARD-A-NORTH", staffIds: ["Ana Pereira"], startHour: 0, endHour: 16, arrivalHour: 0, desiredDepartureHour: 27, delayMinutes: 0, status: "SCHEDULED" },
                    { id: "PN-479D3B", sequentialId: 2, vesselId: "Ever Pride", dockId: "Dock-FDR-1", craneId: "RES-FDR-STS-01", storageId: "SA-YARD-A-NORTH", staffIds: ["Ana Pereira"], startHour: 16, endHour: 24, arrivalHour: 4, desiredDepartureHour: 17, delayMinutes: 480, status: "SCHEDULED" },
                    { id: "PN-D51FBB", sequentialId: 3, vesselId: "Ever Glory", dockId: "Dock-FDR-1", craneId: "RES-FDR-STS-01", storageId: "SA-YARD-A-NORTH", staffIds: ["Ana Pereira"], startHour: 24, endHour: 38, arrivalHour: 17, desiredDepartureHour: 37, delayMinutes: 120, status: "SCHEDULED" },
                    { id: "PN-29A7EC", sequentialId: 4, vesselId: "Feeder Beta", dockId: "Dock-PPX-1", craneId: "RES-PPX-STS-02", storageId: "SA-YARD-A-NORTH", staffIds: ["Ana Pereira"], startHour: 38, endHour: 50, arrivalHour: 13, desiredDepartureHour: 47, delayMinutes: 240, status: "SCHEDULED" },
                    { id: "PN-A170CD", sequentialId: 5, vesselId: "Feeder Gamma", dockId: "Dock-FDR-1", craneId: "RES-FDR-STS-01", storageId: "SA-YARD-A-NORTH", staffIds: ["Ana Pereira"], startHour: 50, endHour: 69, arrivalHour: 29, desiredDepartureHour: 57, delayMinutes: 780, status: "SCHEDULED" },
                    { id: "PN-963C7D", sequentialId: 6, vesselId: "Ever Summit", dockId: "Dock-FDR-1", craneId: "RES-FDR-STS-01", storageId: "SA-YARD-A-NORTH", staffIds: ["Ana Pereira"], startHour: 69, endHour: 83, arrivalHour: 51, desiredDepartureHour: 77, delayMinutes: 420, status: "SCHEDULED" },
                    { id: "PN-F670F3", sequentialId: 7, vesselId: "MSC Orion", dockId: "Dock-PPX-1", craneId: "RES-PPX-STS-02", storageId: "SA-YARD-A-NORTH", staffIds: ["Ana Pereira"], startHour: 83, endHour: 97, arrivalHour: 58, desiredDepartureHour: 87, delayMinutes: 660, status: "SCHEDULED" },
                    { id: "PN-A5048F", sequentialId: 8, vesselId: "MSC Aurora", dockId: "Dock-PPX-1", craneId: "RES-PPX-STS-02", storageId: "SA-YARD-A-NORTH", staffIds: ["Ana Pereira"], startHour: 97, endHour: 118, arrivalHour: 38, desiredDepartureHour: 67, delayMinutes: 3120, status: "SCHEDULED" }
                ],
                warnings: ["Algorithm used: Heuristics algorithm - Apparent Tardiness Cost (ATC)"]
            },
            {
                // 4. High-Density Plan (10 Vessels) - Post Day
                id: "OPL-464C6ABC",
                targetDay: postDay,
                totalDelayMinutes: 0,
                scheduledVessels: 10,
                algorithm: "daily",
                createdBy: "diogomsgoncalves566@gmail.com",
                createdAt: new Date().toISOString(),
                plans: [
                    { id: "PN-835EA3", sequentialId: 1, vvnId: "Visit-FDR-001", vesselId: "Feeder Alpha", dockId: "Dock-FDR-1", craneId: "RES-FDR-STS-01", storageId: "SA-YARD-A-NORTH", staffIds: ["Ana Pereira"], startHour: 0, endHour: 26, arrivalHour: 0, desiredDepartureHour: 63, delayMinutes: 0, status: "SCHEDULED" },
                    { id: "PN-DAE6BD", sequentialId: 2, vvnId: "Visit-PMX-DANG-001", vesselId: "MSC Nova", dockId: "Dock-FDR-1", craneId: "RES-FDR-YCR-10", storageId: "SA-YARD-A-NORTH", staffIds: ["Diogo Mendes"], startHour: 8, endHour: 25, arrivalHour: 8, desiredDepartureHour: 40, delayMinutes: 0, status: "SCHEDULED" },
                    { id: "PN-70E5D8", sequentialId: 3, vvnId: "Visit-PMX-REEFER-001", vesselId: "MSC Horizon", dockId: "Dock-FDR-1", craneId: "RES-FDR-YCR-10", storageId: "SA-YARD-A-NORTH", staffIds: ["Ana Pereira"], startHour: 26, endHour: 42, arrivalHour: 23, desiredDepartureHour: 50, delayMinutes: 0, status: "SCHEDULED" },
                    { id: "PN-E3F093", sequentialId: 4, vvnId: "Visit-FDR-003", vesselId: "Ever Pride", dockId: "Dock-FDR-1", craneId: "RES-FDR-STS-01", storageId: "SA-YARD-A-NORTH", staffIds: ["Diogo Mendes"], startHour: 27, endHour: 35, arrivalHour: 27, desiredDepartureHour: 40, delayMinutes: 0, status: "SCHEDULED" },
                    { id: "PN-3ACACA", sequentialId: 5, vvnId: "Visit-FDR-002", vesselId: "Feeder Beta", dockId: "Dock-PPX-1", craneId: "RES-PPX-STS-02", storageId: "SA-WH-CENTRAL-01", staffIds: ["Ana Pereira"], startHour: 42, endHour: 54, arrivalHour: 36, desiredDepartureHour: 70, delayMinutes: 0, status: "SCHEDULED" },
                    { id: "PN-6E722F", sequentialId: 6, vvnId: "Visit-ULCV-001", vesselId: "Ever Glory", dockId: "Dock-FDR-1", craneId: "RES-FDR-YCR-10", storageId: "SA-YARD-A-NORTH", staffIds: ["Diogo Mendes"], startHour: 42, endHour: 56, arrivalHour: 40, desiredDepartureHour: 60, delayMinutes: 0, status: "SCHEDULED" },
                    { id: "PN-D3ADEB", sequentialId: 7, vvnId: "Visit-ULCV-002", vesselId: "Feeder Gamma", dockId: "Dock-FDR-1", craneId: "RES-FDR-YCR-10", storageId: "SA-YARD-A-NORTH", staffIds: ["Ana Pereira"], startHour: 56, endHour: 75, arrivalHour: 52, desiredDepartureHour: 80, delayMinutes: 0, status: "SCHEDULED" },
                    { id: "PN-B6D599", sequentialId: 8, vvnId: "Visit-PMX-002", vesselId: "MSC Aurora", dockId: "Dock-PPX-1", craneId: "RES-PPX-STS-02", storageId: "SA-WH-CENTRAL-01", staffIds: ["Diogo Mendes"], startHour: 61, endHour: 82, arrivalHour: 61, desiredDepartureHour: 90, delayMinutes: 0, status: "SCHEDULED" },
                    { id: "PN-094BD2", sequentialId: 9, vvnId: "Visit-ULCV-003", vesselId: "Ever Summit", dockId: "Dock-FDR-1", craneId: "RES-FDR-YCR-10", storageId: "SA-YARD-A-NORTH", staffIds: ["Diogo Mendes"], startHour: 82, endHour: 96, arrivalHour: 74, desiredDepartureHour: 100, delayMinutes: 0, status: "SCHEDULED" },
                    { id: "PN-69DAD3", sequentialId: 10, vvnId: "Visit-VK", vesselId: "MSC Orion", dockId: "Dock-PPX-1", craneId: "RES-PPX-STS-02", storageId: "SA-WH-CENTRAL-01", staffIds: ["Diogo Mendes"], startHour: 96, endHour: 110, arrivalHour: 81, desiredDepartureHour: 110, delayMinutes: 0, status: "SCHEDULED" }
                ],
                vvnIds: ["Visit-FDR-001", "Visit-PMX-DANG-001", "Visit-PMX-REEFER-001", "Visit-FDR-003", "Visit-FDR-002", "Visit-ULCV-001", "Visit-ULCV-002", "Visit-PMX-002", "Visit-ULCV-003", "Visit-VK"],
                warnings: ["Algorithm used: Multiple resources (Cranes and Staffs) to plan and schedule"]
            }]
        
        for (const rawPlan of rawPlans) {
            // Reconstruct the full DTO by resolving VVNIDs for each child plan
            const enrichedPlans = await Promise.all(rawPlan.plans!.map(async (p: any, index: number) => {
                const vvnId = await (planSvc as any).resolveVvnId(p.vesselId);
                return {
                    ...p,
                    sequentialId: index + 1,
                    vvnId: vvnId
                };
            }));

            const finalDTO: IOperationPlansDTO = {
                ...rawPlan,
                plans: enrichedPlans,
                vvnIds: [...new Set(enrichedPlans.map(p => p.vvnId))],
            } as IOperationPlansDTO;

            await this.seedPlanOrSkip(planSvc, finalDTO);
        }

        Logger.info('Bootstrap, all operation plans seeded');
    },

    /**
     * Seeds initial Vessel Visit Executions (VVE) based on your provided data.
     */
    async seedVVEs(): Promise<void> {
        Logger.info('Bootstrap, seeding Vessel Visit Executions (VVE)');

        const vveSvc = this.getVVEService();
        
        const vveToSeed: any[] = [
            {
                vvnId: "Visit-ULCV-003",
                actualArrivalTime: "2025-12-25T08:30:00.000Z",
                berthData: {
                    actualBerthTime: "2025-12-26T08:30:00.000Z",
                    actualDockId: "Dock-PPX-1"
                }
            },
            {
                vvnId: "Visit-PMX-002",
                actualArrivalTime: "2025-12-25T08:30:00.000Z",
                berthData: {
                    actualBerthTime: "2025-12-25T10:00:00.000Z",
                    actualDockId: "Dock-PPX-1"
                },
                completeData: {
                    unberthTime: "2025-12-26T14:00:00.000Z",
                    departureTime: "2025-12-26T15:30:00.000Z"
                }
            },
            {
                vvnId: "Visit-ULCV-003",
                actualArrivalTime: "2025-12-25T08:30:00.000Z"
            },
            {
                vvnId: "Visit-ULCV-003",
                actualArrivalTime: "2025-12-25T08:30:00.000Z"
            },
            { 
                vvnId: "Visit-PMX-002", 
                actualArrivalTime: "2025-12-25T08:30:00.000Z" 
            },
            { 
                vvnId: "Visit-VK", 
                actualArrivalTime: "2025-12-27T08:30:00.000Z" 
            },
            {
                vvnId: "Visit-ULCV-001",
                actualArrivalTime: "2025-12-27T10:00:00.000Z",
                suspendData: {
                    reason: "Vessel diverted to another port due to engine failure",
                    cancelTime: "2025-12-27T12:00:00.000Z"
                }
            },
            { 
                vvnId: "Visit-ULCV-001", 
                actualArrivalTime: "2025-12-27T08:30:00.000Z" 
            }
        ];

        const userEmail = "diogomsgoncalves566@gmail.com";

        for (const data of vveToSeed) {
            try {
                const createResult = await vveSvc.createVVE({
                    vvnId: data.vvnId,
                    actualArrivalTime: data.actualArrivalTime
                } as ICreateVVEDTO, userEmail);

                if (createResult.isSuccess) {
                    const vve = createResult.getValue();
                    Logger.info(`Bootstrap VVE created: ${vve.id}`);

                    if (data.berthData) {
                        await vveSvc.recordBerthing(
                            vve.id,
                            new Date(data.berthData.actualBerthTime),
                            data.berthData.actualDockId,
                            userEmail
                        );
                        Logger.info(`Bootstrap VVE updated with berth info: ${vve.id}`);
                    }

                    if (data.completeData) {
                        await vveSvc.completeVVE(
                            vve.id,
                            new Date(data.completeData.unberthTime),
                            new Date(data.completeData.departureTime),
                            userEmail
                        );
                        Logger.info(`Bootstrap VVE COMPLETED and LOCKED: ${vve.id}`);
                    }

                    if (data.suspendData) {
                        await vveSvc.suspendVVE(
                            vve.id,
                            data.suspendData.reason,
                            userEmail
                        );
                        Logger.info(`Bootstrap VVE SUSPENDED: ${vve.id}`);
                    }
                } else {
                    const err = this.toErrorText(createResult);
                    if (err.includes("Capacity exhausted") || err.includes("already executed")) {
                        Logger.info(`Bootstrap VVE for ${data.vvnId} skipped, capacity already met.`);
                    } else {
                        Logger.error(`Bootstrap VVE failed: ${err}`);
                    }
                }
            } catch (e) {
                Logger.error(`Bootstrap VVE unexpected error: ${e.message}`);
            }
        }

        Logger.info('Bootstrap, VVEs seeded successfully');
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
        
        if (
            errText.toLowerCase().includes('already exists') ||
            errText.toLowerCase().includes('duplicate') ||
            errText.toLowerCase().includes('time conflict')
        ) {
            Logger.info(`Bootstrap task ${dto.id} skipped (already exists or time conflict)`);
            return;
        }

        Logger.error(`Bootstrap task ${dto.id} failed: ${errText}`);
    },

    /**
     * Seeds a single operation plan. If it already exists (Conflict), it skips.
     */
    async seedPlanOrSkip(svc: IOperationPlansService, dto: IOperationPlansDTO): Promise<void> {
        // We use saveOperationPlans which handles persistence via the Repository
        const result = await svc.saveOperationPlans(dto);

        if (result.isSuccess) {
            Logger.info(`Bootstrap operation plan ${dto.id} created`);
            return;
        }

        const errText = this.toErrorText(result);

        // Check for common conflict indicators in the error message
        if (
            errText.toLowerCase().includes('already exists') ||
            errText.toLowerCase().includes('conflict') ||
            errText.toLowerCase().includes('e11000') ||
            errText.toLowerCase().includes('duplicate key')
        ) {
            Logger.info(`Bootstrap operation plan ${dto.id} skipped, already exists in DB`);
            return;
        }

        Logger.error(`Bootstrap operation plan ${dto.id} failed: ${errText}`);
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
    },

    /**
     * Resolves the OperationPlansService from the DI container.
     */
    getOperationPlansService(): IOperationPlansService {
        return Container.get(config.services.operationPlans.name) as IOperationPlansService;
    },

    /**
     * Resolves the VVEService from the DI container.
     */
    getVVEService(): IVVEService {
        return Container.get(config.services.vve.name) as IVVEService;
    },
};
