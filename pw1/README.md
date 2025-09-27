# SGI 2025/2026 - PW1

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
----
## Issues/Problems

- (items describing unimplemented features, bugs, problems, etc.)


### Questions

- Did you observe any differences when changing the order of the lines manipulating the transformations?

No


![Screenshot](/pw1/screenshots/2.1.png)



- What were the differences between setting the rotation property and calling the rotateX() function? Did it behave as it would in WebGL/WebCGF?

Setting the `rotation.x` property directly overwrites its value, so only the last assignment takes effect. In contrast, calling `rotateX()` applies an incremental rotation, accumulating each transformation. 

In WebGL/WebCGF, there is no direct `rotateX()` function; instead, you typically build up transformation matrices manually. Therefore, to achieve cumulative rotations, you must explicitly multiply the matrices in the desired order, similar to how multiple `rotateX()` calls accumulate transformations.

![Screenshot](/pw1/screenshots/2.2.png)



- How does shininess affect material components (ambient, diffuse, specular)?

Shininess only affects the specular component. Higher shininess values create smaller, more focused specular highlights, while lower values produce larger, softer highlights. Ambient and diffuse components remain unchanged by shininess.

![Screenshot](/pw1/screenshots/4.1.png)

- What were the visual differences between changing the point or the ambient light to red?

Point light red: creates directional red lighting with shadows and highlights, affecting only surfaces facing the light source.
Ambient light red: uniformly tints the entire scene red without directional effects or shadows.

- Point light red
![Screenshot](/pw1/screenshots/4.2.png)

- Ambient light red
![Screenshot](/pw1/screenshots/4.3.png)

- What changed visually when the light source was moved? How is that connected to the local illumination model?

The red ambient tint remained the same throughout. The bright white spot from the point light moved from above the plane to below it, and the directional lighting patterns changed accordingly.
This happens because the local illumination model computes lighting per-point using the light direction vector L. When the light moves, L changes for each surface point, affecting the diffuse term (L·N) and specular highlights, while ambient lighting stays constant.

- Ambient light red and flipped position of light
![Screenshot](/pw1/screenshots/4.4.png)
