const mongoose = require("mongoose");

const BatchStockSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
    batchNo: { type: String, required: true },
    inwardTransaction: { type: mongoose.Schema.Types.ObjectId, ref: 'InventoryTransaction', required: true },
    batchExpiryDate: { type: Date },
    inwardCostPerCartoon: { type: Number, default: 0 },
    originalTotalPieces: { type: Number, required: true },
    availableTotalPieces: { type: Number, required: true },
    status: { type: String, enum: ['AVAILABLE', 'DEPLETED'], default: 'AVAILABLE' },
    isDeleted: { type: Boolean, default: false }
  },
  { timestamps: true }
);

BatchStockSchema.pre(/^find/, function() {
  this.where({ isDeleted: { $ne: true } });
});

module.exports = mongoose.model("BatchStock", BatchStockSchema);
