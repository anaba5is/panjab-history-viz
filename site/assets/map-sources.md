# Physical cartography

The 4096 × 2048 world texture uses present-day Natural Earth 1:10m shaded relief. The 3400 × 2100 regional texture spans 59°–93° E and 21°–42° N. It adds shaded slopes derived from NOAA NCEI’s ETOPO 2022 15 arc-second surface elevations across 62°–88° E and 24°–40° N, with a two-degree transition into Natural Earth. The source elevations are about half a kilometre apart at the equator and are resampled for this atlas. Both textures use the same Natural Earth v5.1.2 land and natural-lake outlines. This relief depicts present-day geography beneath the dated territory layers. [ETOPO 2022 dataset and CC0 dedication](https://doi.org/10.25921/fd45-gt74) · [Natural Earth shaded relief](https://www.naturalearthdata.com/downloads/10m-raster-data/10m-shaded-relief/) · [Natural Earth outlines](https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2/geojson) · [Natural Earth terms](https://www.naturalearthdata.com/about/terms-of-use/)

Natural Earth supplies modern generalized river centerlines for the Indus and the five rivers associated with Punjab. The atlas names the Panjnad reach from the Chenab–Sutlej confluence near Uch to the Indus near Mithankot. Its geometry follows the lower end of Natural Earth's Chenab centerline, with both junctions aligned to the receiving rivers. River courses can have shifted since the historical dates in the atlas. [River centerlines](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-rivers-lake-centerlines/) · [Pakistan Federal Flood Commission routing chart](https://ffc.gov.pk/time-lag-chart-for-flood-routing/) · [Punjab Provincial Disaster Response Plan](https://pdma.punjab.gov.pk/system/files/Provincial%20Disaster%20Response%20Plan%202021.pdf)

World labels use representative points checked against the Natural Earth land outlines. Regional labels name landforms and the historical doabs between the rivers. They mark locations without assigning fixed boundaries to those areas. [Natural Earth physical labels](https://www.naturalearthdata.com/downloads/50m-physical-vectors/50m-physical-labels/) · [Indu Banga on the Punjab plains and doabs](https://punjab.global.ucsb.edu/sites/secure.lsit.ucsb.edu.gisp.d7_sp/files/sitefiles/journals/volume11/no1/5_banga.pdf) · [Punjab Forest Department on the Thal Desert](https://fw.punjab.gov.pk/thal_desert_rangelands)

Settlement labels use generalized points, with date ranges based on the atlas chronology, gazetteers, census publications, and local histories. The dates govern when a label appears. Archaeological sites such as Ganweriwala and Takht-i-Bahi are shown in their documented periods. At Dera Ghazi Khan, the label moves from the original riverside location in the gazetteer to the town built after the 1909 flood. [Natural Earth populated places](https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-populated-places/) · [Ganweriwala site record](https://doam.gov.pk/public/sites/7243) · [UNESCO on Takht-i-Bahi](https://whc.unesco.org/en/list/140/) · [Imperial Gazetteer of India, Dera Ghazi Khan](https://library.bjp.org/jspui/bitstream/123456789/1938/1/The-Imperial-Gazetteer-Of--India-Vol-6%28Coondapoor%20to%20Edwardesabad%29.pdf) · [District profile](https://dgkhan.punjab.gov.pk/district_profile)

The optional dashed India–Pakistan line south of the Jammu area comes from Cliopatria's generalized 2024 Pakistan outline. It is a present-day reference layer available at any selected historical date. [Cliopatria release](https://github.com/Seshat-Global-History-Databank/cliopatria/releases/tag/v0.2.2)

The [territory source notes](territory-sources.md) document the historical and modern overlays, including the display of disputed areas.

## Rebuild

Run from the repository root. The globe builder retrieves its public Natural Earth inputs and four ETOPO GeoTIFFs. Pass `--sources` to reuse a directory containing those files. The site and standalone atlas ship the resulting WebP textures. MapLibre also uses a Terrarium elevation texture built from those same ETOPO tiles. Its pinned MapLibre GL JS 6.20.0 runtime and license live in `assets/maplibre/`. The vector builder uses Natural Earth's 1:10m river centerlines and the versioned Cliopatria archive.

```sh
uv run scripts/globe-build.py
uv run --with numpy --with pillow --with shapely scripts/maplibre-dem.py /path/to/cached-etopo assets/maplibre/panjab-dem.png
uv run scripts/map-build.py --rivers ne_10m_rivers_lake_centerlines.geojson --polities cliopatria.geojson.zip
```
