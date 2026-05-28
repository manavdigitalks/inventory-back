const mongoose = require("mongoose");

const permissionSchema = new mongoose.Schema({
  view: { type: Boolean, default: false },
  create: { type: Boolean, default: false },
  edit: { type: Boolean, default: false },
  delete: { type: Boolean, default: false },
}, { _id: false });

const roleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true
    },
    permissions: {
      dashboard: { type: permissionSchema, default: () => ({}) },
      product_master: { type: permissionSchema, default: () => ({}) },
      vendor: { type: permissionSchema, default: () => ({}) },
      category: { type: permissionSchema, default: () => ({}) },
      stock_entry: { type: permissionSchema, default: () => ({}) },
      stock_out: { type: permissionSchema, default: () => ({}) },
      stock_ledger: { type: permissionSchema, default: () => ({}) },
      user: { type: permissionSchema, default: () => ({}) },
      role: { type: permissionSchema, default: () => ({}) },
      expiry_alerts: { type: permissionSchema, default: () => ({}) },
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Middleware to exclude soft-deleted documents from normal queries
roleSchema.pre(/^find/, function() {
  this.where({ isDeleted: { $ne: true } });
});

module.exports = mongoose.model("Role", roleSchema);
