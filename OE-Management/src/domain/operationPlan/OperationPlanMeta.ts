/**
 * Metadados para auditoria de Operation Plans.
 * É aqui que vais guardar creationDate, author e algorithmUsed quando persistires.
 */
export interface OperationPlanMeta {
    creationDateUtc: string;
    author: string;
    algorithmUsed: string;
}
