# Project previews

Screenshots of the projects in `public/projects/`, used as portfolio previews. Each one is 1440 x 960 WebP at quality 80, with an 800 px wide `-800` version for `srcset`:

- rtls.webp: route replay over the pharmacy floor plan with a sample heatmap in the [RTLS frontend](https://github.com/chanuar/rtls-frontend), captured with synthetic data in demo mode.
- skinfolio-1.webp to skinfolio-3.webp: three 426 x 267 cards of the collection overview of [Skinfolio](https://skinfolio.chanuar.com) with real synced data, captured from production. `skinCard` in `src/app/scene/textures.ts` crops the first one by position, so update it with the image.
- menubox.webp: the restaurants page of [MenuBox](https://menubox.chanuar.com/options), captured from production.
- sanriogang.webp: the home page of [SanrioGang Archive](https://sanriogangarchive.com). `sanriogang-sleeve.webp` is the 540 x 540 crop at 344, 66 that covers the record on the 3D desk.

Refresh these images when the project interfaces change. Project names, artwork,
and third-party content retain their respective ownership.
