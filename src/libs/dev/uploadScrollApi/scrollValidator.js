/**
 * Schema & i18n validation gate for scroll_config (pure; no I/O).
 * Fatal → errors[]; recommended multilingual gaps → warnings[].
 */

function isNonEmptyString(v) {
  return typeof v === "string" && v.trim().length > 0;
}

function sceneTextObject(scene) {
  if (!scene || typeof scene !== "object") return null;
  if (scene.text && typeof scene.text === "object" && !Array.isArray(scene.text)) {
    return scene.text;
  }
  return null;
}

/**
 * @param {object} metadata
 * @param {unknown[]} scenes
 * @param {unknown[]} [_panels]
 * @returns {{ errors: string[], warnings: string[] }}
 */
export function validateScrollConfig(metadata, scenes, _panels) {
  const errors = [];
  const warnings = [];
  const meta = metadata && typeof metadata === "object" ? metadata : {};

  if (!isNonEmptyString(meta.title)) {
    errors.push("metadata.title is required");
  }
  if (!isNonEmptyString(meta.titleen)) {
    errors.push("metadata.titleen is required");
  }

  const sceneList = Array.isArray(scenes) ? scenes : [];
  if (sceneList.length === 0) {
    errors.push("scenes must be a non-empty array");
  } else {
    sceneList.forEach((scene, i) => {
      const range = scene && typeof scene === "object" ? scene.range : null;
      if (!Array.isArray(range) || range.length < 1) {
        errors.push(`scenes[${i}].range must be a non-empty array`);
        return;
      }
      const bad = range.some(
        (n) => !Number.isFinite(Number(n)) || Number(n) < 1
      );
      if (bad) {
        errors.push(`scenes[${i}].range must contain positive numbers`);
      }
    });
  }

  if (!isNonEmptyString(meta.title_en)) {
    warnings.push("metadata.title_en is recommended");
  }
  if (!isNonEmptyString(meta.title_fr)) {
    warnings.push("metadata.title_fr is recommended");
  }
  if (!isNonEmptyString(meta.title_es)) {
    warnings.push("metadata.title_es is recommended");
  }
  if (!isNonEmptyString(meta.title_ko)) {
    warnings.push("metadata.title_ko is recommended");
  }
  if (!isNonEmptyString(meta.sourceImageen)) {
    warnings.push("metadata.sourceImageen is recommended");
  }
  if (!isNonEmptyString(meta.sourceAuthoren)) {
    warnings.push("metadata.sourceAuthoren is recommended");
  }
  if (!isNonEmptyString(meta.descen)) {
    warnings.push("metadata.descen is recommended");
  }
  if (!isNonEmptyString(meta.desc_fr)) {
    warnings.push("metadata.desc_fr is recommended");
  }
  if (!isNonEmptyString(meta.desc_es)) {
    warnings.push("metadata.desc_es is recommended");
  }
  if (!isNonEmptyString(meta.desc_ko)) {
    warnings.push("metadata.desc_ko is recommended");
  }

  const kw = meta.keywords ?? meta.keyword;
  if (Array.isArray(kw)) {
    kw.forEach((item, i) => {
      if (item && typeof item === "object" && !Array.isArray(item)) {
        if (!isNonEmptyString(item.nameen)) {
          warnings.push(`keywords[${i}].nameen is recommended`);
        }
        if (!isNonEmptyString(item.name_fr)) {
          warnings.push(`keywords[${i}].name_fr is recommended`);
        }
        if (!isNonEmptyString(item.name_es)) {
          warnings.push(`keywords[${i}].name_es is recommended`);
        }
        if (!isNonEmptyString(item.name_ko)) {
          warnings.push(`keywords[${i}].name_ko is recommended`);
        }
      }
    });
  }

  sceneList.forEach((scene, i) => {
    if (!scene || typeof scene !== "object") return;
    if (!isNonEmptyString(scene.titleen)) {
      warnings.push(`scenes[${i}].titleen is recommended`);
    }
    if (!isNonEmptyString(scene.title_fr)) {
      warnings.push(`scenes[${i}].title_fr is recommended`);
    }
    if (!isNonEmptyString(scene.title_es)) {
      warnings.push(`scenes[${i}].title_es is recommended`);
    }
    if (!isNonEmptyString(scene.title_ko)) {
      warnings.push(`scenes[${i}].title_ko is recommended`);
    }
    const text = sceneTextObject(scene);
    const desc =
      (text && typeof text.desc === "string" ? text.desc : null) ??
      (typeof scene.desc === "string" ? scene.desc : null);
    if (!isNonEmptyString(desc)) {
      warnings.push(`scenes[${i}].text.desc is recommended`);
    }
    const descen =
      (text && typeof text.descen === "string" ? text.descen : null) ??
      (typeof scene.descen === "string" ? scene.descen : null);
    if (!isNonEmptyString(descen)) {
      warnings.push(`scenes[${i}].text.descen is recommended`);
    }
    const desc_fr =
      (text && typeof text.desc_fr === "string" ? text.desc_fr : null) ??
      (typeof scene.desc_fr === "string" ? scene.desc_fr : null);
    if (!isNonEmptyString(desc_fr)) {
      warnings.push(`scenes[${i}].text.desc_fr is recommended`);
    }
    const desc_es =
      (text && typeof text.desc_es === "string" ? text.desc_es : null) ??
      (typeof scene.desc_es === "string" ? scene.desc_es : null);
    if (!isNonEmptyString(desc_es)) {
      warnings.push(`scenes[${i}].text.desc_es is recommended`);
    }
    const desc_ko =
      (text && typeof text.desc_ko === "string" ? text.desc_ko : null) ??
      (typeof scene.desc_ko === "string" ? scene.desc_ko : null);
    if (!isNonEmptyString(desc_ko)) {
      warnings.push(`scenes[${i}].text.desc_ko is recommended`);
    }
  });

  return { errors, warnings };
}
