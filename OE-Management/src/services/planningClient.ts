/**
 * Cliente HTTP do Planning.
 *
 * Responsabilidades:
 *  - Comunicar com o módulo Planning via HTTP
 *  - Permitir seleção de algoritmo (Sprint B agora, Sprint C depois)
 *  - Suportar autenticação por JWT (Bearer) ou modo DEV (email ou username)
 *
 * Nota:
 *  - Em ambiente DEV, ignora certificados autoassinados para facilitar integração local.
 */

import axios, { AxiosInstance } from 'axios';
import https from 'https';
import config from '../config';
import Logger from '../loaders/logger';
import { DailyPlanDto, ScheduleDailyRequestDto } from '../dataschema/operationPlanDto';
import { IPlanningClient } from './IRepos/IPlanningClient';

/**
 * Algoritmos de escalonamento atualmente suportados.
 * Quando as USs de IARTI estiverem prontas (Sprint C), adiciona-se aqui:
 *  - genetic
 *  - auto
 */
export type PlanningAlgorithm = 'optimal' | 'heuristic';

/**
 * Constrói o valor do header Authorization.
 *
 * Regras:
 *  1) Se já começar por "Bearer ", mantém.
 *  2) Se tiver o formato típico de JWT (3 partes separadas por '.'), prefixa com "Bearer ".
 *  3) Caso contrário, assume um valor de autenticação DEV (email ou username).
 *
 * @param auth Valor bruto de autenticação.
 * @returns Valor final do header Authorization, ou undefined se vazio.
 */
function buildAuthorizationValue(auth?: string): string | undefined {
    if (!auth) return undefined;

    const raw = auth.trim();
    if (!raw) return undefined;

    if (/^Bearer\s+/i.test(raw)) return raw;

    if (raw.split('.').length === 3) return `Bearer ${raw}`;

    return raw;
}

/**
 * Implementação concreta do cliente de Planning.
 * Implementa a interface IPlanningClient para permitir troca de implementação no futuro.
 */
export class PlanningClient implements IPlanningClient {
    private readonly http: AxiosInstance;

    /**
     * Inicializa o cliente HTTP.
     * Em DEV, ignora certificados autoassinados (https).
     */
    constructor() {
        const isDev = process.env.NODE_ENV !== 'production';
        this.http = axios.create({
            httpsAgent: isDev ? new https.Agent({ rejectUnauthorized: false }) : undefined
        });
    }

    /**
     * Resolve o endpoint relativo do algoritmo selecionado.
     * Aqui é onde vais ligar os novos algoritmos do Sprint C quando existirem.
     *
     * @param algorithm Algoritmo escolhido.
     * @returns Rota completa relativa, incluindo o prefixo do Planning scheduleRoute.
     */
    private resolveEndpoint(algorithm: PlanningAlgorithm): string {
        const rel = config.planning.endpoints[algorithm];
        if (!rel) throw new Error(`Unsupported planning algorithm ${algorithm}`);
        return config.planning.scheduleRoute + rel;
    }

    /**
     * Pede ao Planning a geração de um plano diário.
     *
     * @param date Dia alvo (YYYY-MM-DD).
     * @param algorithm Algoritmo a executar no Planning.
     * @param authToken JWT (Bearer) ou modo DEV (email ou username).
     * @returns DailyPlanDto devolvido pelo Planning.
     */
    async callDaily(
        date: string,
        algorithm: PlanningAlgorithm,
        authToken?: string
    ): Promise<DailyPlanDto> {
        const payload: ScheduleDailyRequestDto = { date };
        const url = `${config.planning.baseUrl}${this.resolveEndpoint(algorithm)}`;

        const headers: Record<string, string> = { 'Content-Type': 'application/json' };
        const authValue = buildAuthorizationValue(authToken);
        if (authValue) headers.Authorization = authValue;

        Logger.info(`Calling Planning API, url=${url}, date=${date}, algorithm=${algorithm}`);

        const response = await this.http.post<DailyPlanDto>(url, payload, { headers });
        const data = response.data;

        return {
            ...data,
            assignments: data.assignments ?? [],
            warnings: data.warnings ?? []
        };
    }
}
