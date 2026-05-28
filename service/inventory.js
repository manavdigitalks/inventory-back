const mongoose = require("mongoose");
const ExcelJS = require("exceljs");
const INVENTORY_TX = require("../model/inventoryTransaction");
const BATCH_STOCK = require("../model/batchStock");
const PRODUCT = require("../model/product");

exports.createInwardService = async (body) => {
  const { vendor, product, batchNo, cartons, inwardCostPerCartoon, batchExpiryDate, date } = body;

  const productData = await PRODUCT.findById(product);
  if (!productData) throw new Error("Product not found");

  const totalPieces = cartons * (productData.perbox || 1);

  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const inwardTx = await INVENTORY_TX.create([{
      type: 'INWARD',
      product,
      vendor,
      batchNo,
      cartons,
      inwardCostPerCartoon,
      batchExpiryDate,
      totalPieces,
      date: date || new Date()
    }], { session });

    const batchStock = await BATCH_STOCK.create([{
      product,
      vendor,
      batchNo,
      inwardTransaction: inwardTx[0]._id,
      batchExpiryDate,
      inwardCostPerCartoon,
      originalTotalPieces: totalPieces,
      availableTotalPieces: totalPieces,
      status: 'AVAILABLE'
    }], { session });

    await session.commitTransaction();
    session.endSession();
    return inwardTx[0];
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
};

exports.fetchSuggestedBatchesService = async ({ product, strategy }) => {
  if (!product) throw new Error("Product ID is required.");
  // FEFO sorts by expiry date first, then creation date. FIFO sorts by creation date.
  const sortQuery = strategy === 'FEFO' ? { batchExpiryDate: 1, createdAt: 1 } : { createdAt: 1 };

  const batches = await BATCH_STOCK.find({
    product,
    status: 'AVAILABLE',
    availableTotalPieces: { $gt: 0 },
    isDeleted: { $ne: true }
  })
    .populate('vendor', 'vendorName')
    .sort(sortQuery);

  return batches;
};

exports.createOutwardService = async (body) => {
  const { product, unit, qty, outwardType, date, allocations } = body;

  if (!allocations || !Array.isArray(allocations) || allocations.length === 0) {
    throw new Error("Explicit batch allocations are required. Please provide allocations array.");
  }

  const productData = await PRODUCT.findById(product);
  if (!productData) throw new Error("Product not found");

  const requestedPieces = unit === 'carton' ? qty * (productData.perbox || 1) : qty;

  const allocatedPieces = allocations.reduce((sum, alloc) => sum + (alloc.piecesConsumed || 0), 0);
  if (allocatedPieces !== requestedPieces) {
    throw new Error(`Allocated pieces (${allocatedPieces}) do not match requested pieces (${requestedPieces}).`);
  }

  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    for (let alloc of allocations) {
      const batch = await BATCH_STOCK.findById(alloc.batchId).session(session);
      if (!batch) {
        throw new Error(`Batch ${alloc.batchId} not found.`);
      }
      if (batch.availableTotalPieces < alloc.piecesConsumed) {
        throw new Error(`Insufficient stock in batch ${batch.batchNo}. Available: ${batch.availableTotalPieces}, Requested: ${alloc.piecesConsumed}.`);
      }

      batch.availableTotalPieces -= alloc.piecesConsumed;
      if (batch.availableTotalPieces === 0) {
        batch.status = 'DEPLETED';
      }
      await batch.save({ session });
    }

    const outwardTx = await INVENTORY_TX.create([{
      type: 'OUTWARD',
      product,
      unit,
      qty,
      outwardType,
      totalPieces: requestedPieces,
      allocations,
      date: date || new Date()
    }], { session });

    await session.commitTransaction();
    session.endSession();
    return outwardTx[0];
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
};

exports.updateInwardService = async (txId, body) => {
  const { cartons, inwardCostPerCartoon, batchExpiryDate } = body;

  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const inwardTx = await INVENTORY_TX.findById(txId).session(session);
    if (!inwardTx || inwardTx.type !== 'INWARD') throw new Error("Invalid Inward Transaction");

    const productData = await PRODUCT.findById(inwardTx.product).session(session);
    const batchStock = await BATCH_STOCK.findOne({ inwardTransaction: txId }).session(session);

    if (cartons !== undefined && cartons !== inwardTx.cartons) {
      const newTotalPieces = cartons * (productData.perbox || 1);
      const consumedPieces = batchStock.originalTotalPieces - batchStock.availableTotalPieces;

      if (newTotalPieces < consumedPieces) {
        throw new Error(`Cannot update to ${cartons} cartons. Already consumed ${consumedPieces} pieces from this batch.`);
      }

      const difference = newTotalPieces - batchStock.originalTotalPieces;
      batchStock.originalTotalPieces = newTotalPieces;
      batchStock.availableTotalPieces += difference;

      if (batchStock.availableTotalPieces > 0) {
        batchStock.status = 'AVAILABLE';
      } else {
        batchStock.status = 'DEPLETED';
      }

      inwardTx.cartons = cartons;
      inwardTx.totalPieces = newTotalPieces;
    }

    if (inwardCostPerCartoon !== undefined) {
      inwardTx.inwardCostPerCartoon = inwardCostPerCartoon;
      batchStock.inwardCostPerCartoon = inwardCostPerCartoon;
    }
    if (batchExpiryDate !== undefined) {
      inwardTx.batchExpiryDate = batchExpiryDate;
      batchStock.batchExpiryDate = batchExpiryDate;
    }

    await inwardTx.save({ session });
    await batchStock.save({ session });

    await session.commitTransaction();
    session.endSession();
    return inwardTx;
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
};

exports.updateOutwardService = async (txId, body) => {
  const { unit, qty, outwardType, allocations } = body;

  if (!allocations || !Array.isArray(allocations) || allocations.length === 0) {
    throw new Error("Explicit batch allocations are required for update.");
  }

  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const outwardTx = await INVENTORY_TX.findById(txId).session(session);
    if (!outwardTx || outwardTx.type !== 'OUTWARD') throw new Error("Invalid Outward Transaction");

    const productData = await PRODUCT.findById(outwardTx.product).session(session);

    // 1. Revert previous allocations
    for (let alloc of outwardTx.allocations) {
      const batch = await BATCH_STOCK.findById(alloc.batchId).session(session);
      if (batch) {
        batch.availableTotalPieces += alloc.piecesConsumed;
        batch.status = 'AVAILABLE';
        await batch.save({ session });
      }
    }

    // 2. Validate new allocations
    const newUnit = unit || outwardTx.unit;
    const newQty = qty !== undefined ? qty : outwardTx.qty;
    const newOutwardType = outwardType || outwardTx.outwardType;

    const requestedPieces = newUnit === 'carton' ? newQty * (productData.perbox || 1) : newQty;
    const allocatedPieces = allocations.reduce((sum, alloc) => sum + (alloc.piecesConsumed || 0), 0);

    if (allocatedPieces !== requestedPieces) {
      throw new Error(`Allocated pieces (${allocatedPieces}) do not match requested pieces (${requestedPieces}).`);
    }

    // 3. Process new allocations
    for (let alloc of allocations) {
      const batch = await BATCH_STOCK.findById(alloc.batchId).session(session);
      if (!batch) {
        throw new Error(`Batch ${alloc.batchId} not found.`);
      }
      if (batch.availableTotalPieces < alloc.piecesConsumed) {
        throw new Error(`Insufficient stock in batch ${batch.batchNo}. Available: ${batch.availableTotalPieces}, Requested: ${alloc.piecesConsumed}.`);
      }

      batch.availableTotalPieces -= alloc.piecesConsumed;
      if (batch.availableTotalPieces === 0) {
        batch.status = 'DEPLETED';
      }
      await batch.save({ session });
    }

    outwardTx.unit = newUnit;
    outwardTx.qty = newQty;
    outwardTx.outwardType = newOutwardType;
    outwardTx.totalPieces = requestedPieces;
    outwardTx.allocations = allocations;

    await outwardTx.save({ session });

    await session.commitTransaction();
    session.endSession();
    return outwardTx;
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
};

exports.deleteTransactionService = async (txId) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const tx = await INVENTORY_TX.findById(txId).session(session);
    if (!tx) throw new Error("Transaction not found");

    if (tx.type === 'INWARD') {
      const batchStock = await BATCH_STOCK.findOne({ inwardTransaction: txId }).session(session);
      if (batchStock) {
        if (batchStock.availableTotalPieces !== batchStock.originalTotalPieces) {
          throw new Error("Cannot delete INWARD transaction. Some pieces have already been consumed.");
        }
        await BATCH_STOCK.findByIdAndUpdate(batchStock._id, { isDeleted: true }, { session });
      }
    } else if (tx.type === 'OUTWARD') {
      for (let alloc of tx.allocations) {
        const batch = await BATCH_STOCK.findById(alloc.batchId).session(session);
        if (batch) {
          batch.availableTotalPieces += alloc.piecesConsumed;
          batch.status = 'AVAILABLE';
          await batch.save({ session });
        }
      }
    }

    await INVENTORY_TX.findByIdAndUpdate(txId, { isDeleted: true }, { session });

    await session.commitTransaction();
    session.endSession();
  } catch (error) {
    await session.abortTransaction();
    session.endSession();
    throw error;
  }
};

exports.fetchAllTransactionsService = async ({ page, limit, type }) => {
  const skip = (page - 1) * limit;
  let query = { isDeleted: { $ne: true } };
  if (type) {
    query.type = type.toUpperCase();
  }

  const total = await INVENTORY_TX.countDocuments(query);
  const data = await INVENTORY_TX.find(query)
    .populate('product', 'productName skuCode')
    .populate('vendor', 'vendorName')
    .skip(skip).limit(limit).sort({ createdAt: -1 });

  return { total, data, page, limit };
};

exports.fetchTransactionByIdService = async (txId) => {
  const data = await INVENTORY_TX.findById(txId)
    .populate('product', 'productName skuCode perbox')
    .populate('vendor', 'vendorName')
    .populate('allocations.batchId', 'batchNo batchExpiryDate availableTotalPieces');
  if (!data) throw new Error("Transaction not found");
  return data;
};

exports.fetchBatchStockService = async ({ page, limit, product }) => {
  const skip = (page - 1) * limit;
  let query = { isDeleted: { $ne: true } };
  if (product) query.product = product;

  const total = await BATCH_STOCK.countDocuments(query);
  const data = await BATCH_STOCK.find(query)
    .populate('product', 'productName skuCode perbox')
    .populate('vendor', 'vendorName')
    .skip(skip).limit(limit).sort({ createdAt: -1 });

  return { total, data, page, limit };
};

exports.fetchExpiryAlertsService = async ({ page, limit, daysThreshold }) => {
  const skip = (page - 1) * limit;
  let query = {
    isDeleted: { $ne: true },
    status: 'AVAILABLE',
    batchExpiryDate: { $exists: true, $ne: null }
  };

  if (daysThreshold) {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + parseInt(daysThreshold));
    query.batchExpiryDate = { $lte: futureDate };
  }

  const total = await BATCH_STOCK.countDocuments(query);
  const data = await BATCH_STOCK.find(query)
    .populate('product', 'productName skuCode perbox brandName')
    .populate('vendor', 'vendorName')
    .sort({ batchExpiryDate: 1 })
    .skip(skip)
    .limit(limit);

  const formattedData = data.map(batch => {
    const today = new Date();
    const expiryDate = new Date(batch.batchExpiryDate);
    const timeDiff = expiryDate.getTime() - today.getTime();
    const daysToExpiry = Math.ceil(timeDiff / (1000 * 3600 * 24));

    return {
      batchId: batch._id,
      batchNo: batch.batchNo,
      productName: batch.product?.productName || "N/A",
      skuCode: batch.product?.skuCode || "N/A",
      vendorName: batch.vendor?.vendorName || "N/A",
      availablePieces: batch.availableTotalPieces,
      expiryDate: batch.batchExpiryDate,
      daysToExpiry: daysToExpiry
    };
  });

  return {
    totalRecords: total,
    currentPage: page,
    totalPages: Math.ceil(total / limit),
    limit,
    data: formattedData
  };
};

exports.exportTransactionsToExcelService = async (type) => {
  const query = { isDeleted: { $ne: true }, type: type.toUpperCase() };

  const data = await INVENTORY_TX.find(query)
    .populate('product', 'productName skuCode')
    .populate('vendor', 'vendorName')
    .sort({ createdAt: -1 });

  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet(`${type} Transactions`);

  if (type.toUpperCase() === 'INWARD') {
    worksheet.columns = [
      { header: 'Date', key: 'date', width: 20 },
      { header: 'Product Name', key: 'productName', width: 30 },
      { header: 'SKU Code', key: 'skuCode', width: 20 },
      { header: 'Vendor Name', key: 'vendorName', width: 30 },
      { header: 'Batch No', key: 'batchNo', width: 20 },
      { header: 'Expiry Date', key: 'batchExpiryDate', width: 20 },
      { header: 'Cartons', key: 'cartons', width: 15 },
      { header: 'Total Pieces', key: 'totalPieces', width: 15 },
      { header: 'Cost per Carton', key: 'inwardCostPerCartoon', width: 20 }
    ];

    data.forEach(tx => {
      worksheet.addRow({
        date: tx.date ? new Date(tx.date).toLocaleDateString() : '',
        productName: tx.product?.productName || 'N/A',
        skuCode: tx.product?.skuCode || 'N/A',
        vendorName: tx.vendor?.vendorName || 'N/A',
        batchNo: tx.batchNo || 'N/A',
        batchExpiryDate: tx.batchExpiryDate ? new Date(tx.batchExpiryDate).toLocaleDateString() : 'N/A',
        cartons: tx.cartons || 0,
        totalPieces: tx.totalPieces || 0,
        inwardCostPerCartoon: tx.inwardCostPerCartoon || 0
      });
    });
  } else if (type.toUpperCase() === 'OUTWARD') {
    worksheet.columns = [
      { header: 'Date', key: 'date', width: 20 },
      { header: 'Product Name', key: 'productName', width: 30 },
      { header: 'SKU Code', key: 'skuCode', width: 20 },
      { header: 'Outward Type', key: 'outwardType', width: 20 },
      { header: 'Unit', key: 'unit', width: 15 },
      { header: 'Qty', key: 'qty', width: 15 },
      { header: 'Total Pieces', key: 'totalPieces', width: 15 }
    ];

    data.forEach(tx => {
      worksheet.addRow({
        date: tx.date ? new Date(tx.date).toLocaleDateString() : '',
        productName: tx.product?.productName || 'N/A',
        skuCode: tx.product?.skuCode || 'N/A',
        outwardType: tx.outwardType || 'N/A',
        unit: tx.unit || 'N/A',
        qty: tx.qty || 0,
        totalPieces: tx.totalPieces || 0
      });
    });
  }

  worksheet.getRow(1).font = { bold: true };

  const buffer = await workbook.xlsx.writeBuffer();
  return buffer;
};

exports.fetchProductLowStockService = async ({ page, limit }) => {
  const skip = (page - 1) * limit;

  const pipeline = [
    { $match: { isDeleted: { $ne: true }, status: 'active', minstock: { $gt: 0 } } },
    {
      $lookup: {
        from: "batchstocks", 
        let: { productId: "$_id" },
        pipeline: [
          { $match: { 
              $expr: { $eq: ["$product", "$$productId"] },
              isDeleted: { $ne: true },
              status: 'AVAILABLE'
            }
          },
          { $group: { _id: null, total: { $sum: "$availableTotalPieces" } } }
        ],
        as: "stock"
      }
    },
    {
      $addFields: {
        totalAvailablePieces: {
          $ifNull: [{ $arrayElemAt: ["$stock.total", 0] }, 0]
        }
      }
    },
    {
      $addFields: {
        currentStockCartons: {
          $divide: [
            "$totalAvailablePieces",
            { $cond: [{ $not: ["$perbox"] }, 1, { $cond: [{ $eq: ["$perbox", 0] }, 1, "$perbox"] }] }
          ]
        }
      }
    },
    {
      $match: {
        $expr: { $lte: ["$currentStockCartons", "$minstock"] }
      }
    }
  ];

  const totalResult = await PRODUCT.aggregate([...pipeline, { $count: "total" }]);
  const total = totalResult.length > 0 ? totalResult[0].total : 0;

  const data = await PRODUCT.aggregate([
    ...pipeline,
    { $sort: { currentStockCartons: 1 } },
    { $skip: skip },
    { $limit: limit },
    {
      $project: {
        _id: 0,
        productId: "$_id",
        productName: 1,
        skuCode: 1,
        brandName: 1,
        minstock: 1,
        perbox: 1,
        currentStockPieces: "$totalAvailablePieces",
        currentStockCartons: 1
      }
    }
  ]);

  return { 
    totalRecords: total, 
    currentPage: page,
    totalPages: Math.ceil(total / limit),
    limit,
    data 
  };
};
