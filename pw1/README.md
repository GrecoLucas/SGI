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

No. When rendering the mesh, Three.js always applies the object properties in the same order: scale, rotation and then translation. If we were applying transformation methods to the matrix, then the order of the operations would matter.
![Screenshot](/pw1/screenshots/2.1.png)

- What were the differences between setting the rotation property and calling the rotateX() function? Did it behave as it would in WebGL/WebCGF?

Yes, there were differences. The block made two 30 rotations (60 total) instead of the previous case. This is another example of the difference between setting properties or applying tranformation methods. RotateX() matches the behavior of WebGL transformations, where order mattered, like calling glRotate.
![Screenshot](/pw1/screenshots/2.2.png)