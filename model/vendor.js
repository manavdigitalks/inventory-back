const mongoose = require("mongoose");

const VendorSchema = new mongoose.Schema(
  {
    vendorName: { type: String, required: true, trim: true },
    gst: { type: String, trim: true },
    contact: { type: String, required: true, trim: true },
    personName: { type: String, trim: true },
    address: { type: String, trim: true },
    status: { type: String, default: "active" },
    isDeleted: { type: Boolean, default: false }
  },
  { timestamps: true }
);

// Middleware to exclude soft-deleted documents from normal queries
VendorSchema.pre(/^find/, function() {
  this.where({ isDeleted: { $ne: true } });
});

module.exports = mongoose.model("Vendor", VendorSchema);
