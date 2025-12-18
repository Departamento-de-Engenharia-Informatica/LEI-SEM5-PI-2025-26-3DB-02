/**
 * Value Object.
 *
 * Um value object é imutável e é comparado pelo seu valor,
 * não por identidade.
 */

export abstract class ValueObject<TProps> {
    protected readonly props: TProps;

    constructor(props: TProps) {
        this.props = Object.freeze(props);
    }

    /**
     * Compara value objects por valor (shallow).
     */
    equals(vo?: ValueObject<TProps> | null): boolean {
        if (vo === null || vo === undefined) return false;
        if (vo === this) return true;

        return JSON.stringify(this.props) === JSON.stringify(vo.props);
    }
}
