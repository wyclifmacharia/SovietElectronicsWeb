const fs = require("node:fs");
const path = require("node:path");

const srcRoot = path.join(__dirname, "src");

const targetFiles = [
  "App.jsx",
  "SiteRoutes.jsx",

  // Administrator components
  "admin/AdminActivityTrend.jsx",
  "admin/AdminBookings.jsx",
  "admin/AdminContactMessages.jsx",
  "admin/AdminDashboardStats.jsx",
  "admin/AdminGallery.jsx",
  "admin/AdminLogin.jsx",
  "admin/AdminProjects.jsx",
  "admin/AdminServicesCategories.jsx",
  "admin/AdminTestimonials.jsx",
  "admin/AdminUsers.jsx",
  "admin/AdminWebsiteSettings.jsx",
  "admin/BookingScheduleModal.jsx",
  "admin/BookingSchedulePanel.jsx",
  "admin/BookingStatusPanel.jsx",
  "admin/CategoryManageModal.jsx",
  "admin/ContactMessageDetailsModal.jsx",
  "admin/ContactMessageManageModal.jsx",
  "admin/GalleryControlsModal.jsx",
  "admin/GalleryEditModal.jsx",
  "admin/GalleryReplaceModal.jsx",
  "admin/GalleryUploadModal.jsx",
  "admin/ProjectControlsModal.jsx",
  "admin/ProjectCoverModal.jsx",
  "admin/ProjectManageModal.jsx",
  "admin/ServiceControlsModal.jsx",
  "admin/ServiceManageModal.jsx",
  "admin/ServiceOfferingsModal.jsx",
  "admin/testimonialAdminApi.js",

  // Public website components
  "components/BookingSection.jsx",
  "components/ContactSection.jsx",
  "components/GallerySection.jsx",
  "components/ProjectGalleryAction.jsx",
  "components/ProjectsSection.jsx",
  "components/PublicVisitorTracker.jsx",
  "components/ReviewsPage.jsx",
  "components/ServicesSection.jsx",
  "components/TestimonialsSection.jsx",
];

const apply = process.argv.includes("--apply");

const changes = [];

let totalReplacements = 0;

// Validate all target files before writing anything.
for (const relativeFile of targetFiles) {
  const filePath = path.join(srcRoot, relativeFile);

  if (!fs.existsSync(filePath)) {
    throw new Error(
      "Required source file missing: " + relativeFile
    );
  }
}

for (const relativeFile of targetFiles) {
  const filePath = path.join(srcRoot, relativeFile);

  const original = fs.readFileSync(
    filePath,
    "utf8"
  );

  let replacements = 0;

  let insideBlockComment = false;

  const updatedLines = original
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();

      // Preserve existing commented-out code.
      if (insideBlockComment) {
        if (trimmed.includes("*/")) {
          insideBlockComment = false;
        }

        return line;
      }

      if (trimmed.startsWith("/*")) {
        if (!trimmed.includes("*/")) {
          insideBlockComment = true;
        }

        return line;
      }

      if (
        trimmed.startsWith("//") ||
        trimmed.startsWith("*") ||
        trimmed.startsWith("{/*")
      ) {
        return line;
      }

      return line.replace(
        /(?<![\w$.])fetch(?=\s*\()/g,
        () => {
          replacements++;
          return "apiFetch";
        }
      );
    });

  if (replacements === 0) {
    console.log("SKIPPED: " + relativeFile);
    continue;
  }

  const importPath = relativeFile.includes("/")
    ? "../config/api"
    : "./config/api";

  const importStatement =
    'import { apiFetch } from "' +
    importPath +
    '";';

  const newline = original.includes("\r\n")
    ? "\r\n"
    : "\n";

  let updated = updatedLines.join(newline);

  if (
    !/import\s*\{[^}]*\bapiFetch\b[^}]*\}/.test(
      updated
    )
  ) {
    updated =
      importStatement +
      newline +
      updated;
  }

  changes.push({
    filePath,
    relativeFile,
    updated,
    replacements,
  });

  totalReplacements += replacements;

  console.log(
    "READY: " +
      relativeFile +
      " | API requests: " +
      replacements
  );
}

console.log("\n--------------------------------");
console.log("FILES TO UPDATE: " + changes.length);
console.log("API REPLACEMENTS: " + totalReplacements);
console.log("--------------------------------");

if (!apply) {
  console.log(
    "DRY RUN ONLY - No files modified."
  );

  console.log(
    "Run again with --apply to save changes."
  );

  process.exit(0);
}

for (const change of changes) {
  fs.writeFileSync(
    change.filePath,
    change.updated,
    "utf8"
  );
}

console.log(
  "\nFRONTEND API MIGRATION COMPLETED."
);