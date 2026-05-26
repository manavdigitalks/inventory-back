const CATEGORY = require("../model/category");

exports.createCategoryService = async (body) => {
  const categoryDetails = await CATEGORY.create(body);
  return categoryDetails;
};

exports.fetchAllCategoriesService = async ({ page, limit, search }) => {
  const skip = (page - 1) * limit;
  let query = { isDeleted: { $ne: true } };
  
  if (search) {
    query.name = { $regex: search, $options: "i" };
  }
  
  const totalCategories = await CATEGORY.countDocuments(query);
  const categoriesData = await CATEGORY.find(query).skip(skip).limit(limit).sort({ createdAt: -1 });
  
  return { totalCategories, categoriesData, page, limit };
};

exports.fetchCategoryDropdownService = async () => {
  // Only active categories for dropdown
  const query = { isDeleted: { $ne: true }, status: "active" };
  const categoriesData = await CATEGORY.find(query).select("_id name").sort({ name: 1 });
  return categoriesData;
};

exports.fetchCategoryByIdService = async (categoryId) => {
  const categoryData = await CATEGORY.findById(categoryId);
  if (!categoryData) throw new Error("Category not found");
  return categoryData;
};

exports.categoryUpdateService = async (categoryId, body) => {
  const oldCategory = await CATEGORY.findById(categoryId);
  if (!oldCategory) throw new Error("Category not found");
  const updatedCategory = await CATEGORY.findByIdAndUpdate(categoryId, body, { new: true, runValidators: true });
  return updatedCategory;
};

exports.categoryDeleteService = async (categoryId) => {
  const oldCategory = await CATEGORY.findById(categoryId);
  if (!oldCategory) throw new Error("Category not found");
  await CATEGORY.findByIdAndUpdate(categoryId, { isDeleted: true });
};
