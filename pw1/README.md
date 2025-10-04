# SGI 2025/2026 - PW1

## Group T07G07
| Name             | Number    | E-Mail             |
| ---------------- | --------- | ------------------ |
| Fernando da Silva Pereira Borges Afonso | 202108686  | up202108686@fe.up.pt |
| Gustavo Poção Mateus| 202403109 | up202403109@fe.up.pt |
| Lucas Greco do Espírito Santo Jorge | 202208296 | up202208296@fe.up.pt |


### 3D improvements
- Diffuse materials on the walls of the room #Done
- Specular material on table legs #Done
- Wooden look table top #Done
- Two paintings hanging on a wall with photographs of the group students
- A landscape in a "window" on another wall #Done
- Add at least one of each light sources that were explored in class to the scene
- Add materials (and textures) of your choosing to the other objects



### Questions

#### PW1-A
- Did you observe any differences when changing the order of the lines manipulating the transformations?

No. When rendering the mesh, Three.js always applies the object properties in the same order: scale, rotation and then translation. If we were applying transformation methods to the matrix, then the order of the operations would matter.

![Screenshot](/pw1/screenshots/2.1.png)


#### PW1-B

- What were the differences between setting the rotation property and calling the rotateX() function? Did it behave as it would in WebGL/WebCGF?

Setting the `rotation.x` property directly overwrites its value, so only the last assignment takes effect. In contrast, calling `rotateX()` applies an incremental rotation, accumulating each transformation. 

In WebGL/WebCGF, there is no direct `rotateX()` function; instead, you typically build up transformation matrices manually. Therefore, to achieve cumulative rotations, you must explicitly multiply the matrices in the desired order, similar to how multiple `rotateX()` calls accumulate transformations.

![Screenshot](/pw1/screenshots/2.2.png)



#### PW1-C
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


#### PW1-D
- Were there any unexpected behaviors with any of the requested changes?
No. All requested changes (spot angle, penumbra presets, Y position/target, visibility toggle) behaved as expected and updated in real time.

- Did the light helper behave as expected?
Yes. The SpotLightHelper and DirectionalLightHelper update and follow changes to the spotlight angle, penumbra, position Y and target Y (ex.: first screenshot shows target Y = 0, second shows target Y = 3 — the helper visualization moves accordingly). 

- Target Y = 0

![Screenshot](/pw1/screenshots/4.5.png)


- Target Y = 3

![Screenshot](/pw1/screenshots/4.6.png)

#### PW1-E
- Were you able to see changes in real time of the wrap mode? What was necessary for those changes to happen?

Yes, changes in the wrap mode were visible in real time. It was necessary to update the texture coordinates of the object to reflect the new wrap mode settings. This involved modifying the texture parameters and ensuring that the texture was re-applied to the object after changing the wrap mode.

- Texture in the middle of the wall

![Screenshot](/pw1/screenshots/5.1.png)

- Texture clamping to the edge

![Screenshot](/pw1/screenshots/5.2.png)
