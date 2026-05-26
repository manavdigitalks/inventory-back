const express = require("express");
const router = express.Router();
const roleController = require("../controller/role");

router.post("/", roleController.createRole);
router.get("/", roleController.fetchAllRoles);
router.get("/:id", roleController.fetchRoleById);
router.put("/:id", roleController.roleUpdate);
router.delete("/:id", roleController.roleDelete);

module.exports = router;
