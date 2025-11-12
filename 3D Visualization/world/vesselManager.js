import { Loader } from '../core/loader.js';

export class VesselManager {
    constructor(scene) {
        this.scene = scene;
        this.loader = new Loader();
    }

    async load(path, position = { x: 0, y: 0, z: 0 }) {
        try {
            const ship = await this.loader.loadGLB(path);
            ship.position.set(position.x, position.y, position.z);
            ship.traverse(o => o.isMesh && (o.castShadow = o.receiveShadow = true));
            this.scene.add(ship);
            console.log('✅ Vessel loaded:', path);
        } catch (err) {
            console.error('❌ Failed to load vessel:', err);
        }
    }
}
