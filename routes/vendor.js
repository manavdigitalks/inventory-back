const express = require("express");
const router = express.Router();
const {
  createVendor,
  fetchAllVendors,
  fetchVendorDropdown,
  fetchVendorById,
  vendorUpdate,
  vendorDelete,
} = require("../controller/vendor");
const authMiddleware = require("../middleware/auth");

router.post("/", authMiddleware, createVendor);
router.get("/dropdown", authMiddleware, fetchVendorDropdown);
router.get("/", authMiddleware, fetchAllVendors);
router.get("/:id", authMiddleware, fetchVendorById);
router.put("/:id", authMiddleware, vendorUpdate);
router.delete("/:id", authMiddleware, vendorDelete);

module.exports = router;
