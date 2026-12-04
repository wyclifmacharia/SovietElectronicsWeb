const {
  getAllProjects,
  createProject,
  updateProject,
  deleteProject,
  updateProjectCoverImage,
  updateProjectStatus,
  updateProjectFeatured,
  updateProjectVisibility,
  
} = require("../services/projectService");
const deleteProjectImage = require("../utils/deleteProjectImage");

// List all projects
const listProjects = async (req, res, next) => {
  try {
    const projects = await getAllProjects();

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    next(error);
  }
};
// Validate date format (YYYY-MM-DD)
const isValidDate = (value) => {
  if (value === undefined || value === null || value === "") {
    return true;
  }

  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
};
// Add a new project
const addProject = async (req, res, next) => {
  try {
    const {
      categoryId,
      title,
      slug,
      shortDescription,
      description,
      clientName,
      location,
      status,
      startDate,
      completionDate,
      isFeatured,
      isActive,
      displayOrder,
    } = req.body;

    // Required fields
    if (
      !categoryId ||
      typeof title !== "string" ||
      !title.trim() ||
      typeof slug !== "string" ||
      !slug.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Category, title and slug are required",
      });
    }

    const parsedCategoryId = Number(categoryId);

    if (
      !Number.isSafeInteger(parsedCategoryId) ||
      parsedCategoryId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid category id",
      });
    }

    const normalizedTitle = title.trim();
    const normalizedSlug = slug.trim().toLowerCase();

    if (normalizedTitle.length > 200 || normalizedSlug.length > 220) {
      return res.status(400).json({
        success: false,
        message: "Project title or slug is too long",
      });
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalizedSlug)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project slug format",
      });
    }

    // Optional text field validation
    const textFields = [
      ["shortDescription", 500],
      ["description", null],
      ["clientName", 150],
      ["location", 200],
    ];

    for (const [field, maxLength] of textFields) {
      const value = req.body[field];

      if (
        value != null &&
        (
          typeof value !== "string" ||
          (maxLength !== null && value.trim().length > maxLength)
        )
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid ${field}`,
        });
      }
    }

    // Project status validation
    const normalizedStatus = status === undefined
      ? "PLANNED"
      : status;

    const allowedStatuses = [
      "PLANNED",
      "ONGOING",
      "COMPLETED",
    ];

    if (!allowedStatuses.includes(normalizedStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project status",
      });
    }

    // Date validation
    if (!isValidDate(startDate) || !isValidDate(completionDate)) {
      return res.status(400).json({
        success: false,
        message: "Dates must use a valid YYYY-MM-DD format",
      });
    }

    if (
      startDate &&
      completionDate &&
      completionDate < startDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Completion date cannot be before start date",
      });
    }

    // Boolean validation
    if (
      (isFeatured !== undefined && typeof isFeatured !== "boolean") ||
      (isActive !== undefined && typeof isActive !== "boolean")
    ) {
      return res.status(400).json({
        success: false,
        message: "isFeatured and isActive must be booleans",
      });
    }

    const parsedDisplayOrder =
      displayOrder === undefined ? 0 : displayOrder;

    if (
      !Number.isSafeInteger(parsedDisplayOrder) ||
      parsedDisplayOrder < 0 ||
      parsedDisplayOrder > 2147483647
    ) {
      return res.status(400).json({
        success: false,
        message: "Display order must be a non-negative integer",
      });
    }

    const project = await createProject({
      categoryId: parsedCategoryId,
      title: normalizedTitle,
      slug: normalizedSlug,
      shortDescription: shortDescription?.trim() || null,
      description: description?.trim() || null,
      clientName: clientName?.trim() || null,
      location: location?.trim() || null,
      status: normalizedStatus,
      startDate: startDate || null,
      completionDate: completionDate || null,
      isFeatured: isFeatured ?? false,
      isActive: isActive ?? true,
      displayOrder: parsedDisplayOrder,
    });

    return res.status(201).json({
      success: true,
      message: "Project created successfully",
      project,
    });

  } catch (error) {
    const sqlErrorNumber =
      error.number ?? error.originalError?.info?.number;

    if (sqlErrorNumber === 2627 || sqlErrorNumber === 2601) {
      return res.status(409).json({
        success: false,
        message: "Project slug already exists",
      });
    }

    if (sqlErrorNumber === 547) {
      return res.status(400).json({
        success: false,
        message: "Invalid category or project constraint",
      });
    }

    next(error);
  }
  };
  // Edit an existing project
  const editProject = async (req, res, next) => {
  try {
    const projectId = Number(req.params.id);

    if (!Number.isSafeInteger(projectId) || projectId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid project id",
      });
    }

    const {
      categoryId,
      title,
      slug,
      shortDescription,
      description,
      clientName,
      location,
      status,
      startDate,
      completionDate,
      isFeatured,
      isActive,
      displayOrder,
    } = req.body;

    if (
      !categoryId ||
      typeof title !== "string" ||
      !title.trim() ||
      typeof slug !== "string" ||
      !slug.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Category, title and slug are required",
      });
    }

    const parsedCategoryId = Number(categoryId);

    if (
      !Number.isSafeInteger(parsedCategoryId) ||
      parsedCategoryId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid category id",
      });
    }

    const normalizedTitle = title.trim();
    const normalizedSlug = slug.trim().toLowerCase();

    if (
      normalizedTitle.length > 200 ||
      normalizedSlug.length > 220 ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalizedSlug)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project title or slug",
      });
    }

    const textFields = [
      ["shortDescription", 500],
      ["description", null],
      ["clientName", 150],
      ["location", 200],
    ];

    for (const [field, maxLength] of textFields) {
      const value = req.body[field];

      if (
        value != null &&
        (
          typeof value !== "string" ||
          (maxLength !== null && value.trim().length > maxLength)
        )
      ) {
        return res.status(400).json({
          success: false,
          message: `Invalid ${field}`,
        });
      }
    }

    const normalizedStatus = status ?? "PLANNED";

    if (
      !["PLANNED", "ONGOING", "COMPLETED"].includes(normalizedStatus)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project status",
      });
    }

    if (!isValidDate(startDate) || !isValidDate(completionDate)) {
      return res.status(400).json({
        success: false,
        message: "Dates must use a valid YYYY-MM-DD format",
      });
    }

    if (
      startDate &&
      completionDate &&
      completionDate < startDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Completion date cannot be before start date",
      });
    }

    if (
      (isFeatured !== undefined && typeof isFeatured !== "boolean") ||
      (isActive !== undefined && typeof isActive !== "boolean")
    ) {
      return res.status(400).json({
        success: false,
        message: "isFeatured and isActive must be booleans",
      });
    }

    const parsedDisplayOrder = displayOrder ?? 0;

    if (
      !Number.isSafeInteger(parsedDisplayOrder) ||
      parsedDisplayOrder < 0 ||
      parsedDisplayOrder > 2147483647
    ) {
      return res.status(400).json({
        success: false,
        message: "Display order must be a non-negative integer",
      });
    }

    const project = await updateProject(projectId, {
      categoryId: parsedCategoryId,
      title: normalizedTitle,
      slug: normalizedSlug,
      shortDescription: shortDescription?.trim() || null,
      description: description?.trim() || null,
      clientName: clientName?.trim() || null,
      location: location?.trim() || null,
      status: normalizedStatus,
      startDate: startDate || null,
      completionDate: completionDate || null,
      isFeatured: isFeatured ?? false,
      isActive: isActive ?? true,
      displayOrder: parsedDisplayOrder,
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Project updated successfully",
      project,
    });

  } catch (error) {
    const sqlErrorNumber =
      error.number ?? error.originalError?.info?.number;

    if (sqlErrorNumber === 2627 || sqlErrorNumber === 2601) {
      return res.status(409).json({
        success: false,
        message: "Project slug already exists",
      });
    }

    if (sqlErrorNumber === 547) {
      return res.status(400).json({
        success: false,
        message: "Invalid category or project constraint",
      });
    }

    next(error);
  }
};
// Remove a project
const removeProject = async (req, res, next) => {
  try {
    const projectId = Number(req.params.id);

    // Validate project ID
    if (
      !Number.isSafeInteger(projectId) ||
      projectId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project id",
      });
    }

    // Delete project from SQL Server first
    const project = await deleteProject(projectId);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    // Remove associated image only after
    // the database deletion succeeds
    if (project.cover_image_path) {
      const imageDeleted = await deleteProjectImage(
        project.cover_image_path
      );

      if (!imageDeleted) {
        console.warn(
          "Project deleted, but image cleanup was not confirmed:",
          project.cover_image_path
        );
      }
    }

    return res.status(200).json({
      success: true,
      message: "Project deleted successfully",
      project,
    });

  } catch (error) {
    const sqlErrorNumber =
      error.number ?? error.originalError?.info?.number;

    if (sqlErrorNumber === 547) {
      return res.status(409).json({
        success: false,
        message:
          "Project cannot be deleted because related records exist",
      });
    }

    next(error);
  }
};// Upload project cover image
const uploadProjectCoverImage = async (
  req,
  res,
  next
) => {
  try {
    const projectId = Number(req.params.id);

    if (
      !Number.isSafeInteger(projectId) ||
      projectId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project id",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Project cover image is required",
      });
    }

    const coverImagePath =
      `/uploads/projects/${req.file.filename}`;

    const project = await updateProjectCoverImage(
      projectId,
      coverImagePath
    );

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    // Database update succeeded.
    req.projectImageCommitted = true;
    // Remove the previous cover image after SQL update succeeds
if (
  project.previous_cover_image_path &&
  project.previous_cover_image_path !==
    project.cover_image_path
) {
  await deleteProjectImage(
    project.previous_cover_image_path
  );
}

    return res.status(200).json({
      success: true,
      message: "Project cover image uploaded successfully",
      project,
    });

  } catch (error) {
    next(error);
  }
};
const changeProjectStatus = async (
  req,
  res,
  next
) => {
  try {
    const projectId = Number(req.params.id);

    // Validate project ID
    if (
      !Number.isSafeInteger(projectId) ||
      projectId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project id",
      });
    }

    const { status } = req.body;

    // Validate status
    const allowedStatuses = [
      "PLANNED",
      "ONGOING",
      "COMPLETED",
    ];

    if (
      typeof status !== "string" ||
      !allowedStatuses.includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Status must be PLANNED, ONGOING or COMPLETED",
      });
    }

    // Update project status in SQL Server
    const project = await updateProjectStatus(
      projectId,
      status
    );

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Project status updated successfully",
      project,
    });

  } catch (error) {
    next(error);
  }
};
const changeProjectFeatured = async (
  req,
  res,
  next
) => {
  try {
    const projectId = Number(req.params.id);

    // Validate project ID
    if (
      !Number.isSafeInteger(projectId) ||
      projectId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project id",
      });
    }

    const { isFeatured } = req.body;

    // Require a real JSON boolean
    if (typeof isFeatured !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isFeatured must be true or false",
      });
    }

    const project = await updateProjectFeatured(
      projectId,
      isFeatured
    );

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: isFeatured
        ? "Project marked as featured successfully"
        : "Project removed from featured successfully",
      project,
    });

  } catch (error) {
    next(error);
  }
};
const changeProjectVisibility = async (
  req,
  res,
  next
) => {
  try {
    const projectId = Number(req.params.id);

    // Validate project ID
    if (
      !Number.isSafeInteger(projectId) ||
      projectId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project id",
      });
    }

    const { isActive } = req.body || {};

    // Only accept actual JSON booleans
    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
    }

    // Update project visibility
    const project = await updateProjectVisibility(
      projectId,
      isActive
    );

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Project published successfully"
        : "Project unpublished successfully",
      project,
    });

  } catch (error) {
    next(error);
  }
};




  module.exports = {
    listProjects,
    addProject,
    editProject,
    removeProject,
    uploadProjectCoverImage,
    changeProjectStatus,
    changeProjectFeatured,
    changeProjectVisibility,

};