# Project Defense Preparation Guide

This document outlines likely questions and "live coding" requests you might face during your defense, based on the current implementation of your project.

## 1. Underwater Scene Setup

**Context:** The scene is orchestrated by `Contents.js`, which initializes the `Aquarium`, `Lights`, and `Submarine`. The `App.js` sets up the `THREE.Scene`, `Renderer`, and `CameraManager`.

### Likely Questions
*   **"How is your scene graph organized?"**
    *   *Answer:* The `App` class holds the main `scene`. `Contents` adds high-level objects like `Aquarium` (which contains walls, water, terrain, life), `Submarine`, and `Lights`.
*   **"How do you handle the switching between different cameras?"**
    *   *Answer:* I use a `CameraManager` class that stores a dictionary of cameras (`FreeFly`, `Underwater`, `Aquarium`, etc.). The `setActiveCamera` method updates the `activeCamera` reference, handles orbit controls, and resizes the view.
*   **"How are shadows enabled in your scene?"**
    *   *Answer:* In `App.js`, `renderer.shadowMap.enabled` is set to `true` (using `PCFSoftShadowMap`). Objects like walls and the submarine are set to `castShadow` and `receiveShadow`.

### Live Coding Requests
*   **"Disable the shadows to see the performance difference."**
    *   *Action:* Go to `src/core/App.js` inside `init()` and set `this.renderer.shadowMap.enabled = false;`.
*   **"Change the background color of the scene when we are NOT underwater."**
    *   *Action:* Go to `src/core/App.js` inside `init()` and change `this.scene.background = new THREE.Color(0x101010);` to something else, or modify `CameraManager.js` in the `else` block of `checkUnderwaterEffect`.

---

## 2. Underwater Fog

**Context:** The fog effect is managed in `src/core/CameraManager.js` within the `checkUnderwaterEffect` method. It uses `THREE.FogExp2`.

### Likely Questions
*   **"How do you detect when the camera is underwater?"**
    *   *Answer:* In `CameraManager.js`, `checkUnderwaterEffect` checks if the active camera is explicitly type 'underwater' OR if the camera's position is inside the aquarium's bounding box using `isCameraInsideAquarium`.
*   **"Why did you use `FogExp2` instead of linear `Fog`?"**
    *   *Answer:* `FogExp2` creates a more realistic exponential density falloff, which better mimics how light is absorbed in deep water compared to linear fog.
*   **"How is the transition handled?"**
    *   *Answer:* It's an immediate switch. When inside, `scene.fog` is set and `scene.background` changes to a dark blue. When outside, `scene.fog` is removed and background resets.

### Live Coding Requests
*   **"Make the water look like toxic waste (green)."**
    *   *Action:* In `src/core/CameraManager.js`, inside `checkUnderwaterEffect`, change the fog color `0x0f4c81` to a green hex (e.g., `0x00ff00`) and the background color `0x041630` to a dark green.
*   **"The water is too clear. Make the fog much denser."**
    *   *Action:* In `src/core/CameraManager.js`, change `this.options.underwaterFogDensity` default value (e.g., from `0.02` to `0.05`) OR use the GUI (Camera -> underwater fog).
*   **"Disable the fog effect completely."**
    *   *Action:* Comment out the `this.scene.fog = ...` line in `CameraManager.js`.

---

## 3. Water Surface Simulation

**Context:** Implemented in `src/objects/Water.js`. It uses a `THREE.PlaneGeometry` with a `ShaderMaterial` for the surface and a `BoxGeometry` with `MeshPhysicalMaterial` for the volume.

### Likely Questions
*   **"How are the waves animated?"**
    *   *Answer:* I use a custom Vertex Shader in `Water.js`. It displaces the `z` position of vertices using a sum of three sine waves with different frequencies and speeds, driven by a `time` uniform.
*   **"What is the purpose of the `waterVolumeMesh`?"**
    *   *Answer:* The surface mesh only renders the top layer. The `waterVolumeMesh` uses `MeshPhysicalMaterial` with `transmission` and `ior` (Index of Refraction) to simulate the physical volume of water, handling refraction and tinting of objects behind it.
*   **"Explain the `varying vec3 vPosition` in your shader."**
    *   *Answer:* It passes the vertex position from the vertex shader to the fragment shader, though in this specific simple shader, it's not heavily used in the fragment stage (which just sets a solid color).

### Live Coding Requests
*   **"Make the waves much higher/rougher."**
    *   *Action:* In `src/objects/Water.js`, increase `this._waveHeight` (e.g., to `0.5`) or use the GUI (Water -> waveHeight).
*   **"Speed up the wave animation."**
    *   *Action:* In `src/objects/Water.js`, increase `this._waveSpeed` or use the GUI.
*   **"Change the water surface color to red."**
    *   *Action:* In `src/objects/Water.js`, change `waterColor` uniform or use the GUI.

---

## 4. Water "Cube" & Walls

**Context:** The "cube" is formed by `AquariumWalls.js` (glass panels) and the `Water.js` volume.

### Likely Questions
*   **"How do you create the glass effect for the aquarium walls?"**
    *   *Answer:* In `AquariumWalls.js`, I use `THREE.MeshPhysicalMaterial` with `transmission` (or low opacity), `metalness`, `roughness: 0`, and `reflectivity` to simulate glass.
*   **"How do you ensure the water stays inside the walls?"**
    *   *Answer:* The `Water` geometry dimensions are calculated in `Water.js` (`build` method) by subtracting the wall `thickness` from the total width/depth (`w - 2 * t`).

### Live Coding Requests
*   **"Remove the glass walls so we just see the water floating."**
    *   *Action:* In `src/objects/Aquarium.js`, call `this.walls.setVisible(false)` or use the GUI (Visibility -> walls).
*   **"The glass is too opaque. Make it perfectly clear."**
    *   *Action:* In `src/objects/AquariumWalls.js`, inside `GlassMaterial`, reduce `opacity` (e.g., to `0.0`) or ensure `transmission` is high if used.

---

## 5. Level of Detail (LOD)

**Context:** The LOD system is manually implemented in `src/objects/Aquarium.js` (methods `updateLOD` and `updateParticlesLOD`). It does NOT use the standard `THREE.LOD` class for the main entities.

### Likely Questions
*   **"How is LOD implemented for the fish?"**
    *   *Answer:* It uses a distance-based check in `Aquarium.js`. When the camera is far away (> 65 units), it switches the shoals to use `ComplexFish` (procedural, lower polygon count). When close, it rebuilds them using `BlenderFish` (imported GLB model).
*   **"Why do you rebuild the entire shoal instead of using `THREE.LOD` per fish?"**
    *   *Answer:* `THREE.LOD` works on a per-object basis. With hundreds of fish, checking distance for every single fish every frame is expensive. My approach checks the distance once for the entire aquarium and swaps the *class* used by the shoals. While rebuilding is heavy, it only happens once when crossing the threshold.
*   **"How does the particle LOD work?"**
    *   *Answer:* For `MarineSnow` and `BubbleSystem`, when the camera is far away, I reduce the particle count by 50% (setting a factor of 0.5) to save on vertex processing.

### Live Coding Requests
*   **"Disable the LOD system entirely."**
    *   *Action:* Go to the GUI -> `LOD` folder -> uncheck `LOD enabled`. Or in `src/core/Contents.js`, set `this.config.lod.enabled = false`.
*   **"Make the LOD switch happen much sooner (closer to camera)."**
    *   *Action:* In the GUI -> `LOD` folder -> reduce `switch distance`. Or in `src/core/Contents.js`, change `distance: 65.0` to something smaller like `30.0`.
*   **"Change the low-detail mode to use even fewer particles."**
    *   *Action:* In `src/objects/Aquarium.js`, inside `updateParticlesLOD`, change `this.setLODFactor(reduceParticles ? 0.5 : 1.0);` to `0.1` (10%).

---

## 6. Collisions

**Context:** The project uses a custom Bounding Volume Hierarchy (BVH) in `src/utils/BVH.js` for efficient spatial queries (fish flocking) and manual bounding box/sphere checks for the submarine in `src/objects/submarine/Submarine.js`.

### Likely Questions
*   **"How does the BVH optimization work?"**
    *   *Answer:* The BVH (Bounding Volume Hierarchy) recursively splits objects into nodes based on their positions. Instead of checking every fish against every other fish ($O(N^2)$), we only check objects within the same or nearby nodes ($O(N \log N)$). I use a "Longest Axis Split" strategy to build the tree.
*   **"How is the submarine collision handled?"**
    *   *Answer:* It's handled in `Submarine.js` (`_resolveCollisions`). I check three things:
        1.  **Terrain:** I query the terrain height at the submarine's (x, z) and ensure $y > terrainHeight + radius$.
        2.  **Walls:** I clamp the submarine's position within the aquarium's bounding box (min/max dimensions).
        3.  **Shark:** I use a simple Sphere-Box intersection check between the submarine's avoidance sphere and the shark's collision box.
*   **"Why use a Sphere for the submarine collision instead of its mesh?"**
    *   *Answer:* Mesh-Mesh collision is extremely expensive computationally. A sphere approximation (`this.avoidanceRadius`) is much faster and "good enough" for gameplay, preventing the camera/submarine from clipping through objects without killing the frame rate.

### Live Coding Requests
*   **"Visualize the BVH structure."**
    *   *Action:* In `src/core/Contents.js` (or GUI), set `config.bvh.visualize = true`. (You might need to check `Aquarium.js` `_updateBVHHelper` logic if it exists, or enable the helper in `Aquarium.js`).
*   **"Disable submarine collisions so I can fly through walls."**
    *   *Action:* In `src/core/Contents.js`, set `this.config.collisions.enabled = false` or use the GUI toggle.
*   **"Make the submarine bounce off the shark much harder."**
    *   *Action:* In `src/objects/submarine/Submarine.js`, inside `_resolveCollisions`, increase the `pushStrength` (e.g., from `0.5` to `2.0`) or the speed reduction factor.
*   **"Show the collision sphere of the submarine."**
    *   *Action:* In `src/objects/submarine/Submarine.js`, set `this.avoidanceHelper.visible = true` (or use the GUI "Submarine Collision" toggle).

---

## 7. Post-Processing (DOF & Output)

**Context:** Post-processing is managed in `src/core/CameraManager.js` using `EffectComposer`. It applies visual effects to the rendered image before showing it on screen.

### Likely Questions
*   **"What is DOF (Depth of Field) and how is it implemented?"**
    *   *Answer:* Depth of Field simulates a real camera lens where objects at a specific distance (focus plane) are sharp, while closer or farther objects are blurred. I use `THREE.BokehPass`. It uses the scene's depth buffer to calculate how much to blur each pixel based on its distance from the `focus` parameter.
*   **"What is the Output Pass?"**
    *   *Answer:* The `OutputPass` is the final step in the chain. It handles **Tone Mapping** (converting High Dynamic Range values to the monitor's Low Dynamic Range) and **Color Space Conversion** (ensuring the output is in sRGB for correct display). Without it, colors might look washed out or too dark.
*   **"How does the Periscope HUD work with DOF?"**
    *   *Answer:* The Periscope HUD is rendered *after* the main scene. However, to make it look like a physical optical device, I apply a stronger DOF effect specifically when the Periscope camera is active (`focus: 25.0`, `aperture: 0.0005`).

### Live Coding Requests
*   **"Disable the Depth of Field effect."**
    *   *Action:* In the GUI -> `Camera` folder -> uncheck `dofEnabled`. Or in `src/core/CameraManager.js`, set `this.options.dofEnabled = false`.
*   **"Make everything blurry except for very close objects."**
    *   *Action:* In the GUI -> `Camera` folder -> set `focus` to a small value (e.g., `5.0`) and increase `aperture` (e.g., `0.01`).
*   **"Disable the Output Pass to see the difference."**
    *   *Action:* In the GUI -> `Camera` folder -> uncheck `outputPassEnabled`. You should see a slight color shift (gamma correction change).
