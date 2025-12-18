/**
 * Utilitários de texto.
 */
export class TextUtil {
    static isEmpty(value?: string): boolean {
        return !value || value.trim().length === 0;
    }
}
