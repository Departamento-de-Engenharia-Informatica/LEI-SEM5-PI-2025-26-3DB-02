import * as THREE from 'three';
import { OrbitControls } from 'controls';
import * as TWEEN from '@tweenjs/tween.js';

export class App {
    constructor() {
        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(window.devicePixelRatio);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.outputColorSpace = THREE.SRGBColorSpace; // r168+
        this.renderer.setClearColor(0x87ceeb); // sky color so you don't see pure black
        document.body.appendChild(this.renderer.domElement);

        // Scene
        this.scene = new THREE.Scene();
        // optional: also set background in case clearColor is overridden
        this.scene.background = new THREE.Color(0x87ceeb);

        // Camera
        this.camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 8000);
        this.camera.position.set(200, 120, 300);

        // Controls
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;

        // Look at the origin (where you’re placing containers side-by-side)
        const center = new THREE.Vector3(0, 0, 0);
        this.controls.target.copy(center);
        this.camera.lookAt(center);

        // --- SAFE FALLBACK LIGHTS (so you see *something* even if your world forgets to add lights)
        const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.7);
        hemi.position.set(0, 200, 0);
        this.scene.add(hemi);

        const sun = new THREE.DirectionalLight(0xffffff, 0.9);
        sun.position.set(200, 400, -200);
        sun.castShadow = true;
        this.scene.add(sun);

        // --- DEBUG HELPERS (you can remove later)
        const grid = new THREE.GridHelper(500, 50);
        this.scene.add(grid);
        const axes = new THREE.AxesHelper(100);
        this.scene.add(axes);

        // Raycasting (Object Picking)
        this.raycaster = new THREE.Raycaster();
        this.pointer = new THREE.Vector2();
        this.INTERSECTED = null; // Objeto atualmente destacado
        this.SELECTED = null;    // Objeto atualmente selecionado (clicado)

        // Event Listeners
        window.addEventListener('resize', () => this.onResize());
        this.renderer.domElement.addEventListener('click', (event) => this.onPointerClick(event));
        this.renderer.domElement.addEventListener('pointermove', (event) => this.onPointerMove(event));
        
        // Resize
        window.addEventListener('resize', () => this.onResize());

        // Basic error logging to catch 404s, etc.
        window.addEventListener('error', (e) => console.error('Global error:', e.error || e.message));
        window.addEventListener('unhandledrejection', (e) => console.error('Unhandled promise rejection:', e.reason));
    }

    // --- Nova Função: Lógica de Picking no Click ---
    onPointerClick(event) {
        // Calcula as coordenadas do ponteiro normalizadas (de -1 a +1)
        this.pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.pointer.y = - (event.clientY / window.innerHeight) * 2 + 1;

        // 1. Atualizar o raycaster com a câmara e as coordenadas do ponteiro
        this.raycaster.setFromCamera(this.pointer, this.camera);

        // 2. Calcular os objetos que intersetam o raio
        // Use a cena inteira. Poderia ser otimizado para subconjuntos se necessário.
        const intersects = this.raycaster.intersectObjects(this.scene.children, true);

        if (intersects.length > 0) {
            // O primeiro objeto intersetado é o mais próximo
            const hitObject = intersects[0].object;

            // Encontre o objeto raiz que representa a "instalação" (Dock, Storage Area, etc.)
            // Isso depende da sua estrutura de cena. Aqui, assumimos que o objeto raiz
            // que queremos selecionar tem uma propriedade 'userData.selectable' definida.
            let selectableObject = hitObject;
            while (selectableObject && !selectableObject.userData.selectable) {
                selectableObject = selectableObject.parent;
            }

            if (selectableObject && selectableObject.userData.selectable) {
                // Selecionar o novo objeto
                this.setSelectedObject(selectableObject);

                // Requisito: Mover a câmara
                this.focusCameraOn(selectableObject);
            }
        } else {
            // Se clicar no vazio, deselecionar
            this.setSelectedObject(null);
        }
    }

    // --- Nova Função: Gerir a Seleção e Feedback Visual ---
    setSelectedObject(newObject) {
        if (this.SELECTED === newObject) {
            // Clicar novamente no mesmo objeto deseleciona
            this.SELECTED = null;
        } else {
            this.SELECTED = newObject;
        }

        // 1. Remover feedback visual do anterior (se houver)
        if (this.INTERSECTED && this.INTERSECTED.material) {
            // Restaura o material original (isto é simplificado - ver Notas)
            this.INTERSECTED.material.emissive.setHex(0x000000);
            this.INTERSECTED = null;
        }

        // 2. Aplicar feedback visual (realce/outline) ao selecionado
        if (this.SELECTED) {
            // Para simplicidade, usamos o objeto hit (que pode ser a malha interna)
            // No caso de múltiplos filhos, você precisaria de um EffectComposer com OutlinePass.
            // Para feedback *básico*, podemos usar a emissividade:
            this.SELECTED.traverse(child => {
                if (child.isMesh) {
                    child.material.emissive.setHex(0x228B22); // Verde para seleção
                }
            });
            // Definimos o selecionado como o INTERSECTED para remover o realce no próximo clique fora
            this.INTERSECTED = this.SELECTED.children.find(c => c.isMesh) || this.SELECTED;
        }
    }

    // --- Nova Função: Mover a Câmara Horizontalmente ---
    focusCameraOn(targetObject) {
        // 1. Calcular o centro do objeto (Bounding Box)
        const box = new THREE.Box3().setFromObject(targetObject);
        const center = box.getCenter(new THREE.Vector3());

        // 2. Calcular a nova posição do alvo de controle (target)
        // O foco é no centro do objeto (X, Z), mas a altura (Y) é 0 ou o plano do chão.
        const newTarget = new THREE.Vector3(center.x, this.controls.target.y, center.z);

        // 3. Animar o TARGET de OrbitControls
        const currentTarget = this.controls.target.clone();

        new TWEEN.Tween(currentTarget)
            .to(newTarget, 500) // 500ms de duração
            .easing(TWEEN.Easing.Quadratic.Out)
            .onUpdate(() => {
                this.controls.target.copy(currentTarget);
            })
            .onComplete(() => {
                // Atualizar a câmara após a animação
                this.controls.update();
            })
            .start();
    }
    onResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    start() {
        const loop = () => {
            TWEEN.update(time);
            this.controls.update();
            this.renderer.render(this.scene, this.camera);
            requestAnimationFrame(loop);
        };
        loop();
    }
}
