// Valida pedidos relacionados com Operation Plans (OEM)
// Usa celebrate + Joi (versão interna do celebrate)
import { celebrate, Segments, Joi } from 'celebrate';

/**
 * Validação do pedido de pré-visualização de Operation Plans.
 *
 * Este endpoint gera um plano diário no módulo de Planning
 * e devolve o resultado ao cliente, sem persistir ainda
 * na base de dados do OEM.
 */
export const previewDailyPlanValidator = celebrate({
    [Segments.BODY]: Joi.object({
        /**
         * Dia para o qual se pretende gerar o plano.
         * Formato obrigatório: YYYY-MM-DD
         */
        date: Joi.string()
            .pattern(/^\d{4}-\d{2}-\d{2}$/)
            .required()
            .messages({
                'string.pattern.base': 'O campo date tem de estar no formato YYYY-MM-DD.',
                'any.required': 'O campo date é obrigatório.'
            }),

        /**
         * Algoritmo de planeamento a utilizar.
         * Neste momento apenas estão disponíveis os algoritmos do Sprint B.
         */
        algorithm: Joi.string()
            .valid('optimal', 'heuristic')
            .required()
            .messages({
                'any.only': 'O campo algorithm tem de ser optimal ou heuristic.',
                'any.required': 'O campo algorithm é obrigatório.'
            }),

        /**
         * Informação de autenticação em modo de desenvolvimento.
         * Pode ser um email ou username conhecido pelo sistema.
         * Em produção será substituído por um JWT válido.
         */
        auth: Joi.string().min(1).optional()
    }).required()
});
