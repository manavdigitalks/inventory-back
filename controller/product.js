const {
  createProductService,
  fetchAllProductsService,
  fetchProductByIdService,
  productUpdateService,
  productDeleteService,
  fetchProductDropdownService,
} = require("../service/product");

exports.fetchProductDropdown = async (req, res) => {
  try {
    const products = await fetchProductDropdownService();
    return res.status(200).json({ status: "Success", message: "Products fetched for dropdown", data: products });
  } catch (error) {
    return res.status(500).json({ status: "Fail", message: error.message });
  }
};

exports.createProduct = async (req, res) => {
  try {
    const productDetails = await createProductService(req.body);
    return res.status(201).json({ status: "Success", message: "Product created successfully", data: productDetails });
  } catch (error) {
    return res.status(400).json({ status: "Fail", message: error.message });
  }
};

exports.fetchAllProducts = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || "";
    const { totalProducts, productsData } = await fetchAllProductsService({ page, limit, search });
    return res.status(200).json({
      status: "Success",
      message: "Products fetched successfully",
      pagination: { totalRecords: totalProducts, currentPage: page, totalPages: Math.ceil(totalProducts / limit), limit },
      data: productsData,
    });
  } catch (error) {
    return res.status(500).json({ status: "Fail", message: error.message });
  }
};

exports.fetchProductById = async (req, res) => {
  try {
    const productData = await fetchProductByIdService(req.params.id);
    return res.status(200).json({ status: "Success", message: "Product fetched successfully", data: productData });
  } catch (error) {
    return res.status(404).json({ status: "Fail", message: error.message });
  }
};

exports.productUpdate = async (req, res) => {
  try {
    const updatedProduct = await productUpdateService(req.params.id, req.body);
    return res.status(200).json({ status: "Success", message: "Product updated successfully", data: updatedProduct });
  } catch (error) {
    return res.status(404).json({ status: "Fail", message: error.message });
  }
};

exports.productDelete = async (req, res) => {
  try {
    await productDeleteService(req.params.id);
    return res.status(200).json({ status: "Success", message: "Product deleted successfully" });
  } catch (error) {
    return res.status(404).json({ status: "Fail", message: error.message });
  }
};
