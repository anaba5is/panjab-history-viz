# Physical cartography

The globe uses present-day land, lakes and shaded relief from Natural Earth. The global texture is 1:50m. A 1:10m texture from 59°–93° E and 21°–42° N adds detail around Punjab and its neighbors at regional zoom. The globe blends the two textures as the camera approaches the region. Relief is shaded independently of the dated territory overlays. [Natural Earth raster data](https://www.naturalearthdata.com/downloads/10m-raster-data/10m-shaded-relief/) · [Terms of use](https://www.naturalearthdata.com/about/terms-of-use/)

Natural Earth also supplies modern generalized river centerlines, including the Indus and the five rivers associated with Punjab. The optional line south of the Jammu area comes from Cliopatria's generalized 2024 Pakistan outline. It is available from 1947 onward. [River centerlines](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-rivers-lake-centerlines/) · [Cliopatria release](https://github.com/Seshat-Global-History-Databank/cliopatria/releases/tag/v0.2.2)

The [territory source notes](territory-sources.md) document the historical and modern overlays, including the display of disputed areas.

## Rebuild

Run from the repository root. The globe builder retrieves its public Natural Earth inputs, or accepts a directory of cached files with `--sources`. The vector builder uses Natural Earth's 1:10m river centerlines and the versioned Cliopatria archive.

```sh
uv run scripts/globe-build.py
uv run scripts/map-build.py --rivers ne_10m_rivers_lake_centerlines.geojson --polities cliopatria.geojson.zip
```
