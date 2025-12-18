/**
 * Result pattern.
 * Normaliza sucesso e erro sem lançar exceções em tudo.
 */
export class Result<T> {
    public isSuccess: boolean;
    public isFailure: boolean;
    public error?: string;
    private _value?: T;

    private constructor(isSuccess: boolean, error?: string, value?: T) {
        this.isSuccess = isSuccess;
        this.isFailure = !isSuccess;
        this.error = error;
        this._value = value;
    }

    /**
     * Retorna o valor em caso de sucesso.
     */
    public getValue(): T {
        if (!this.isSuccess || this._value === undefined) {
            throw new Error('Tentativa de obter valor de um Result falhado.');
        }
        return this._value;
    }

    /**
     * Cria um Result de sucesso.
     */
    public static ok<U>(value?: U): Result<U> {
        return new Result<U>(true, undefined, value);
    }

    /**
     * Cria um Result de falha.
     */
    public static fail<U>(error: string): Result<U> {
        return new Result<U>(false, error);
    }
}