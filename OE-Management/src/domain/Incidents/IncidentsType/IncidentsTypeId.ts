/**
 * Custom ID helper for IncidentTypes, similar to IncidentsId.
 * Example format: T-INC0001
 */
export class IncidentsTypeId {
    private constructor(public readonly value: string) {}

    /** Returns the raw string value */
    public getValue(): string {
        return this.value;
    }

    /**
     * Factory method to create a new IncidentsTypeId.
     * Behavior:
     * - If an id is provided in the exact format T-INC0001, it is used as-is
     * - If an id is provided but not in the exact format, we normalize it to T-INC#### (digits extracted)
     * - If no id is provided, we generate a new random T-INC#### id
     *
     * @param existing Optional existing code
     */
    public static create(existing?: string): IncidentsTypeId {
        const raw = (existing ?? "").toString().trim();

        // If caller provided nothing, generate
        if (!raw) {
            return new IncidentsTypeId(IncidentsTypeId.generateCustom());
        }

        // If already valid, keep it exactly (critical for bootstrap consistency)
        if (IncidentsTypeId.isValid(raw)) {
            return new IncidentsTypeId(raw);
        }

        // Otherwise normalize to the canonical format
        return new IncidentsTypeId(IncidentsTypeId.normalize(raw));
    }

    /**
     * Validates the exact expected format: T-INC followed by 4 digits.
     */
    private static isValid(id: string): boolean {
        return /^T-INC\d{4}$/.test(id);
    }

    /**
     * Normalizes any raw string into the proper T-INC format.
     * Extracts digits and pads them to 4 characters.
     *
     * Examples:
     * - "5" -> "T-INC0005"
     * - "INC12" -> "T-INC0012"
     * - "T-INC1" -> "T-INC0001"
     */
    private static normalize(raw: string): string {
        const digits = raw.replace(/\D/g, "");
        const n = digits ? parseInt(digits, 10) : 1;

        // clamp to 0..9999 just to avoid weird huge numbers
        const clamped = Math.max(0, Math.min(9999, n));

        return `T-INC${clamped.toString().padStart(4, "0")}`;
    }

    /**
     * Generates a random T-INC code.
     */
    private static generateCustom(): string {
        const n = Math.floor(Math.random() * 10000);
        return `T-INC${n.toString().padStart(4, "0")}`;
    }
}
