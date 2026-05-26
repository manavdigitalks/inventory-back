const mongoose = require("mongoose");

const AllocationSchema = new mongoose.Schema({
  batchId: { type: mongoose.Schema.Types.ObjectId, ref: 'BatchStock' },
  piecesConsumed: { type: Number }
}, { _id: false });

const InventoryTransactionSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['INWARD', 'OUTWARD'], required: true },
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    date: { type: Date, default: Date.now },
    
    // Inward specific fields
    vendor: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor' },
    batchNo: { type: String },
    cartons: { type: Number },
    inwardCostPerCartoon: { type: Number },
    batchExpiryDate: { type: Date },
    
    // Outward specific fields
    unit: { type: String, enum: ['carton', 'piece'] },
    qty: { type: Number },
    outwardType: { type: String, enum: ['FIFO', 'FEFO'] },
    allocations: [AllocationSchema],

    // Common fields
    totalPieces: { type: Number, required: true },
    isDeleted: { type: Boolean, default: false }
  },
  { timestamps: true }
);

InventoryTransactionSchema.pre(/^find/, function() {
  this.where({ isDeleted: { $ne: true } });
});

module.exports = mongoose.model("InventoryTransaction", InventoryTransactionSchema);
