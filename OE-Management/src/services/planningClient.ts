// Cliente HTTP para o serviço Planning, com seleção do algoritmo.
// Suporta autenticação via JWT (Bearer) e, em ambiente de desenvolvimento,
// aceita também o valor simples (email ou username) para o AuthHandler do Sprint B.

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
 *  1) Se já começar por "Bearer ", mantém.
 *  2) Se tiver o formato típico de JWT (3 partes separadas por '.'), prefixa com "Bearer ".
 *  3) Caso contrário, assume um valor de autenticação DEV (email ou username),
 *  para o AuthHandler usado durante o desenvolvimento.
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
    
    // Normalização dos Arrays Opcionais, para evitar nulls e simplificar o consumo a jusante !!!
    return {
        ...data,
        assignments: data.assignments ?? [],
        warnings: data.warnings ?? []
    };
}