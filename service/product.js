const PRODUCT = require("../model/product");
const INVENTORY_TX = require("../model/inventoryTransaction");
const BatchStock = require("../model/batchStock");

exports.createProductService = async (body) => {
  const productDetails = await PRODUCT.create(body);
  
  // Handle adjuststock (Opening Stock)
  if (productDetails.adjuststock && productDetails.adjuststock > 0) {
    const { createInwardService } = require("./inventory");
    await createInwardService({
      product: productDetails._id,
      batchNo: "OPENING-STOCK",
      cartons: productDetails.adjuststock,
      inwardCostPerCartoon: 0,
      date: new Date()
    });
  }
  
  return productDetails;
};

const mongoose = require("mongoose");

exports.fetchAllProductsService = async ({ page, limit, search }) => {
  const skip = (page - 1) * limit;
  let query = { isDeleted: { $ne: true } };
  
  if (search) {
    query.$or = [
      { productName: { $regex: search, $options: "i" } },
      { skuCode: { $regex: search, $options: "i" } },
      { brandName: { $regex: search, $options: "i" } }
    ];
  }
  
  const totalProducts = await PRODUCT.countDocuments(query);
  
  const productsData = await PRODUCT.aggregate([
    { $match: query },
    { $sort: { createdAt: -1 } },
    { $skip: skip },
    { $limit: limit },
    {
      $lookup: {
        from: "batchstocks",
        let: { productId: "$_id" },
        pipeline: [
          { 
            $match: { 
              $expr: { $eq: ["$product", "$$productId"] },
              isDeleted: { $ne: true }
            } 
          },
          { $group: { _id: null, totalStockPieces: { $sum: "$availableTotalPieces" } } }
        ],
        as: "stockData"
      }
    },
    {
      $addFields: {
        currentStockPieces: { $ifNull: [{ $arrayElemAt: ["$stockData.totalStockPieces", 0] }, 0] },
        currentStockCartons: {
          $cond: {
            if: { $gt: ["$perbox", 0] },
            then: { $divide: [{ $ifNull: [{ $arrayElemAt: ["$stockData.totalStockPieces", 0] }, 0] }, "$perbox"] },
            else: 0
          }
        },
        formattedStock: {
          $cond: {
            if: { $gt: ["$perbox", 0] },
            then: {
              $concat: [
                { $toString: { $trunc: { $divide: [{ $ifNull: [{ $arrayElemAt: ["$stockData.totalStockPieces", 0] }, 0] }, "$perbox"] } } },
                " box ",
                { $toString: { $mod: [{ $ifNull: [{ $arrayElemAt: ["$stockData.totalStockPieces", 0] }, 0] }, "$perbox"] } },
                " piece"
              ]
            },
            else: {
              $concat: [
                { $toString: { $ifNull: [{ $arrayElemAt: ["$stockData.totalStockPieces", 0] }, 0] } },
                " piece"
              ]
            }
          }
        }
      }
    },
    {
      $lookup: {
        from: "categories",
        localField: "category",
        foreignField: "_id",
        as: "category"
      }
    },
    { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
    { $project: { stockData: 0 } }
  ]);
  
  return { totalProducts, productsData, page, limit };
};

exports.fetchProductByIdService = async (productId) => {
  const productsData = await PRODUCT.aggregate([
    { $match: { _id: new mongoose.Types.ObjectId(productId), isDeleted: { $ne: true } } },
    {
      $lookup: {
        from: "batchstocks",
        let: { productId: "$_id" },
        pipeline: [
          { $match: { $expr: { $eq: ["$product", "$$productId"] }, isDeleted: { $ne: true } } },
          { $group: { _id: null, totalStockPieces: { $sum: "$availableTotalPieces" } } }
        ],
        as: "stockData"
      }
    },
    {
      $addFields: {
        currentStockPieces: { $ifNull: [{ $arrayElemAt: ["$stockData.totalStockPieces", 0] }, 0] },
        currentStockCartons: {
          $cond: {
            if: { $gt: ["$perbox", 0] },
            then: { $divide: [{ $ifNull: [{ $arrayElemAt: ["$stockData.totalStockPieces", 0] }, 0] }, "$perbox"] },
            else: 0
          }
        },
        formattedStock: {
          $cond: {
            if: { $gt: ["$perbox", 0] },
            then: {
              $concat: [
                { $toString: { $trunc: { $divide: [{ $ifNull: [{ $arrayElemAt: ["$stockData.totalStockPieces", 0] }, 0] }, "$perbox"] } } },
                " box ",
                { $toString: { $mod: [{ $ifNull: [{ $arrayElemAt: ["$stockData.totalStockPieces", 0] }, 0] }, "$perbox"] } },
                " piece"
              ]
            },
            else: {
              $concat: [
                { $toString: { $ifNull: [{ $arrayElemAt: ["$stockData.totalStockPieces", 0] }, 0] } },
                " piece"
              ]
            }
          }
        }
      }
    },
    {
      $lookup: {
        from: "categories",
        localField: "category",
        foreignField: "_id",
        as: "category"
      }
    },
    { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
    { $project: { stockData: 0 } }
  ]);
  
  if (!productsData || productsData.length === 0) throw new Error("Product not found");
  return productsData[0];
};

exports.productUpdateService = async (productId, body) => {
  const oldProduct = await PRODUCT.findById(productId);
  if (!oldProduct) throw new Error("Product not found");
  
  const updatedProduct = await PRODUCT.findByIdAndUpdate(productId, body, { new: true, runValidators: true }).populate("category", "name");
  
  // Handle adjuststock changes
  if (body.adjuststock !== undefined && body.adjuststock !== oldProduct.adjuststock) {
    const { createInwardService, updateInwardService } = require("./inventory");
    
    // Check if an OPENING-STOCK transaction exists
    const openingStockTx = await INVENTORY_TX.findOne({
      product: productId,
      batchNo: "OPENING-STOCK",
      type: "INWARD",
      isDeleted: { $ne: true }
    });
    
    if (openingStockTx) {
      if (body.adjuststock > 0) {
        // Update existing inward transaction
        await updateInwardService(openingStockTx._id, {
          cartons: body.adjuststock
        });
      } else {
        // If they set adjuststock to 0, ideally we should delete it. 
        // We will just set cartons to 0 (which might throw error if consumed, that's expected and correct)
        await updateInwardService(openingStockTx._id, {
          cartons: 0
        });
      }
    } else if (body.adjuststock > 0) {
      // Create new opening stock transaction if it didn't exist before
      await createInwardService({
        product: productId,
        batchNo: "OPENING-STOCK",
        cartons: body.adjuststock,
        inwardCostPerCartoon: 0,
        date: new Date()
      });
    }
  }
  
  return updatedProduct;
};

exports.productDeleteService = async (productId) => {
  const oldProduct = await PRODUCT.findById(productId);
  if (!oldProduct) throw new Error("Product not found");
  await PRODUCT.findByIdAndUpdate(productId, { isDeleted: true });
};

exports.fetchProductDropdownService = async () => {
  return await PRODUCT.find({ isDeleted: { $ne: true }, status: "active" })
    .select("productName skuCode perbox")
    .sort({ productName: 1 });
};

exports.fetchProductHistoryService = async (productId, { page = 1, limit = 10 }) => {
  const productData = await PRODUCT.findById(productId);
  if (!productData) throw new Error("Product not found");

  const skip = (page - 1) * limit;

  const totalRecords = await BatchStock.countDocuments({ product: productId });
  const history = await BatchStock.find({ product: productId })
    .populate("vendor", "vendorName personName contact")
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const formattedHistory = history.map(batch => ({
    batchNo: batch.batchNo,
    vendorName: batch.vendor?.vendorName || "N/A",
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
