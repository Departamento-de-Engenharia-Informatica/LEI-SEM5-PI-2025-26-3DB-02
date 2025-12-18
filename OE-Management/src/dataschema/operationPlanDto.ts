/**
 * DTOs usados pelo OEM para consumir o Planning.
 * Alinhado com o output atual dos algoritmos do Sprint B.
 */

// Pedido que o OEM envia ao Planning
export interface ScheduleDailyRequestDto {
    date: string; // "2025-02-14"
}

// Um assignment da Planning API
export interface ScheduledAssignmentDto {
    vesselId: string | null;
    dockId?: string | null;
    craneId?: string | null;
    storageId?: string | null;
    staffIds?: string[] | null;
    startHour: number;
    endHour: number;
    arrivalHour: number;
    desiredDepartureHour: number;
    delayMinutes: number;
}

// Plano diário completo devolvido pelo Planning
export interface DailyPlanDto {
    date: string;
    totalDelayMinutes: number;
    scheduledVessels: number;
    assignments: ScheduledAssignmentDto[]; // normalizamos para array sempre (não tem null como no Frontend)
    warnings: string[];
}