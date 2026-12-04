const express = require("express");

const {
  listCategories,
    addCategory,
    editCategory,
    removeCategory,
} = require("../controllers/serviceCategoryController");

const protectAdmin = require("../middleware/protectAdmin");

const router = express.Router();

router.get("/", protectAdmin, listCategories);
router.post("/", protectAdmin, addCategory);
router.put("/:id", protectAdmin, editCategory);
router.delete("/:id", protectAdmin, removeCategory);
module.exports = router;