/**
 * Custom ID helper for Incident, similar to OperationPlanId.
 * Example format: INC-0001
 */
export class IncidentsId {
    private constructor(public readonly value: string) {}

    public static create(existing?: string): IncidentsId {
        if (existing && existing.startsWith("INC-")) return new IncidentsId(existing);

        if (existing && existing.length > 30) {
            return new IncidentsId(IncidentsId.generateCustom());
        }

        if (!existing || existing.trim() === "") {
            return new IncidentsId(IncidentsId.generateCustom());
        }

        return new IncidentsId(IncidentsId.normalize(existing));
    }

    private static normalize(raw: string): string {
        const digits = raw.replace(/\D/g, "");
        const n = digits ? parseInt(digits, 10) : 1;
        return `INC-${n.toString().padStart(4, "0")}`;
    }

    private static generateCustom(): string {
        const n = Math.floor(Math.random() * 9999) + 1;
        return `INC-${n.toString().padStart(4, "0")}`;
    }
}
