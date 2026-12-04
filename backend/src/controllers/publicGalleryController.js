const {
  getPublicGalleryImages,
  getPublicFeaturedGalleryImages,
  getPublicGalleryImagesByProject
} = require("../services/galleryService");

// GET /api/gallery
const listPublicGalleryImages = async (
  req,
  res,
  next
) => {
  try {
    const images = await getPublicGalleryImages();

    return res.status(200).json({
      success: true,
      count: images.length,
      images,
    });

  } catch (error) {
    next(error);
  }
};
const listPublicFeaturedGalleryImages = async (
  req,
  res,
  next
) => {
  try {
    const images =
      await getPublicFeaturedGalleryImages();

    return res.status(200).json({
      success: true,
      count: images.length,
      images,
    });

  } catch (error) {
    next(error);
  }
};

const listPublicGalleryImagesByProject = async (
  req,
  res,
  next
) => {
  try {
    const projectSlug = req.params.projectSlug
      .trim()
      .toLowerCase();

    // Validate project slug
    if (
      projectSlug.length > 220 ||
      !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(
        projectSlug
      )
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project slug",
      });
    }

    // Retrieve published gallery images
    const images =
      await getPublicGalleryImagesByProject(
        projectSlug
      );

    return res.status(200).json({
      success: true,
      projectSlug,
      count: images.length,
      images,
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  listPublicGalleryImages,
    listPublicFeaturedGalleryImages,
    listPublicGalleryImagesByProject

};