var express = require("express");
var router = express.Router();

router.use("/health", require("./health"));
router.use("/user", require("./user"));
router.use("/role", require("./role"));
router.use("/category", require("./category"));
router.use("/product", require("./product"));
router.use("/vendor", require("./vendor"));
router.use("/inventory", require("./inventory"));

module.exports = router;
