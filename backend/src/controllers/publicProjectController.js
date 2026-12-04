const {
  getPublicProjects,
  getPublicFeaturedProjects,
  getPublicProjectsByCategory,
  getPublicProjectBySlug,
} = require("../services/projectService");

const listPublicProjects = async (
  req,
  res,
  next
) => {
  try {
    const projects = await getPublicProjects();

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    next(error);
  }
};
const listPublicFeaturedProjects = async (
  req,
  res,
  next
) => {
  try {
    const projects =
      await getPublicFeaturedProjects();

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    next(error);
  }
};
const listPublicProjectsByCategory = async (
  req,
  res,
  next
) => {
  try {
    const categorySlug = req.params.categorySlug
      .trim()
      .toLowerCase();

    if (
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(
        categorySlug
      ) ||
      categorySlug.length > 120
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid category slug",
      });
    }

    const projects =
      await getPublicProjectsByCategory(
        categorySlug
      );

    return res.status(200).json({
      success: true,
      category: categorySlug,
      count: projects.length,
      projects,
    });

  } catch (error) {
    next(error);
  }
};
const showPublicProjectBySlug = async (
  req,
  res,
  next
) => {
  try {
    const slug = req.params.slug
      .trim()
      .toLowerCase();

    // Validate project slug
    if (
      slug.length > 220 ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project slug",
      });
    }

    // Retrieve published project
    const project = await getPublicProjectBySlug(
      slug
    );

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    return res.status(200).json({
      success: true,
      project,
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  listPublicProjects,
  listPublicFeaturedProjects,
  listPublicProjectsByCategory,
  showPublicProjectBySlug,
};