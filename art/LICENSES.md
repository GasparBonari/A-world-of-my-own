# Third-party asset licences

| Asset | Use | Licence |
|---|---|---|
| Pixelify Sans by the Pixelify Sans Project Authors | UI headings and short labels, via `next/font/google` | [SIL Open Font License 1.1](https://github.com/google/fonts/blob/main/ofl/pixelifysans/OFL.txt) |
| Inter by the Inter Project Authors | UI body text, via `next/font/google` | [SIL Open Font License 1.1](https://github.com/google/fonts/blob/main/ofl/inter/OFL.txt) |
| White GitHub Invertocat from the GitHub logo kit | `public/assets/social/github.png`, link to Gaspar's GitHub profile | [GitHub brand usage guidelines](https://brand.github.com/foundations/logo#usage) |
| White LinkedIn [in] logo from the LinkedIn download kit | `public/assets/social/linkedin.png`, link to Gaspar's LinkedIn profile | [LinkedIn [in] logo usage guidelines](https://brand.linkedin.com/in-logo) |
| Natural Earth [1:110m countries](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_admin_0_countries.geojson) | `art/maps/world.svg`, projected equirectangularly with one-decimal coordinates and one path per ISO code, read by the cabin wall map generator | [Public domain](https://www.naturalearthdata.com/about/terms-of-use/) |

The exported webfonts retain their copyright notices and licence URLs in
their OpenType metadata.

The bench and the glTF import test fixture are generated from repository
source. The island's sound (waves and wind) is synthesised at
runtime from repository source (`src/world/environment/soundEngine.ts`,
D105); it uses no third-party audio.
