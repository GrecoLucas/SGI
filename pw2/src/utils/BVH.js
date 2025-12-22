import * as THREE from 'three';

/**
 * A simple Bounding Volume Hierarchy (BVH) for 3D objects (not triangles).
 * Used for accelerating spatial queries like collision detection, raycasting, and neighbor search.
 */
export class BVHNode {
    constructor() {
        this.boundingBox = new THREE.Box3();
        this.left = null;
        this.right = null;
        this.objects = []; // Only leaf nodes have objects
        this.isLeaf = false;
    }

    reset() {
        this.boundingBox.makeEmpty();
        this.left = null;
        this.right = null;
        this.objects = [];
        this.isLeaf = false;
    }
}

class BVHNodePool {
    constructor(initialSize = 2048) {
        this.pool = [];
        this.index = 0;
        for (let i = 0; i < initialSize; i++) {
            this.pool.push(new BVHNode());
        }
    }

    get() {
        if (this.index >= this.pool.length) {
            // Expand pool
            const oldSize = this.pool.length;
            for (let i = 0; i < oldSize; i++) {
                this.pool.push(new BVHNode());
            }
        }
        const node = this.pool[this.index++];
        node.reset();
        return node;
    }

    reset() {
        this.index = 0;
    }
}

export class BVH {
    constructor(maxObjectsPerLeaf = 4) {
        this.root = null;
        this.maxObjectsPerLeaf = maxObjectsPerLeaf;
        this.objects = [];
        this.nodePool = new BVHNodePool();
        
        // Reusable temporaries to reduce GC
        this._tempVec = new THREE.Vector3();
        this._tempBox = new THREE.Box3();
        this._itemsCache = []; // Reuse item objects
    }

    /**
     * Clears the BVH, removing all objects and resetting the tree.
     */
    clear() {
        this.root = null;
        this.objects = [];
        this.nodePool.reset();
    }

    /**
     * Builds the BVH from an array of Object3D instances.
     * Each object MUST have a valid world position.
     * We compute a bounding box for each object.
     * @param {Array<THREE.Object3D>} objects 
     */
    build(objects) {
        this.objects = objects;
        this.nodePool.reset();
        
        if (objects.length === 0) {
            this.root = null;
            return;
        }

        // Ensure cache is large enough
        while (this._itemsCache.length < objects.length) {
            this._itemsCache.push({
                obj: null,
                box: new THREE.Box3(),
                center: new THREE.Vector3()
            });
        }

        // Pre-compute bounding boxes for all objects
        const activeItems = [];
        for (let i = 0; i < objects.length; i++) {
            const obj = objects[i];
            const item = this._itemsCache[i];
            item.obj = obj;
            
            // Try to get a precise bounding box
            // @ts-ignore
            if (obj.geometry && obj.geometry.boundingBox) {
                // @ts-ignore
                item.box.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
            } else if (obj.userData.radius) {
                // Fast approximation using radius
                const r = obj.userData.radius;
                // Use world position directly
                obj.getWorldPosition(this._tempVec);
                item.box.setFromCenterAndSize(this._tempVec, this._tempVec.set(r*2, r*2, r*2)); 

                const size = 2 * r;
                item.box.min.set(this._tempVec.x - r, this._tempVec.y - r, this._tempVec.z - r);
                item.box.max.set(this._tempVec.x + r, this._tempVec.y + r, this._tempVec.z + r);
            } else {
                // Fallback: compute from object (slower, but accurate for Groups like Submarine)
                item.box.setFromObject(obj);
            }
            
            // Expand slightly for safety
            item.box.expandByScalar(0.1);
            item.box.getCenter(item.center);

            activeItems.push(item);
        }

        this.root = this._buildRecursive(activeItems);
    }

    _buildRecursive(items) {
        const node = this.nodePool.get();

        // Compute bounding box for this node (union of all items)
        for (const item of items) {
            node.boundingBox.union(item.box);
        }

        // Leaf condition
        if (items.length <= this.maxObjectsPerLeaf) {
            node.isLeaf = true;
            node.objects = items; 
            return node;
        }

        // Split strategy: Longest Axis
        const size = this._tempVec;
        node.boundingBox.getSize(size);
        let axis = 'x';
        if (size.y > size.x && size.y > size.z) axis = 'y';
        if (size.z > size.x && size.z > size.y) axis = 'z';

        // Sort items along axis
        // Note: Array.sort allocates. For max perf we should avoid it, but this is better than before.
        items.sort((a, b) => a.center[axis] - b.center[axis]);

        // Split in half
        const mid = Math.floor(items.length / 2);
        // slice allocates new arrays. 
        // Optimization: We could pass indices, but that requires significant refactoring.
        // For now, the NodePool is the biggest win.
        const leftItems = items.slice(0, mid);
        const rightItems = items.slice(mid);

        node.left = this._buildRecursive(leftItems);
        node.right = this._buildRecursive(rightItems);

        return node;
    }

    /**
     * Find all objects whose bounding box intersects the given searchBox.
     * @param {THREE.Box3} searchBox 
     * @param {Array} results - optional array to store results
     * @returns {Array}
     */
    query(searchBox, results = []) {
        this._queryRecursive(this.root, searchBox, results);
        return results;
    }

    _queryRecursive(node, searchBox, results) {
        if (!node) return;

        if (!searchBox.intersectsBox(node.boundingBox)) return;

        if (node.isLeaf) {
            for (const item of node.objects) {
                // Check individual object box
                if (searchBox.intersectsBox(item.box)) {
                    results.push(item.obj);
                }
            }
        } else {
            this._queryRecursive(node.left, searchBox, results);
            this._queryRecursive(node.right, searchBox, results);
        }
    }

    /**
     * Raycast against the BVH.
     * @param {THREE.Raycaster} raycaster 
     * @returns {Array} Array of intersections (standard Three.js format)
     */
    raycast(raycaster) {
        const intersects = [];
        this._raycastRecursive(this.root, raycaster, intersects);
        // Sort by distance
        intersects.sort((a, b) => a.distance - b.distance);
        return intersects;
    }

    _raycastRecursive(node, raycaster, intersects) {
        if (!node) return;

        if (!raycaster.ray.intersectsBox(node.boundingBox)) return;

        if (node.isLeaf) {
            for (const item of node.objects) {
                // Check intersection with the object's specific bounding box
                if (raycaster.ray.intersectsBox(item.box)) {
                    const intersectionPoint = new THREE.Vector3();
                    raycaster.ray.intersectBox(item.box, intersectionPoint);
                    const distance = intersectionPoint.distanceTo(raycaster.ray.origin);
                    
                    intersects.push({
                        distance: distance,
                        point: intersectionPoint,
                        object: item.obj
                    });
                }
            }
        } else {
            this._raycastRecursive(node.left, raycaster, intersects);
            this._raycastRecursive(node.right, raycaster, intersects);
        }
    }
}
