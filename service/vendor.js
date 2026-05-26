const VENDOR = require("../model/vendor");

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
