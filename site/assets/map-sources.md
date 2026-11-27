# Cartography sources

- Natural Earth provides the 1:10m river centerlines, land polygons for the world locator, and Gray Earth shaded relief and hypsography. The data is public domain. The atlas crops the physical layers and renders a new blue-gray relief palette. Its waterways use modern generalized courses. [River centerlines](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-rivers-lake-centerlines/) · [Gray Earth](https://www.naturalearthdata.com/downloads/10m-raster-data/10m-gray-earth/) · [Terms of use](https://www.naturalearthdata.com/about/terms-of-use/)
- Historical shading adapts selected regional records from Cliopatria v0.2.2 by James S. Bennett, Erin Mutch, Andrew Tollefson, Ed Chalstrey and colleagues for the Seshat Global History Databank. The atlas clips and simplifies source polygons and shades them during their recorded date intervals. The lines approximate a particular historical reconstruction. Overlapping claims, uneven control, and gaps in coverage are normal. Archaeological cultures are represented by their event sites. [Data release](https://github.com/Seshat-Global-History-Databank/cliopatria/releases/tag/v0.2.2) · [Methods paper](https://doi.org/10.1038/s41597-025-04516-9) · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- The optional present-day border south of the Jammu area is a generalized line extracted from Cliopatria’s 2024 Pakistan outline. This layer is available for events from 1947 onward. It omits political boundaries in Kashmir. [Data release](https://github.com/Seshat-Global-History-Databank/cliopatria/releases/tag/v0.2.2)

## Build inputs

Run the command from the project directory with Natural Earth’s `ne_10m_rivers_lake_centerlines.geojson`, `ne_10m_land.geojson`, the larger `SR_HR.zip` Gray Earth archive, and `cliopatria.geojson.zip` from the linked release.

```sh
uv run scripts/map-build.py --rivers ne_10m_rivers_lake_centerlines.geojson --relief SR_HR.zip --polities cliopatria.geojson.zip --land ne_10m_land.geojson
```
