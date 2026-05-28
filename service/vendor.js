const VENDOR = require("../model/vendor");
const BatchStock = require("../model/batchStock");

exports.createVendorService = async (body) => {
  const vendorDetails = await VENDOR.create(body);
  return vendorDetails;
};

exports.fetchAllVendorsService = async ({ page, limit, search }) => {
  const skip = (page - 1) * limit;
  let query = { isDeleted: { $ne: true } };
  
  if (search) {
    query.$or = [
      { vendorName: { $regex: search, $options: "i" } },
      { gst: { $regex: search, $options: "i" } },
      { contact: { $regex: search, $options: "i" } },
      { personName: { $regex: search, $options: "i" } }
    ];
  }
  
  const totalVendors = await VENDOR.countDocuments(query);
  const vendorsData = await VENDOR.find(query).skip(skip).limit(limit).sort({ createdAt: -1 });
  
  return { totalVendors, vendorsData, page, limit };
};

exports.fetchVendorDropdownService = async () => {
  // Only active vendors for dropdown
  const query = { isDeleted: { $ne: true }, status: "active" };
  const vendorsData = await VENDOR.find(query).select("_id vendorName personName contact").sort({ vendorName: 1 });
  return vendorsData;
};

exports.fetchVendorByIdService = async (vendorId) => {
  const vendorData = await VENDOR.findById(vendorId);
  if (!vendorData) throw new Error("Vendor not found");
  return vendorData;
};

exports.vendorUpdateService = async (vendorId, body) => {
  const oldVendor = await VENDOR.findById(vendorId);
  if (!oldVendor) throw new Error("Vendor not found");
  const updatedVendor = await VENDOR.findByIdAndUpdate(vendorId, body, { new: true, runValidators: true });
  return updatedVendor;
};

exports.vendorDeleteService = async (vendorId) => {
  const oldVendor = await VENDOR.findById(vendorId);
  if (!oldVendor) throw new Error("Vendor not found");
  await VENDOR.findByIdAndUpdate(vendorId, { isDeleted: true });
};

exports.fetchVendorHistoryService = async (vendorId, { page = 1, limit = 10 }) => {
  const vendorData = await VENDOR.findById(vendorId);
  if (!vendorData) throw new Error("Vendor not found");

  const skip = (page - 1) * limit;

  const totalRecords = await BatchStock.countDocuments({ vendor: vendorId });
  const history = await BatchStock.find({ vendor: vendorId })
    .populate("product", "productName skuCode brandName")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const formattedHistory = history.map(batch => ({
    batchNo: batch.batchNo,
    productName: batch.product?.productName || "N/A",
    skuCode: batch.product?.skuCode || "N/A",
    purchasedQty: batch.originalTotalPieces,
    stockOutQty: batch.originalTotalPieces - batch.availableTotalPieces,
    availableQty: batch.availableTotalPieces,
    pricePerCarton: batch.inwardCostPerCartoon,
    date: batch.createdAt
  }));

  return {
    totalRecords,
    currentPage: page,
    totalPages: Math.ceil(totalRecords / limit),
    limit,
    historyData: formattedHistory
  };
};
