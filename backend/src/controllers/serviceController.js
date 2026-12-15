const {
  getAllServices,
  createService,
  updateService,
  deleteService,
  updateServiceStatus,
  updateServiceFeatured,
  getPublicServices,
  getFeaturedServices,
  getServiceBySlug,
  getServicesByCategorySlug,
  getServiceById,
} = require("../services/serviceService");


const deleteFile = require("../utils/deleteFile");
const listServices = async (req, res, next) => {
  try {
    const services = await getAllServices();

    return res.status(200).json({
      success: true,
      count: services.length,
      services,
    });
  } catch (error) {
    next(error);
  }
};
const addService = async (req, res, next) => {
  try {
    const {
      categoryId,
      name,
      slug,
      shortDescription,
      description,
      pricingInfo,
      isFeatured,
      isActive,
      displayOrder,
    } = req.body;

    const imagePath = req.file
      ? `/uploads/services/${req.file.filename}`
      : null;

    if (!categoryId || !name || !slug) {
      return res.status(400).json({
        success: false,
        message: "Category, name and slug are required",
      });
    }

    const parsedCategoryId = Number(categoryId);

    if (
      !Number.isInteger(parsedCategoryId) ||
      parsedCategoryId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid category id",
      });
    }

    const parsedDisplayOrder =
      displayOrder === undefined
        ? 0
        : Number(displayOrder);

    if (!Number.isInteger(parsedDisplayOrder)) {
      return res.status(400).json({
        success: false,
        message: "Display order must be an integer",
      });
    }

    const service = await createService({
      categoryId: parsedCategoryId,
      name: name.trim(),
      slug: slug.trim().toLowerCase(),
      shortDescription: shortDescription?.trim(),
      description: description?.trim(),
      pricingInfo: pricingInfo?.trim(),
      imagePath,
      isFeatured:
         isFeatured === "true" || isFeatured === true,

      isActive:
        isActive === undefined
        ? true
        : isActive === "true" || isActive === true,
      displayOrder: parsedDisplayOrder,
    });

    return res.status(201).json({
      success: true,
      message: "Service created successfully",
      service,
    });
  } catch (error) {
    if (
      error.number === 2627 ||
      error.number === 2601
    ) {
      return res.status(409).json({
        success: false,
        message: "Service name or slug already exists",
      });
    }

    if (error.number === 547) {
      return res.status(400).json({
        success: false,
        message: "Selected service category does not exist",
      });
    }

    next(error);
  }
};
const editService = async (req, res, next) => {
  try {
    const serviceId = Number(req.params.id);

    if (!Number.isInteger(serviceId) || serviceId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid service id",
      });
    }

    const {
      categoryId,
      name,
      slug,
      shortDescription,
      description,
      pricingInfo,
      isFeatured,
      isActive,
      displayOrder,
    } = req.body;

    // Validate required fields
    if (
      !categoryId ||
      typeof name !== "string" ||
      !name.trim() ||
      typeof slug !== "string" ||
      !slug.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Category, name and slug are required",
      });
    }

    const parsedCategoryId = Number(categoryId);

    if (
      !Number.isInteger(parsedCategoryId) ||
      parsedCategoryId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid category id",
      });
    }

    const parsedDisplayOrder =
      displayOrder === undefined
        ? 0
        : Number(displayOrder);

    if (!Number.isInteger(parsedDisplayOrder)) {
      return res.status(400).json({
        success: false,
        message: "Display order must be an integer",
      });
    }

    // Get existing service BEFORE updating
    const existingService = await getServiceById(
      serviceId
    );

    if (!existingService) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    // New image path, if an image was uploaded
    const imagePath = req.file
      ? `/uploads/services/${req.file.filename}`
      : null;

    // Update the existing service
    const service = await updateService(
      serviceId,
      {
        categoryId: parsedCategoryId,
        name: name.trim(),
        slug: slug.trim().toLowerCase(),
        shortDescription:
          typeof shortDescription === "string"
            ? shortDescription.trim()
            : null,
        description:
          typeof description === "string"
            ? description.trim()
            : null,
        pricingInfo:
          typeof pricingInfo === "string"
            ? pricingInfo.trim()
            : null,
        imagePath,
        isFeatured:
          isFeatured === "true" ||
          isFeatured === true,
        isActive:
          isActive === undefined
            ? true
            : isActive === "true" ||
              isActive === true,
        displayOrder: parsedDisplayOrder,
      }
    );

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    // Delete old image ONLY after SQL update succeeds
    if (
      req.file &&
      existingService.image_path &&
      existingService.image_path !== service.image_path
    ) {
      deleteFile(existingService.image_path);
    }

    return res.status(200).json({
      success: true,
      message: "Service updated successfully",
      service,
    });

  } catch (error) {
    if (
      error.number === 2627 ||
      error.number === 2601
    ) {
      return res.status(409).json({
        success: false,
        message: "Service name or slug already exists",
      });
    }

    if (error.number === 547) {
      return res.status(400).json({
        success: false,
        message: "Selected service category does not exist",
      });
    }

    next(error);
  }
};
const removeService = async (req, res, next) => {
  try {
    const serviceId = Number(req.params.id);

    if (!Number.isInteger(serviceId) || serviceId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid service id",
      });
    }
    const existingService = await getServiceById(
  serviceId
);

if (!existingService) {
  return res.status(404).json({
    success: false,
    message: "Service not found",
  });
}

const service = await deleteService(serviceId);

if (existingService.image_path) {
  deleteFile(existingService.image_path);
}

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }
    return res.status(200).json({
      success: true,
      message: "Service deleted successfully",
      service,
    });
  } catch (error) {

     // SQL Server foreign-key constraint violation.
  if (error.number === 547) {
    return res.status(409).json({
      success: false,
      message:
        "This service is referenced by other records and cannot be deleted.",
    });
  }

    next(error);
  }
};
const changeServiceStatus = async (req, res, next) => {
  try {
    const serviceId = Number(req.params.id);

    if (!Number.isInteger(serviceId) || serviceId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid service id",
      });
    }

    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
    }

    const service = await updateServiceStatus(
      serviceId,
      isActive
    );

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Service activated successfully"
        : "Service deactivated successfully",
      service,
    });
  } catch (error) {
    next(error);
  }
};
const changeServiceFeatured = async (
  req,
  res,
  next
) => {
  try {
    const serviceId = Number(req.params.id);

    if (
      !Number.isInteger(serviceId) ||
      serviceId <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid service id",
      });
    }

    const { isFeatured } = req.body;

    if (typeof isFeatured !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isFeatured must be true or false",
      });
    }

    const service = await updateServiceFeatured(
      serviceId,
      isFeatured
    );

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: isFeatured
        ? "Service marked as featured"
        : "Service removed from featured",
      service,
    });
  } catch (error) {
    next(error);
  }
};
const listPublicServices = async (req, res, next) => {
  try {
    const services = await getPublicServices();

    return res.status(200).json({
      success: true,
      count: services.length,
      services,
    });
  } catch (error) {
    next(error);
  }
};

const listFeaturedServices = async (req, res, next) => {
  try {
    const services = await getFeaturedServices();

    return res.status(200).json({
      success: true,
      count: services.length,
      services,
    });
  } catch (error) {
    next(error);
  }
};

const showServiceBySlug = async (req, res, next) => {
  try {
    const service = await getServiceBySlug(
      req.params.slug
    );

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    return res.status(200).json({
      success: true,
      service,
    });
  } catch (error) {
    next(error);
  }
};

const listServicesByCategory = async (
  req,
  res,
  next
) => {
  try {
    const services = await getServicesByCategorySlug(
      req.params.categorySlug
    );

    return res.status(200).json({
      success: true,
      count: services.length,
      services,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listServices,
  addService,
  editService,
  removeService,
  changeServiceStatus,
  changeServiceFeatured,
  listPublicServices,
  listFeaturedServices,
  showServiceBySlug,
  listServicesByCategory


};