# SGI 2025/2026 - PW2

## Group T07G07
| Name             | Number    | E-Mail             |
| ---------------- | --------- | ------------------ |
| Fernando da Silva Pereira Borges Afonso | 202108686  | up202108686@fe.up.pt |
| Gustavo Poção Mateus| 202403109 | up202403109@fe.up.pt |
| Lucas Greco do Espírito Santo Jorge | 202208296 | up202208296@fe.up.pt |

----
## Project information

- (items describing main strong points)
- Scene
  - (Brief description of the created scene)
  - (relative link to the scene)

## Issues/Problems

- (items describing unimplemented features, bugs, problems, etc.)

## TO-DO

### Week 6 (November 10th): Indexing techniques, intersection and collision detection
(Note: The acceleration features presented next must coexist with the so far,
non-accelerated version of code)
version 20251117 4

- [ ] Integrate a Bounding Volume Hierarchy (BVH) structure that works with three.js
geometry (such as https://github.com/gkjohnson/three-mesh-bvh ) to efficiently index
scene objects.
- [ ] Implement a 2D GUI control that allows the user to enable/disable acceleration,
switching between the BVH-based and the exhaustive/brute-force implementation for
the proximity checks below.
- [ ] The BVH should consider bounding boxes for the submarine, any larger
keyframe-animated fish (like sharks), and the individual boids (flocking fish). You
must ensure that BufferGeometries are correctly indexed by BVH
- [ ] Use the BVH structure to accelerate flocking computations by quickly identifying the
relevant neighbors of a fish (both other fish, sharks, corals and submarine) -
proximity query. This will allow each fish to calculate the necessary accelerations
without iterating through all fish/entities in the scene.
- [ ] Integrate the BVH into an object selection process (picking), in which the user can
use the mouse to select one of the entities - intersection query. The selected entity
should be highlighted by changing its material in some way (if another entity was
selected, it should be deselected).
- [ ] Milestone: Efficient spatial queries supporting flocking and avoidance.
- [ ] Git tag: acceleration

### Week 7 (November 17th): Advanced textures
- [ ] Texturize objects of your choosing in the scene (e.g., corals, the submarine, fish, the
terrain). In some of these cases, consider a set of Advanced Texture techniques to
simulate complex material properties.
- [ ] Select at least one object and apply a texture to it, also including a bump map, to
simulate fine surface irregularities like grooves or small cracks.
- [ ] Select at least one tessellated object and apply a texture to it, also including a
displacement map to enhance detail and realism.
- [ ] Select an object that can be viewed at distinct distances (from near to far). Ensure
textures are loaded with MIPMAPs to optimize rendering at various distances and
prevent aliasing artifacts like shimmering/flickering, which can be caused by
minification without proper filtering.
- [ ] Select an object that can be viewed at a steep angle and ensure the texture's filter is
set to use Anisotropic Filtering to improve the visual quality of the texture when
viewed at steep angles.
- [ ] Ensure the scene has at least one video texture over two objects.
- [ ] Ensure textures are small (from 128x128 to 1024x1024 or similar). Texture image
size matters!
- [ ] Write a simple GLSL shader to generate and apply Perlin Noise to a specific object
(fish's skin, coral or seaweed).The noise should be used to simulate a subtle, natural,
and non-repeating pattern (e.g., wave distortion, swirling skin patterns, or color
variation).
- [ ] Milestone: Improved object appearance with optimized, custom materials and
correct filtering.
- [ ] Git tag: textures