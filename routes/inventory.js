const express = require("express");
const router = express.Router();
const {
  createInward,
  createOutward,
  updateInward,
  updateOutward,
  deleteTransaction,
  fetchAllTransactions,
  fetchTransactionById,
  fetchBatchStock,
  fetchAllInwards,
  fetchAllOutwards,
  fetchSuggestedBatches
} = require("../controller/inventory");
const authMiddleware = require("../middleware/auth");

router.get("/batches/suggest", authMiddleware, fetchSuggestedBatches);
router.post("/inward", authMiddleware, createInward);
router.post("/outward", authMiddleware, createOutward);
router.put("/inward/:id", authMiddleware, updateInward);
router.put("/outward/:id", authMiddleware, updateOutward);
router.delete("/:id", authMiddleware, deleteTransaction);
router.get("/transactions", authMiddleware, fetchAllTransactions);
router.get("/transactions/inward", authMiddleware, fetchAllInwards);
router.get("/transactions/outward", authMiddleware, fetchAllOutwards);
router.get("/transactions/:id", authMiddleware, fetchTransactionById);
router.get("/stock", authMiddleware, fetchBatchStock);

module.exports = router;
