# SGI 2025/2026 - PW2

## Group T07G07
| Name             | Number    | E-Mail             |
| ---------------- | --------- | ------------------ |
| Fernando da Silva Pereira Borges Afonso | 202108686  | up202108686@fe.up.pt |
| Gustavo Poção Mateus| 202403109 | up202403109@fe.up.pt |
| Lucas Greco do Espírito Santo Jorge | 202208296 | up202208296@fe.up.pt |


### [PW2 - Underwater ecosystem](pw2)


#### Distribution of work among the students

The work was divided equally among the three group members.
While each member had specific responsibilities, everyone contributed to the overall project development, including coding, debugging, and testing.

Gustavo Poção Mateus:
- Underwater scene setup, underwater fog, water surface simulation and water "cube".
- Fish models, fish animation with skeletons and LOD management, excluding shoals. Design of the blender and complex fish models.
- Particle system for bubbles and marine snow, including LOD.
- Efforts in ensuring all relevant configurations are adjustable via the GUI.
- Depth of Field effect implementation.
- Some help with colisions
- Improve the placement and configuration of directional lights in the scene.
- Help with cleaning and organizing the codebase.

Fernando da Silva Pereira Borges Afonso:
- Extensive work on the submarine model, including its design, texturing, animation and movement.
- Implementation of the BVH structure for collision and click detection.
- Development of initial shadows.
- Helped with development and improvement of Fog, DOF, periscope, etc.
- Implementation of sand puffs uppon clicking on the sand (with GLSL shaders).

Lucas Greco do Espírito Santo Jorge:
- Development of the terrain mesh and aquarium boundaries.
- Creation of many of the life group objects (plants, jellyfishes, etc.) and rocks.
- Work on shoals of fish, including their behavior, movement patterns, avoidance, etc.
- Work on the shark model, including its design, texturing, and animation.
- Extensive work with textures, including video textures, sprites, Shaders and HUD for the submarine periscope.


Here is the updated text with those specific changes and the em-dashes removed.

### Design Choices

We approached this project with a modular mindset to keep everything organized. The logic is split up so that the main Aquarium scene manages the smaller parts, like the water, walls, and terrain. This made it much easier for us to debug issues or add new features without breaking the whole system.

For the fish, we used a hybrid method. We built a system to generate some fish entirely through code, which gave us total control over how they move and swim. To ensure the scene looked high-quality, we also integrated external 3D models. We set it up so both the coded fish and the imported models share the same movement rules, allowing them to be replaced by one another based on the distance from the camera to the fishes.

**The Interface (GUI)**
A big part of our design philosophy was making the simulation easy to demonstrate. We made a conscious effort to put almost every variable onto the GUI. Since there are so many settings, from lighting positions to how the fish flock together, we wanted them accessible right on the screen so we could easily tweak and showcase different configurations in real-time.

### Optimizations

To keep the application running smoothly, especially when the tank is full of life, we added several performance improvements:

* **Smarter Collisions:** Instead of checking every single object against every other object, we used a hierarchy system (BVH) to quickly ignore things that are too far apart to collide.
* **Level of Detail:** We set up the particle systems (like snow and bubbles) and plants to reduce by 90% the number of particles when the camera gets far away.
* **Memory Management:** We optimized how we load textures and geometry to ensure we aren't using more memory than necessary.

### Visual Effects (Shaders)

We wrote custom shader code for effects that needed a specific look or movement that standard materials couldn't handle:

* **Water Surface:** We manipulate the water's surface to create dynamic, moving waves rather than a flat plane.
* **Bubbles:** To make the bubbles look natural, we used a shader to give them a "wobble" effect as they float up, and to handle fading them out smoothly as they pop.

### Current Limitations

There are a few areas where we kept things simple or didn't quite get to:

* **Physics:** We are using a basic collision system rather than a full-scale physics engine. This means objects interact mostly via simple bounding boxes, so you might see slight overlapping now and then.
* **Fish behavior:** The fish behavior is heavily scripted and doesn't react great to collisions. Fishes that are in shoals never break from the shoal, and fishes not in shoals just move randomly.
* **Advanced Lighting:** We focused on the core simulation, so we haven't implemented heavy visual effects like light shafts (caustics) or advanced post-processing filters yet.



### Images

![Screenshot](/pw2/screenshots/photo1.png)
![Screenshot](/pw2/screenshots/photo2.png)
![Screenshot](/pw2/screenshots/photo3.png)
![Screenshot](/pw2/screenshots/photo4.png)
![Screenshot](/pw2/screenshots/photo5.png)
![Screenshot](/pw2/screenshots/photo6.png)
![Screenshot](/pw2/screenshots/photo7.png)
![Screenshot](/pw2/screenshots/photo8.png)
![Screenshot](/pw2/screenshots/photo9.png)
![Screenshot](/pw2/screenshots/photo10.png)
![Screenshot](/pw2/screenshots/photo11.png)
![Screenshot](/pw2/screenshots/photo12.png)
![Screenshot](/pw2/screenshots/photo13.png)
![Screenshot](/pw2/screenshots/photo14.png)
![Screenshot](/pw2/screenshots/photo15.png)

