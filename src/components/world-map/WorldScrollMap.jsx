import styles from "@/components/world-map/worldMapStyles";
import hubStyles from "@/styles/EmakiHub.module.css";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import "leaflet/dist/leaflet.css";
import {
  trackMapFilterSelect,
  trackMapPinClick,
  trackMapToViewerClick,
} from "@/libs/api/measurementUtils";

const WORLD_CENTER = [28, 12];
const WORLD_ZOOM = 2;
const WORLD_MAX_BOUNDS = [
  [-58, -168],
  [72, 168],
];

function escapeAttr(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}

function offsetDuplicatePins(entries) {
  const groups = {};
  entries.forEach((e) => {
    const key = `${e.lat.toFixed(3)}_${e.lng.toFixed(3)}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(e);
  });
  const out = [];
  Object.values(groups).forEach((group) => {
    group.forEach((entry, i) => {
      const spread = 0.35;
      const angle = (i / group.length) * Math.PI * 2;
      const r = group.length > 1 ? spread * (0.5 + i * 0.15) : 0;
      out.push({
        ...entry,
        pinLat: entry.lat + r * Math.sin(angle),
        pinLng: entry.lng + r * Math.cos(angle),
      });
    });
  });
  return out;
}

const WorldScrollMap = ({ entries, t, showList = true, showMapCta = false }) => {
  const [rl, setRl] = useState(null);
  const [regionFilter, setRegionFilter] = useState("all");
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([import("leaflet"), import("react-leaflet")]).then(
      ([leafletMod, rlMod]) => {
        if (!active) return;
        setRl({
          L: leafletMod.default || leafletMod,
          MapContainer: rlMod.MapContainer,
          Marker: rlMod.Marker,
          Popup: rlMod.Popup,
          TileLayer: rlMod.TileLayer,
          useMap: rlMod.useMap,
          Tooltip: rlMod.Tooltip,
        });
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const regions = useMemo(() => {
    const set = new Set(entries.map((e) => e.region));
    return [...set].sort();
  }, [entries]);

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      if (regionFilter !== "all" && e.region !== regionFilter) return false;
      return true;
    });
  }, [entries, regionFilter]);

  const positioned = useMemo(
    () => offsetDuplicatePins(filtered),
    [filtered]
  );

  const makeIcon = (L, entry) => {
    const featured = entry.featured;
    if (entry.thumb) {
      const size = featured ? 36 : 30;
      const half = size / 2;
      return L.divIcon({
        className: styles.mapPinWrap,
        html: `<div class="${styles.mapPinThumb}${featured ? ` ${styles.mapPinThumbFeatured}` : ""}" style="width:${size}px;height:${size}px"><img src="${escapeAttr(entry.thumb)}" alt="${escapeAttr(entry.displayTitle)}" /></div>`,
        iconSize: [size, size],
        iconAnchor: [half, half],
        popupAnchor: [0, -half],
      });
    }
    return L.divIcon({
      className: styles.mapPinWrap,
      html: `<div class="${styles.mapPin}${featured ? ` ${styles.mapPinFeatured}` : ""}"></div>`,
      iconSize: featured ? [18, 18] : [14, 14],
      iconAnchor: featured ? [9, 9] : [7, 7],
      popupAnchor: [0, -10],
    });
  };

  const pinPositions = useMemo(
    () => positioned.map((e) => [e.pinLat, e.pinLng]),
    [positioned]
  );

  const setRegion = (value) => {
    setRegionFilter(value);
    trackMapFilterSelect({ filter_type: "region", filter_value: value });
  };

  const mapWrapClass = isFullscreen
    ? "fixed inset-0 z-[1000] h-[100dvh] w-screen bg-white"
    : showMapCta
      ? `${styles.mapWrap} ${styles.mapWrapPreview}`
      : styles.mapWrap;

  const listSection =
    showList ? (
      <div className={styles.list}>
        {filtered.map((entry) => (
          <Link
            key={`list-${entry.titleen}`}
            href={`/${encodeURIComponent(String(entry.titleen ?? ""))}`}
          >
            <a
              className={styles.listItem}
              onClick={() =>
                trackMapToViewerClick({
                  emaki_id: entry.titleen,
                  source: "list",
                })
              }
            >
              {entry.thumb ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={entry.thumb}
                  alt={entry.displayTitle || ""}
                  className={styles.listThumb}
                />
              ) : null}
              <div className={styles.listBody}>
                <p className={styles.listTitle}>{entry.displayTitle}</p>
                {entry.countryLabel ? (
                  <p className={styles.listCountry}>{entry.countryLabel}</p>
                ) : null}
              </div>
            </a>
          </Link>
        ))}
      </div>
    ) : null;

  return (
    <>
      <div className={styles.filters}>
        <button
          type="button"
          className={`${styles.filterBtn}${regionFilter === "all" ? ` ${styles.filterBtnActive}` : ""}`}
          onClick={() => setRegion("all")}
        >
          {t("worldMap.filterAll")}
        </button>
        {regions.map((r) => (
          <button
            key={r}
            type="button"
            className={`${styles.filterBtn}${regionFilter === r ? ` ${styles.filterBtnActive}` : ""}`}
            onClick={() => setRegion(r)}
          >
            {t(`worldMap.regions.${r}`, r)}
          </button>
        ))}
        {showMapCta ? (
          <Link href="/map">
            <a className={styles.mapCtaBtn}>{t("worldMap.homeViewLink")}</a>
          </Link>
        ) : null}
      </div>

      <div className={showMapCta ? styles.mapPreviewShell : undefined}>
        <div className={mapWrapClass}>
          {!rl ? (
            <div className={styles.mapLoading}>{t("worldMap.mapLoading")}</div>
          ) : (
            <LeafletMap
              rl={rl}
              t={t}
              styles={styles}
              hubStyles={hubStyles}
              isFullscreen={isFullscreen}
              setIsFullscreen={setIsFullscreen}
              positioned={positioned}
              pinPositions={pinPositions}
              makeIcon={makeIcon}
            />
          )}
        </div>
      </div>

      {listSection}
    </>
  );
};

function LeafletMap({
  rl,
  t,
  styles,
  hubStyles,
  isFullscreen,
  setIsFullscreen,
  positioned,
  pinPositions,
  makeIcon,
}) {
  const { L, MapContainer, Marker, Popup, TileLayer, Tooltip, useMap } = rl;
  const isTouch =
    typeof window !== "undefined" &&
    window.matchMedia("(pointer: coarse)").matches;

  const MapFitPins = ({ positions }) => {
    const map = useMap();
    useEffect(() => {
      if (!map) return;
      setTimeout(() => map.invalidateSize(), 50);
      if (positions.length === 0) return;
      if (positions.length === 1) {
        map.setView(positions[0], 4, { animate: false });
        return;
      }
      map.fitBounds(positions, { padding: [36, 36], maxZoom: 4, animate: false });
    }, [map, positions]);
    return null;
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setIsFullscreen((v) => !v)}
        className="absolute top-[0.75rem] right-[0.75rem] z-[600] px-[0.75rem] py-[0.4rem] text-[0.8rem] font-semibold bg-white/95 border border-[rgb(211_211_211/0.8)] text-[var(--clr-text)] shadow-sm cursor-pointer"
      >
        {isFullscreen ? t("worldMap.fullscreenExit") : t("worldMap.fullscreenEnter")}
      </button>
      <MapContainer
        center={WORLD_CENTER}
        zoom={WORLD_ZOOM}
        minZoom={2}
        maxZoom={8}
        className={`${styles.map} ${hubStyles.map}`}
        scrollWheelZoom
        maxBounds={WORLD_MAX_BOUNDS}
        maxBoundsViscosity={0.5}
        worldCopyJump={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          bounds={[
            [-85.0511, -180],
            [85.0511, 180],
          ]}
          noWrap
        />
        <MapFitPins positions={pinPositions} />
        {positioned.map((entry) => (
          <Marker
            key={entry.titleen}
            position={[entry.pinLat, entry.pinLng]}
            icon={makeIcon(L, entry)}
            eventHandlers={{
              click: () => {
                trackMapPinClick({
                  emaki_id: entry.titleen,
                  countryen: entry.countryen,
                  lat: entry.lat,
                  lng: entry.lng,
                });
              },
            }}
          >
            {!isTouch ? (
              <Tooltip
                direction="top"
                offset={[0, -6]}
                opacity={0.95}
                className={styles.pinTooltip}
              >
                <span className={styles.pinTooltipTitle}>{entry.displayTitle}</span>
                {entry.countryLabel ? (
                  <span className={styles.pinTooltipMeta}>{entry.countryLabel}</span>
                ) : null}
              </Tooltip>
            ) : null}
            <Popup className={hubStyles.mapPopup} maxWidth={280} autoPan={false}>
              <div className={styles.popupCard}>
                {entry.thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={entry.thumb}
                    alt={entry.displayTitle || ""}
                    className={styles.popupImg}
                  />
                ) : null}
                <p className={styles.popupTitle}>{entry.displayTitle}</p>
                {entry.countryLabel ? (
                  <p className={styles.popupMeta}>{entry.countryLabel}</p>
                ) : null}
                <Link href={`/${encodeURIComponent(String(entry.titleen ?? ""))}`}>
                  <a
                    className={styles.popupBtn}
                    onClick={() =>
                      trackMapToViewerClick({
                        emaki_id: entry.titleen,
                        source: "pin",
                      })
                    }
                  >
                    {t("worldMap.viewScroll")}
                  </a>
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </>
  );
}

export default WorldScrollMap;