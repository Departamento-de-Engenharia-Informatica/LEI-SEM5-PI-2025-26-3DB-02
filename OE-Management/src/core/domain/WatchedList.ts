/**
 * WatchedList.
 *
 * Lista com suporte para tracking de alterações.
 * Útil quando se quiser saber o que foi adicionado ou removido,
 * por exemplo para eventos de domínio ou sincronização com persistência.
 *
 * Implementação mínima.
 */

export abstract class WatchedList<T> {
    private currentItems: T[];
    private initialItems: T[];
    private added: T[] = [];
    private removed: T[] = [];

    constructor(initialItems: T[] = []) {
        this.initialItems = [...initialItems];
        this.currentItems = [...initialItems];
    }

    /**
     * Define como comparar itens (por exemplo, por ID).
     */
    protected abstract compareItems(a: T, b: T): boolean;

    /**
     * Retorna os itens atuais.
     */
    public getItems(): T[] {
        return [...this.currentItems];
    }

    /**
     * Adiciona um item e regista a alteração.
     */
    public add(item: T): void {
        const exists = this.currentItems.some(i => this.compareItems(i, item));
        if (exists) return;

        this.currentItems.push(item);

        const wasInitiallyThere = this.initialItems.some(i => this.compareItems(i, item));
        if (!wasInitiallyThere) this.added.push(item);

        this.removed = this.removed.filter(i => !this.compareItems(i, item));
    }

    /**
     * Remove um item e regista a alteração.
     */
    public remove(item: T): void {
        const exists = this.currentItems.some(i => this.compareItems(i, item));
        if (!exists) return;

        this.currentItems = this.currentItems.filter(i => !this.compareItems(i, item));

        const wasInitiallyThere = this.initialItems.some(i => this.compareItems(i, item));
        if (wasInitiallyThere) this.removed.push(item);

        this.added = this.added.filter(i => !this.compareItems(i, item));
    }

    /**
     * Itens adicionados desde o início.
     */
    public getNewItems(): T[] {
        return [...this.added];
    }

    /**
     * Itens removidos desde o início.
     */
    public getRemovedItems(): T[] {
        return [...this.removed];
    }
}
