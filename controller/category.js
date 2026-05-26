const {
  createCategoryService,
  fetchAllCategoriesService,
  fetchCategoryDropdownService,
  fetchCategoryByIdService,
  categoryUpdateService,
  categoryDeleteService,
} = require("../service/category");

exports.createCategory = async (req, res) => {
  try {
    const categoryDetails = await createCategoryService(req.body);
    return res.status(201).json({ status: "Success", message: "Category created successfully", data: categoryDetails });
  } catch (error) {
    return res.status(400).json({ status: "Fail", message: error.message });
  }
};

exports.fetchAllCategories = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || "";
    const { totalCategories, categoriesData } = await fetchAllCategoriesService({ page, limit, search });
    return res.status(200).json({
      status: "Success",
      message: "Categories fetched successfully",
      pagination: { totalRecords: totalCategories, currentPage: page, totalPages: Math.ceil(totalCategories / limit), limit },
      data: categoriesData,
    });
  } catch (error) {
    return res.status(500).json({ status: "Fail", message: error.message });
  }
};

exports.fetchCategoryDropdown = async (req, res) => {
  try {
    const categoriesData = await fetchCategoryDropdownService();
    return res.status(200).json({
      status: "Success",
      message: "Categories dropdown fetched successfully",
      data: categoriesData,
    });
  } catch (error) {
    return res.status(500).json({ status: "Fail", message: error.message });
  }
};

exports.fetchCategoryById = async (req, res) => {
  try {
    const categoryData = await fetchCategoryByIdService(req.params.id);
    return res.status(200).json({ status: "Success", message: "Category fetched successfully", data: categoryData });
  } catch (error) {
    return res.status(404).json({ status: "Fail", message: error.message });
  }
};

exports.categoryUpdate = async (req, res) => {
  try {
    const updatedCategory = await categoryUpdateService(req.params.id, req.body);
    return res.status(200).json({ status: "Success", message: "Category updated successfully", data: updatedCategory });
  } catch (error) {
    return res.status(404).json({ status: "Fail", message: error.message });
  }
};

exports.categoryDelete = async (req, res) => {
  try {
    await categoryDeleteService(req.params.id);
    return res.status(200).json({ status: "Success", message: "Category deleted successfully" });
  } catch (error) {
    return res.status(404).json({ status: "Fail", message: error.message });
  }
};
