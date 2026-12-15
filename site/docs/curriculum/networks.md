# Graphs and spectra

One graph can carry both vibration and diffusion. The same eigenvalue sets the squared angular frequency for undamped unit masses and the decay rate for diffusion. Sound in these activities uses a chosen scale of 260 Hz times the square root of the eigenvalue.

| Lesson | Check | Limit |
| --- | --- | --- |
| [Modes](/curriculum/graphs-spectra/sections/01-modes.html) | Pluck mass 2 after another pluck. The S-curve meter stays at zero. Select 2 and 6 in the two-square editor to break the bridge. | The chain includes weak damping. The editor plays just three modes after the uniform shift. |
| [Laplacian](/curriculum/graphs-spectra/sections/02-laplacian.html) | Checkerboard gives energy 24. Change the centre with the slider. In Mode 4 alone the first three displayed amplitudes stay zero. | The pull uses the sum over neighbours. The diffusion uses finite time steps, removes the initial mean and displays four modes. |
| [Fiedler](/curriculum/graphs-spectra/sections/03-fiedler.html) | Compare Barbell with Ring and Grid, then move bridge strength to zero. The second note goes silent and the groups retain internal modes. | The derivative needs a simple eigenvalue and a unit eigenvector. Symmetric graphs can have several equally slow patterns. |

The small symmetric eigensolver uses cyclic Jacobi rotations. A source-level check swept all 101 slider positions, checked monotonicity and compared every eigenpair against the weighted edge sums. Maximum absolute component residual was below 1.1e−13. A separate Node DOM and canvas substitute exercised all three lessons. These checks cover the calculations, leaving visual and listening checks to site QA.
