const {
  getAllCategories,
  createCategory,
    updateCategory,
    deleteCategory,
    getPublicCategories
} = require("../services/serviceCategoryService");

const listCategories = async (req, res, next) => {
  try {
    const categories = await getAllCategories();

    return res.status(200).json({
      success: true,
      count: categories.length,
      categories,
    });
  } catch (error) {
    next(error);
  }
};
const addCategory = async (req, res, next) => {
  try {
    const {
      name,
      slug,
      description,
      isActive,
    } = req.body;

    if (!name || !slug) {
      return res.status(400).json({
        success: false,
        message: "Name and slug are required",
      });
    }

    const category = await createCategory({
      name: name.trim(),
      slug: slug.trim().toLowerCase(),
      description: description?.trim(),
      isActive:
        typeof isActive === "boolean"
          ? isActive
          : true,
    });

    return res.status(201).json({
      success: true,
      message: "Service category created successfully",
      category,
    });
  } catch (error) {
    if (
      error.number === 2627 ||
      error.number === 2601
    ) {
      return res.status(409).json({
        success: false,
        message: "Category name or slug already exists",
      });
    }

    next(error);
  }
};
const editCategory = async (req, res, next) => {
  try {
    const categoryId = Number(req.params.id);

    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid category id",
      });
    }

    const {
      name,
      slug,
      description,
      isActive,
    } = req.body;

    if (!name || !slug) {
      return res.status(400).json({
        success: false,
        message: "Name and slug are required",
      });
    }

    const category = await updateCategory(
      categoryId,
      {
        name: name.trim(),
        slug: slug.trim().toLowerCase(),
        description: description?.trim(),
        isActive:
          typeof isActive === "boolean"
            ? isActive
            : true,
      }
    );

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Service category not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service category updated successfully",
      category,
    });
  } catch (error) {
    if (
      error.number === 2627 ||
      error.number === 2601
    ) {
      return res.status(409).json({
        success: false,
        message: "Category name or slug already exists",
      });
    }

    next(error);
  }
};
const removeCategory = async (req, res, next) => {
  try {
    const categoryId = Number(req.params.id);

    if (!Number.isInteger(categoryId) || categoryId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid category id",
      });
    }

    const category = await deleteCategory(categoryId);

    if (!category) {
      return res.status(404).json({
        success: false,
        message: "Service category not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Service category deleted successfully",
      category,
    });
  } catch (error) {

    // SQL Server foreign-key constraint violation.
  // Prevent deleting a category referenced by services.
  if (error.number === 547) {
    return res.status(409).json({
      success: false,
      message:
        "This category contains linked records and cannot be deleted.",
    });
  }
    next(error);
  }
};
const listPublicCategories = async (req, res, next) => {
  try {
    const categories = await getPublicCategories();

    return res.status(200).json({
      success: true,
      count: categories.length,
      categories,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  listCategories,
    addCategory,
    editCategory,
    listPublicCategories,

    removeCategory,
};