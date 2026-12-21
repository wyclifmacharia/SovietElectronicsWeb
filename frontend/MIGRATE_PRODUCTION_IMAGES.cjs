
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "src");
const apply = process.argv.includes("--apply");

const targets = {
  "admin/GalleryReplaceModal.jsx": [
    ["src={oldPath}", "src={uploadUrl(oldPath)}"],
  ],

  "admin/ProjectCoverModal.jsx": [
    ["src={currentPath}", "src={uploadUrl(currentPath)}"],
  ],

  "admin/ServiceManageModal.jsx": [
    ["src={imageSource}", "src={uploadUrl(imageSource)}"],
  ],

  "admin/WebsiteBrandingModal.jsx": [
    ["src={currentUrl}", "src={uploadUrl(currentUrl)}"],
  ],

  "components/GallerySection.jsx": [
    ["src={photo.imageUrl}", "src={uploadUrl(photo.imageUrl)}"],
  ],

  "components/ProjectsSection.jsx": [
    ["src={project.imageUrl}", "src={uploadUrl(project.imageUrl)}"],
  ],

  "components/ServicesSection.jsx": [
    ["src={service.imageUrl}", "src={uploadUrl(service.imageUrl)}"],
  ],

  "components/ProjectGalleryAction.jsx": [
    [
      "const selectedUrl = imageSource(selected?.image_path)",
      "const selectedUrl = uploadUrl(imageSource(selected?.image_path))",
    ],
    [
      "src={imageSource(item.image_path)}",
      "src={uploadUrl(imageSource(item.image_path))}",
    ],
  ],

  "components/PublicBranding.jsx": [
    [
      "const logoUrl = safeImageUrl(profile?.logoUrl)",
      "const logoUrl = uploadUrl(safeImageUrl(profile?.logoUrl))",
    ],
    [
      "const faviconUrl = safeImageUrl(profile?.faviconUrl)",
      "const faviconUrl = uploadUrl(safeImageUrl(profile?.faviconUrl))",
    ],
  ],
};

const planned = [];

console.log(
  apply ? "APPLY MODE" : "DRY RUN - NO FILES MODIFIED"
);

for (const [relativeFile, replacements] of Object.entries(targets)) {
  const filename = path.join(root, relativeFile);

  if (!fs.existsSync(filename)) {
    throw new Error("Missing file: " + relativeFile);
  }

  const original = fs.readFileSync(filename, "utf8");
  const newline = original.includes("\r\n") ? "\r\n" : "\n";

  let lines = original.split(/\r?\n/);
  let changed = 0;

  for (const [before, after] of replacements) {
    let matches = 0;
    let alreadyMigrated = 0;
    let inBlockComment = false;

    lines = lines.map((line) => {
      const trimmed = line.trim();

      if (inBlockComment) {
        if (trimmed.includes("*/")) inBlockComment = false;
        return line;
      }

      if (trimmed.startsWith("/*")) {
        inBlockComment = !trimmed.includes("*/");
        return line;
      }

      if (
        trimmed.startsWith("//") ||
        trimmed.startsWith("*") ||
        trimmed.startsWith("{/*")
      ) {
        return line;
      }

      if (line.includes(after)) {
        alreadyMigrated++;
        return line;
      }

      if (line.includes(before)) {
        matches++;
        return line.replace(before, after);
      }

      return line;
    });

    if (matches + alreadyMigrated !== 1) {
      throw new Error(
        `${relativeFile}: unexpected match count for ${before}`
      );
    }

    changed += matches;
  }

  if (changed > 0) {
    const importExists = lines.some(
      (line) =>
        /^\s*import\s/.test(line) &&
        /\buploadUrl\b/.test(line) &&
        line.includes("../config/api")
    );

    if (!importExists) {
      lines.unshift(
        'import { uploadUrl } from "../config/api";'
      );
    }
  }

  planned.push({
    filename,
    content: lines.join(newline),
    changed,
  });

  console.log(`${relativeFile}: ${changed} change(s)`);
}

if (apply) {
  for (const item of planned) {
    if (item.changed > 0) {
      fs.writeFileSync(item.filename, item.content, "utf8");
    }
  }
}

console.log("----------------------------------------");
console.log("Files inspected:", planned.length);
console.log(
  "Image changes:",
  planned.reduce((sum, item) => sum + item.changed, 0)
);
console.log(
  apply ? "MIGRATION APPLIED" : "DRY RUN PASSED"
);
