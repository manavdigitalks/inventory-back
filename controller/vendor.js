const {
  createVendorService,
  fetchAllVendorsService,
  fetchVendorDropdownService,
  fetchVendorByIdService,
  vendorUpdateService,
  vendorDeleteService,
  fetchVendorHistoryService,
} = require("../service/vendor");

exports.createVendor = async (req, res) => {
  try {
    const vendorDetails = await createVendorService(req.body);
    return res.status(201).json({ status: "Success", message: "Vendor created successfully", data: vendorDetails });
  } catch (error) {
    return res.status(400).json({ status: "Fail", message: error.message });
  }
};

exports.fetchAllVendors = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || "";
    const { totalVendors, vendorsData } = await fetchAllVendorsService({ page, limit, search });
    return res.status(200).json({
      status: "Success",
      message: "Vendors fetched successfully",
      pagination: { totalRecords: totalVendors, currentPage: page, totalPages: Math.ceil(totalVendors / limit), limit },
      data: vendorsData,
    });
  } catch (error) {
    return res.status(500).json({ status: "Fail", message: error.message });
  }
};

exports.fetchVendorDropdown = async (req, res) => {
  try {
    const vendorsData = await fetchVendorDropdownService();
    return res.status(200).json({
      status: "Success",
      message: "Vendors dropdown fetched successfully",
      data: vendorsData,
    });
  } catch (error) {
    return res.status(500).json({ status: "Fail", message: error.message });
  }
};

exports.fetchVendorById = async (req, res) => {
  try {
    const vendorData = await fetchVendorByIdService(req.params.id);
    return res.status(200).json({ status: "Success", message: "Vendor fetched successfully", data: vendorData });
  } catch (error) {
    return res.status(404).json({ status: "Fail", message: error.message });
  }
};

exports.vendorUpdate = async (req, res) => {
  try {
    const updatedVendor = await vendorUpdateService(req.params.id, req.body);
    return res.status(200).json({ status: "Success", message: "Vendor updated successfully", data: updatedVendor });
  } catch (error) {
    return res.status(404).json({ status: "Fail", message: error.message });
  }
};

exports.vendorDelete = async (req, res) => {
  try {
    await vendorDeleteService(req.params.id);
    return res.status(200).json({ status: "Success", message: "Vendor deleted successfully" });
  } catch (error) {
    return res.status(404).json({ status: "Fail", message: error.message });
  }
};

exports.fetchVendorHistory = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    
    const { totalRecords, currentPage, totalPages, historyData } = await fetchVendorHistoryService(req.params.id, { page, limit });
    
    return res.status(200).json({ 
      status: "Success", 
      message: "Vendor history fetched successfully", 
      pagination: { totalRecords, currentPage, totalPages, limit },
      data: historyData 
    });
  } catch (error) {
    return res.status(500).json({ status: "Fail", message: error.message });
  }
};
