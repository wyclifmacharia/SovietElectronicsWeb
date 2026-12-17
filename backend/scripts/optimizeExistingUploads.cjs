const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const ROOT = path.resolve(__dirname, "..");
const UPLOADS_DIR = path.join(ROOT, "uploads");
const BACKUP_DIR = path.join(
  ROOT,
  "uploads_backup_before_optimization"
);

const TARGET_DIRS = [
  path.join(UPLOADS_DIR, "services"),
  path.join(UPLOADS_DIR, "projects"),
  path.join(UPLOADS_DIR, "gallery"),
];

const MIN_SIZE_BYTES = 150 * 1024; // only optimize files above 150 KB
const MAX_DIMENSION = 1600;

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function walkFiles(dirPath) {
  if (!fs.existsSync(dirPath)) return [];

  const entries = fs.readdirSync(dirPath, {
    withFileTypes: true,
  });

  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);

    if (entry.isDirectory()) {
      files.push(...walkFiles(fullPath));
    } else {
      files.push(fullPath);
    }
  }

  return files;
}

function isSupportedImage(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return [".jpg", ".jpeg", ".png", ".webp"].includes(ext);
}

function formatKB(bytes) {
  return `${Math.round((bytes / 1024) * 10) / 10} KB`;
}

async function optimizeFile(filePath) {
  const stat = fs.statSync(filePath);

  if (stat.size < MIN_SIZE_BYTES) {
    return {
      filePath,
      skipped: true,
      reason: "Below threshold",
      before: stat.size,
      after: stat.size,
      saved: 0,
    };
  }

  const relativePath = path.relative(UPLOADS_DIR, filePath);
  const backupPath = path.join(BACKUP_DIR, relativePath);

  ensureDir(path.dirname(backupPath));

  if (!fs.existsSync(backupPath)) {
    fs.copyFileSync(filePath, backupPath);
  }

  const ext = path.extname(filePath).toLowerCase();
  const image = sharp(filePath);
  const metadata = await image.metadata();

  let pipeline = sharp(filePath).rotate();

  const width = metadata.width || 0;
  const height = metadata.height || 0;
  const largestSide = Math.max(width, height);

  if (largestSide > MAX_DIMENSION) {
    pipeline = pipeline.resize({
      width: width >= height ? MAX_DIMENSION : null,
      height: height > width ? MAX_DIMENSION : null,
      fit: "inside",
      withoutEnlargement: true,
    });
  }

  let outputBuffer;

  if (ext === ".jpg" || ext === ".jpeg") {
    outputBuffer = await pipeline
      .jpeg({
        quality: 76,
        mozjpeg: true,
      })
      .toBuffer();
  } else if (ext === ".png") {
    outputBuffer = await pipeline
      .png({
        compressionLevel: 9,
        adaptiveFiltering: true,
        palette: true,
        effort: 10,
      })
      .toBuffer();
  } else if (ext === ".webp") {
    outputBuffer = await pipeline
      .webp({
        quality: 76,
        effort: 6,
      })
      .toBuffer();
  } else {
    return {
      filePath,
      skipped: true,
      reason: "Unsupported extension",
      before: stat.size,
      after: stat.size,
      saved: 0,
    };
  }

  const before = stat.size;
  const after = outputBuffer.length;

  if (after >= before) {
    return {
      filePath,
      skipped: true,
      reason: "Optimization not smaller",
      before,
      after: before,
      saved: 0,
    };
  }

  fs.writeFileSync(filePath, outputBuffer);

  return {
    filePath,
    skipped: false,
    reason: "Optimized",
    before,
    after,
    saved: before - after,
  };
}

async function main() {
  ensureDir(BACKUP_DIR);

  const allFiles = TARGET_DIRS.flatMap(walkFiles).filter(
    isSupportedImage
  );

  console.log(`Found ${allFiles.length} image(s).`);
  console.log("");

  const results = [];

  for (const filePath of allFiles) {
    try {
      const result = await optimizeFile(filePath);
      results.push(result);

      const rel = path.relative(ROOT, filePath);

      if (result.skipped) {
        console.log(
          `[SKIP] ${rel} | ${result.reason} | ${formatKB(result.before)}`
        );
      } else {
        console.log(
          `[OK]   ${rel} | ${formatKB(result.before)} -> ${formatKB(
            result.after
          )} | saved ${formatKB(result.saved)}`
        );
      }
    } catch (error) {
      console.log(
        `[ERR]  ${path.relative(ROOT, filePath)} | ${error.message}`
      );
    }
  }

  const optimized = results.filter((item) => !item.skipped);
  const totalBefore = optimized.reduce(
    (sum, item) => sum + item.before,
    0
  );
  const totalAfter = optimized.reduce(
    (sum, item) => sum + item.after,
    0
  );
  const totalSaved = optimized.reduce(
    (sum, item) => sum + item.saved,
    0
  );

  console.log("");
  console.log("======================================");
  console.log("OPTIMIZATION SUMMARY");
  console.log("======================================");
  console.log(`Optimized files: ${optimized.length}`);
  console.log(`Total before:    ${formatKB(totalBefore)}`);
  console.log(`Total after:     ${formatKB(totalAfter)}`);
  console.log(`Total saved:     ${formatKB(totalSaved)}`);
  console.log(`Backup folder:   ${BACKUP_DIR}`);
  console.log("======================================");
}

main().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});