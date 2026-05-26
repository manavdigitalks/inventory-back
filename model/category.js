const mongoose = require("mongoose");

const CategorySchema = new mongoose.Schema(
  {
    name: { 
      type: String, 
      required: true, 
      trim: true,
      unique: true
    },
    status: { 
      type: String, 
      default: "active" 
    },
    isDeleted: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

// Middleware to exclude soft-deleted documents from normal queries
CategorySchema.pre(/^find/, function() {
  this.where({ isDeleted: { $ne: true } });
});

module.exports = mongoose.model("Category", CategorySchema);
