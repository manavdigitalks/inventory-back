const express = require("express");
const router = express.Router();
const {
  createProduct,
  fetchAllProducts,
  fetchProductById,
  productUpdate,
  productDelete,
  fetchProductDropdown,
  fetchProductHistory
} = require("../controller/product");
const authMiddleware = require("../middleware/auth");

router.get("/dropdown", authMiddleware, fetchProductDropdown);
router.post("/", authMiddleware, createProduct);
router.get("/", authMiddleware, fetchAllProducts);
router.get("/:id/history", authMiddleware, fetchProductHistory);
router.get("/:id", authMiddleware, fetchProductById);
router.put("/:id", authMiddleware, productUpdate);
router.delete("/:id", authMiddleware, productDelete);

module.exports = router;
