const mongoose = require("mongoose");

const ProductSchema = new mongoose.Schema(
  {
    productName: { type: String, required: true, trim: true },
    skuCode: { type: String, required: true, unique: true, trim: true },
    brandName: { type: String, trim: true },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    perbox: { type: Number, default: 0 },
    minstock: { type: Number, default: 0 },
    adjuststock: { type: Number, default: 0 },
    expiry: { type: Boolean, default: false },
    status: { type: String, default: "active" },
    isDeleted: { type: Boolean, default: false }
  },
  { timestamps: true }
);

// Middleware to exclude soft-deleted documents from normal queries
ProductSchema.pre(/^find/, function() {
  this.where({ isDeleted: { $ne: true } });
});

module.exports = mongoose.model("Product", ProductSchema);
