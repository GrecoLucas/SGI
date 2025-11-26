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
}

export class BVH {
    constructor(maxObjectsPerLeaf = 4) {
        this.root = null;
        this.maxObjectsPerLeaf = maxObjectsPerLeaf;
        this.objects = [];
    }

    /**
     * Builds the BVH from an array of Object3D instances.
     * Each object MUST have a valid world position.
     * We compute a bounding box for each object.
     * @param {Array<THREE.Object3D>} objects 
     */
    build(objects) {
        this.objects = objects;
        if (objects.length === 0) {
            this.root = null;
            return;
        }

        // Pre-compute bounding boxes for all objects to avoid re-computing during build
        const items = [];
        for (let i = 0; i < objects.length; i++) {
            const obj = objects[i];
            const box = new THREE.Box3();
            
            // Try to get a precise bounding box
            // @ts-ignore
            if (obj.geometry) {
                // @ts-ignore
                if (!obj.geometry.boundingBox) obj.geometry.computeBoundingBox();
                // @ts-ignore
                box.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
            } else {
                // Fallback for objects without geometry (e.g. Groups) or use a default size
                // For boids/fish, we can approximate with a small sphere/box around position
                const radius = obj.userData.radius || 1.0; 
                box.setFromCenterAndSize(obj.position, new THREE.Vector3(radius*2, radius*2, radius*2));
            }
            
            // Expand slightly for safety
            box.expandByScalar(0.1);

            items.push({
                obj: obj,
                box: box,
                center: box.getCenter(new THREE.Vector3())
            });
        }

        this.root = this._buildRecursive(items);
    }

    _buildRecursive(items) {
        const node = new BVHNode();

        // Compute bounding box for this node (union of all items)
        for (const item of items) {
            node.boundingBox.union(item.box);
        }

        // Leaf condition
        if (items.length <= this.maxObjectsPerLeaf) {
            node.isLeaf = true;
            node.objects = items.map(i => i.obj);
            return node;
        }

        // Split strategy: Longest Axis
        const size = new THREE.Vector3();
        node.boundingBox.getSize(size);
        let axis = 'x';
        if (size.y > size.x && size.y > size.z) axis = 'y';
        if (size.z > size.x && size.z > size.y) axis = 'z';

        // Sort items along axis
        items.sort((a, b) => a.center[axis] - b.center[axis]);

        // Split in half
        const mid = Math.floor(items.length / 2);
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
            for (const obj of node.objects) {
                // We already checked the node box, but we can check individual object box if we stored it.
                // For now, just return the object as a candidate.
                results.push(obj);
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
            for (const obj of node.objects) {
                // Use standard Three.js raycast for the object
                // Note: This might be slow if the object is complex. 
                // We assume 'obj' has a raycast method (Mesh, Group, etc.)
                const objIntersects = [];
                obj.raycast(raycaster, objIntersects);
                for (const hit of objIntersects) {
                    intersects.push(hit);
                }
            }
        } else {
            this._raycastRecursive(node.left, raycaster, intersects);
            this._raycastRecursive(node.right, raycaster, intersects);
        }
    }
}
