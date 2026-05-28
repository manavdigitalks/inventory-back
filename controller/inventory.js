const {
  createInwardService,
  createOutwardService,
  updateInwardService,
  updateOutwardService,
  deleteTransactionService,
  fetchAllTransactionsService,
  fetchTransactionByIdService,
  fetchBatchStockService,
  fetchSuggestedBatchesService,
  fetchExpiryAlertsService,
  exportTransactionsToExcelService,
  fetchProductLowStockService
} = require("../service/inventory");

exports.fetchSuggestedBatches = async (req, res) => {
  try {
    const { product, strategy } = req.query;
    const batches = await fetchSuggestedBatchesService({ product, strategy });
    return res.status(200).json({ status: "Success", message: "Suggested batches fetched", data: batches });
  } catch (error) {
    return res.status(400).json({ status: "Fail", message: error.message });
  }
};

exports.createInward = async (req, res) => {
  try {
    const tx = await createInwardService(req.body);
    return res.status(201).json({ status: "Success", message: "Inward transaction created", data: tx });
  } catch (error) {
    return res.status(400).json({ status: "Fail", message: error.message });
  }
};

exports.createOutward = async (req, res) => {
  try {
    const tx = await createOutwardService(req.body);
    return res.status(201).json({ status: "Success", message: "Outward transaction created", data: tx });
  } catch (error) {
    return res.status(400).json({ status: "Fail", message: error.message });
  }
};

exports.updateInward = async (req, res) => {
  try {
    const tx = await updateInwardService(req.params.id, req.body);
    return res.status(200).json({ status: "Success", message: "Inward transaction updated", data: tx });
  } catch (error) {
    return res.status(400).json({ status: "Fail", message: error.message });
  }
};

exports.updateOutward = async (req, res) => {
  try {
    const tx = await updateOutwardService(req.params.id, req.body);
    return res.status(200).json({ status: "Success", message: "Outward transaction updated", data: tx });
  } catch (error) {
    return res.status(400).json({ status: "Fail", message: error.message });
  }
};

exports.deleteTransaction = async (req, res) => {
  try {
    await deleteTransactionService(req.params.id);
    return res.status(200).json({ status: "Success", message: "Transaction reverted and deleted" });
  } catch (error) {
    return res.status(400).json({ status: "Fail", message: error.message });
  }
};

exports.fetchAllTransactions = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const type = req.query.type || "";
    const { total, data } = await fetchAllTransactionsService({ page, limit, type });
    return res.status(200).json({
      status: "Success",
      message: "Transactions fetched",
      pagination: { totalRecords: total, currentPage: page, totalPages: Math.ceil(total / limit), limit },
      data
    });
  } catch (error) {
    return res.status(500).json({ status: "Fail", message: error.message });
  }
};

exports.fetchAllInwards = async (req, res) => {
  req.query.type = "INWARD";
  return exports.fetchAllTransactions(req, res);
};

exports.fetchAllOutwards = async (req, res) => {
  req.query.type = "OUTWARD";
  return exports.fetchAllTransactions(req, res);
};

exports.fetchTransactionById = async (req, res) => {
  try {
    const tx = await fetchTransactionByIdService(req.params.id);
    return res.status(200).json({ status: "Success", data: tx });
  } catch (error) {
    return res.status(404).json({ status: "Fail", message: error.message });
  }
};

exports.fetchBatchStock = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const product = req.query.product || "";
    const { total, data } = await fetchBatchStockService({ page, limit, product });
    return res.status(200).json({
      status: "Success",
      message: "Stock ledger fetched",
      pagination: { totalRecords: total, currentPage: page, totalPages: Math.ceil(total / limit), limit },
      data
    });
  } catch (error) {
    return res.status(500).json({ status: "Fail", message: error.message });
  }
};

exports.fetchExpiryAlerts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const daysThreshold = req.query.days || null; // optional, e.g., ?days=30

    const result = await fetchExpiryAlertsService({ page, limit, daysThreshold });

    return res.status(200).json({
      status: "Success",
      message: "Expiry alerts fetched successfully",
      pagination: {
        totalRecords: result.totalRecords,
        currentPage: result.currentPage,
        totalPages: result.totalPages,
        limit: result.limit
      },
      data: result.data
    });
  } catch (error) {
    return res.status(500).json({ status: "Fail", message: error.message });
  }
};

exports.exportInwardsExcel = async (req, res) => {
  try {
    const buffer = await exportTransactionsToExcelService("INWARD");
    res.setHeader('Content-Disposition', 'attachment; filename=Inward_Transactions.xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    return res.status(200).send(buffer);
  } catch (error) {
    return res.status(500).json({ status: "Fail", message: error.message });
  }
};

exports.exportOutwardsExcel = async (req, res) => {
  try {
    const buffer = await exportTransactionsToExcelService("OUTWARD");
    res.setHeader('Content-Disposition', 'attachment; filename=Outward_Transactions.xlsx');
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    return res.status(200).send(buffer);
  } catch (error) {
    return res.status(500).json({ status: "Fail", message: error.message });
  }
};

exports.fetchProductLowStock = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;

    const result = await fetchProductLowStockService({ page, limit });
    
    return res.status(200).json({
      status: "Success",
      message: "Product low stock fetched successfully",
      pagination: {
        totalRecords: result.totalRecords,
        currentPage: result.currentPage,
        totalPages: result.totalPages,
        limit: result.limit
      },
      data: result.data
    });
  } catch (error) {
    return res.status(500).json({ status: "Fail", message: error.message });
  }
};
