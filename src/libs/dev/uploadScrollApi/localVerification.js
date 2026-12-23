import fs from "fs";
import path from "path";

import { buildEmakisForPanelsLocal } from "@/libs/dev/uploadScrollApi/panelsPipeline";
import {
  sceneTextFields,
  buildChapters,
  buildMetaJson,
  buildScrollTextEntries,
  hasScrollTextContent,
  resolvePanelsConfig,
} from "@/libs/dev/uploadScrollApi/scrollTransformer";

export function copyScrollImagesToPublicDev(scrollId, titleen) {
  const srcDir = path.join(process.cwd(), "scrolls", scrollId, "images");
  const destDir = path.join(
    process.cwd(),
    "public",
    "dev-scroll-images",
    titleen
  );
  fs.mkdirSync(destDir, { recursive: true });
  if (!fs.existsSync(srcDir)) {
    return;
  }
  for (const name of fs.readdirSync(srcDir)) {
    const src = path.join(srcDir, name);
    if (!fs.statSync(src).isFile()) {
      continue;
    }
    fs.copyFileSync(src, path.join(destDir, name));
  }
}

export function defaultLocalThumbPublicPath(titleen) {
  const devDir = path.join(
    process.cwd(),
    "public",
    "dev-scroll-images",
    titleen
  );
  if (!fs.existsSync(devDir)) {
    return null;
  }
  const image = fs
    .readdirSync(devDir)
    .filter((f) => /\.(jpe?g|png|webp)$/i.test(f))
    .sort()[0];
  if (!image) {
    return null;
  }
  return `/dev-scroll-images/${titleen}/${image}`;
}

export function patchMetadataJsonDeliveryLocal(filePath, titleen) {
  if (!fs.existsSync(filePath)) {
    return;
  }
  const raw = fs.readFileSync(filePath, "utf8");
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return;
  }
  if (!data || typeof data !== "object") {
    return;
  }
  data.delivery = "local";
  const thumb = defaultLocalThumbPublicPath(titleen);
  if (thumb) {
    data.thumb = thumb;
  }
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`, "utf8");
}

export function applyLocalDeliveryToSyncedMetadata(titleen) {
  const metaRoot = path.join(process.cwd(), "src", "data", "scroll-metadata");
  patchMetadataJsonDeliveryLocal(
    path.join(metaRoot, "scrolls", `${titleen}.json`),
    titleen
  );
  patchMetadataJsonDeliveryLocal(
    path.join(metaRoot, "scroll-texts", `${titleen}.json`),
    titleen
  );
  const orderPath = path.join(metaRoot, "_order.json");
  if (!fs.existsSync(orderPath)) {
    return;
  }
  try {
    const order = JSON.parse(fs.readFileSync(orderPath, "utf8"));
    if (Array.isArray(order)) {
      if (!order.includes(titleen)) {
        order.push(titleen);
        fs.writeFileSync(orderPath, `${JSON.stringify(order, null, 2)}\n`, "utf8");
      }
    }
  } catch {
    /* keep existing _order.json on parse failure */
  }
}

export { sceneTextFields } from "@/libs/dev/uploadScrollApi/scrollTransformer";

export function readImageDimensionsFromBuffer(buf) {
  if (!buf || buf.length < 24) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (
    buf.length >= 12 &&
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    const tag = buf.toString("ascii", 12, 16);
    if (tag === "VP8X" && buf.length >= 30) {
      return {
        width: 1 + (buf[24] | (buf[25] << 8) | (buf[26] << 16)),
        height: 1 + (buf[27] | (buf[28] << 8) | (buf[29] << 16)),
      };
    }
    if (tag === "VP8L" && buf.length >= 25) {
      const bits = buf.readUInt32LE(21);
      return {
        width: (bits & 0x3fff) + 1,
        height: ((bits >> 14) & 0x3fff) + 1,
      };
    }
    if (tag === "VP8 " && buf.length >= 30) {
      return {
        width: buf.readUInt16LE(26) & 0x3fff,
        height: buf.readUInt16LE(28) & 0x3fff,
      };
    }
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i < buf.length - 8) {
      if (buf[i] !== 0xff) {
        i++;
        continue;
      }
      const marker = buf[i + 1];
      if (marker === 0xc0 || marker === 0xc2) {
        return {
          height: buf.readUInt16BE(i + 5),
          width: buf.readUInt16BE(i + 7),
        };
      }
      const len = buf.readUInt16BE(i + 2);
      i += 2 + len;
    }
  }
  return null;
}

export function readImageDimensions(filePath) {
  const fallback = { width: 1920, height: 1080 };
  try {
    const buf = fs.readFileSync(filePath);
    const dims = readImageDimensionsFromBuffer(buf);
    if (dims && dims.width > 0 && dims.height > 0) return dims;
  } catch {
    /* use fallback */
  }
  return fallback;
}

export function listSortedScrollImages(scrollId) {
  const srcDir = path.join(process.cwd(), "scrolls", scrollId, "images");
  if (!fs.existsSync(srcDir)) {
    return [];
  }
  return fs
    .readdirSync(srcDir)
    .filter((name) => {
      const full = path.join(srcDir, name);
      return fs.statSync(full).isFile() && /\.(jpe?g|png|webp)$/i.test(name);
    })
    .sort();
}

export function executeLocalVerification(
  scrollId,
  titleen,
  metadata,
  scenes,
  panels,
  originalStructure
) {
  const meta = metadata && typeof metadata === "object" ? { ...metadata } : {};
  const sceneList = Array.isArray(scenes) ? scenes : [];
  const panelConfig = resolvePanelsConfig(panels);
  const usePanels = panelConfig.length > 0;
  const imageFiles = listSortedScrollImages(scrollId);

  copyScrollImagesToPublicDev(scrollId, titleen);

  const thumbPublic =
    typeof meta.thumb === "string" && meta.thumb.startsWith("/")
      ? meta.thumb
      : `/thumb/${titleen}_thumb.webp`;
  const thumbDisk = path.join(
    process.cwd(),
    "public",
    ...thumbPublic.replace(/^\//, "").split("/")
  );
  fs.mkdirSync(path.dirname(thumbDisk), { recursive: true });
  if (imageFiles.length > 0) {
    const firstSrc = path.join(
      process.cwd(),
      "scrolls",
      scrollId,
      "images",
      imageFiles[0]
    );
    fs.copyFileSync(firstSrc, thumbDisk);
    meta.thumb = thumbPublic;
  }

  const devBase = `/dev-scroll-images/${titleen}`;
  const images = imageFiles.map((filename, idx) => ({
    chapter: String(idx + 1),
    src: `${devBase}/${filename}`,
    filename,
  }));

  const chapters = buildChapters(sceneList, usePanels);

  const sceneStartMap = new Map();
  if (sceneList.length > 0) {
    sceneList.forEach((scene, idx) => {
      const range = Array.isArray(scene.range) ? scene.range : [];
      const startPage =
        Number.isFinite(Number(range[0])) && Number(range[0]) >= 1
          ? Number(range[0])
          : idx + 1;
      if (!sceneStartMap.has(startPage)) {
        const tf = sceneTextFields(scene);
        const kobunName =
          typeof tf.kobun === "string" ? tf.kobun.trim() : "";
        sceneStartMap.set(startPage, {
          cat: "ekotoba",
          chapter: String(scene.id ?? scene.chapter ?? idx + 1),
          config: "",
          src: "",
          name: kobunName,
          srcHeight: 1080,
          srcWidth: 1920,
        });
      }
    });
  } else {
    sceneStartMap.set(1, {
      cat: "ekotoba",
      chapter: "1",
      config: "",
      src: "",
      name: "",
      srcHeight: 1080,
      srcWidth: 1920,
    });
  }

  const emakis = usePanels
    ? buildEmakisForPanelsLocal(
        sceneList,
        panelConfig,
        imageFiles,
        devBase,
        scrollId
      )
    : [];
  if (!usePanels) {
    imageFiles.forEach((filename, imgIdx) => {
      const pageNum = imgIdx + 1;
      if (sceneStartMap.has(pageNum)) {
        emakis.push(sceneStartMap.get(pageNum));
      }
      const imagePath = path.join(
        process.cwd(),
        "scrolls",
        scrollId,
        "images",
        filename
      );
      const { width, height } = readImageDimensions(imagePath);
      emakis.push({
        cat: "image",
        chapter: "",
        config: "local",
        src: `${devBase}/${filename}`,
        name: path.parse(filename).name,
        srcHeight: height,
        srcWidth: width,
      });
    });
  }

  const metaJson = buildMetaJson({
    scrollId,
    titleen,
    meta,
    thumbPublic,
    images,
    chapters,
    emakis,
    usePanels,
    panelConfig,
    originalStructure,
  });

  const scrollsMetaDir = path.join(
    process.cwd(),
    "src",
    "data",
    "scroll-metadata",
    "scrolls"
  );
  fs.mkdirSync(scrollsMetaDir, { recursive: true });
  fs.writeFileSync(
    path.join(scrollsMetaDir, `${titleen}.json`),
    `${JSON.stringify(metaJson, null, 2)}\n`,
    "utf8"
  );

  if (hasScrollTextContent(sceneList)) {
    const textEntries = buildScrollTextEntries(sceneList);
    const textDir = path.join(process.cwd(), "src", "data", "scroll-texts");
    fs.mkdirSync(textDir, { recursive: true });
    fs.writeFileSync(
      path.join(textDir, `${titleen}.json`),
      `${JSON.stringify(textEntries, null, 2)}\n`,
      "utf8"
    );
  }

  const orderPath = path.join(scrollsMetaDir, "_order.json");
  let order = [];
  if (fs.existsSync(orderPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(orderPath, "utf8"));
      if (Array.isArray(parsed)) {
        order = parsed;
      }
    } catch {
      order = [];
    }
  }
  if (!order.includes(titleen)) {
    order.push(titleen);
    fs.writeFileSync(orderPath, `${JSON.stringify(order, null, 2)}\n`, "utf8");
  }

  return "Local verification files generated successfully.";
}
