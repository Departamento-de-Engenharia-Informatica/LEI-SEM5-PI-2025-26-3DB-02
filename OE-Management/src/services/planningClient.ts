// Cliente HTTP para o módulo de Planning.
// Responsável por invocar a geração de planos diários,
// permitindo a seleção do algoritmo de escalonamento.
//
// Suporta dois modos de autenticação:
//  - JWT (Bearer token), usado em ambientes reais/produção
//  - Modo de desenvolvimento (DEV), usando email ou username
//    no header Authorization, compatível com o AuthHandler
//    do Sprint B.

import axios from 'axios';
import https from 'https';
import config from '../config';
import logger from '../loaders/logger';
import { DailyPlanDto, ScheduleDailyRequestDto } from '../dataschema/operationPlanDto';

// Considera ambiente de desenvolvimento quando não está em produção
const isDev = process.env.NODE_ENV !== 'production';

// Instância Axios dedicada ao Planning.
// Em DEV aceita certificados self-signed (HTTPS local).
const http = axios.create({
    httpsAgent: isDev ? new https.Agent({ rejectUnauthorized: false }) : undefined
});

// Algoritmos de escalonamento atualmente suportados.
// No futuro podem ser adicionados: genetic, auto, etc.
export type PlanningAlgorithm = 'optimal' | 'heuristic';

/**
 * Resolve o endpoint relativo do Planning consoante
 * o algoritmo de escalonamento selecionado.
 *
 * @param algorithm Algoritmo pretendido
 * @returns Endpoint relativo correspondente
 */
function resolveEndpoint(algorithm: PlanningAlgorithm): string {
    const rel = config.planning.endpoints[algorithm];
    if (!rel) {
        throw new Error(`Unsupported planning algorithm ${algorithm}`);
    }
    return config.planning.scheduleRoute + rel;
}

/**
 * Constrói o valor do header Authorization.
 *
 * Regras:
 *  - Se já começar por "Bearer ", é usado tal como está.
 *  - Se tiver o formato típico de um JWT (3 partes separadas por '.'),
 *    é automaticamente prefixado com "Bearer ".
 *  - Caso contrário, assume-se modo DEV e o valor é tratado como
 *    email ou username, conforme o AuthHandler do Sprint B.
 *
 * @param auth Valor bruto de autenticação
 * @returns Valor final do header Authorization
 */
function buildAuthorizationValue(auth?: string): string | undefined {
    if (!auth) return undefined;

    const raw = auth.trim();
    if (!raw) return undefined;

    if (/^Bearer\s+/i.test(raw)) return raw;

    // Parece ser um Token JWT 
    if (raw.split('.').length === 3) return `Bearer ${raw}`;

    // Modo DEV: email ou username
    return raw;
}

/**
 * Invoca o módulo de Planning para gerar o plano diário
 * de operações para uma determinada data.
 *
 * @param date Data alvo (YYYY-MM-DD)
 * @param algorithm Algoritmo de escalonamento a utilizar
 * @param authToken Token JWT ou identificador DEV (email/username)
 * @returns Plano diário gerado pelo Planning
 */
export async function callPlanningDaily(
    date: string,
    algorithm: PlanningAlgorithm,
    authToken?: string
): Promise<DailyPlanDto> {

    const payload: ScheduleDailyRequestDto = { date };
    const url = `${config.planning.baseUrl}${resolveEndpoint(algorithm)}`;

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    
    const authValue = buildAuthorizationValue(authToken);
    if (authValue) {
        headers.Authorization = authValue;
    }

    logger.info(
        `Calling Planning API, url=${url}, date=${date}, algorithm=${algorithm}`
    );

    const response = await http.post<DailyPlanDto>(url, payload, { headers });

    const data = response.data;
    
    // Normalização defensiva dos Arrays Opcionais !!!
    return {
        ...data,
        assignments: data.assignments ?? [],
        warnings: data.warnings ?? []
    };
}