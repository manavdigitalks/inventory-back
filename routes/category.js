const express = require("express");
const router = express.Router();
const {
  createCategory,
  fetchAllCategories,
  fetchCategoryDropdown,
  fetchCategoryById,
  categoryUpdate,
  categoryDelete,
} = require("../controller/category");
const authMiddleware = require("../middleware/auth");

router.post("/", authMiddleware, createCategory);
router.get("/dropdown", authMiddleware, fetchCategoryDropdown);
router.get("/", authMiddleware, fetchAllCategories);
router.get("/:id", authMiddleware, fetchCategoryById);
router.put("/:id", authMiddleware, categoryUpdate);
router.delete("/:id", authMiddleware, categoryDelete);

module.exports = router;
