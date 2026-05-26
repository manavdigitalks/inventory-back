const mongoose = require("mongoose");
const dotenv = require("dotenv");
dotenv.config();

const connectDB = require("./config/db");
const Role = require("./model/role");
const User = require("./model/user");
const { encryptData } = require("./utils/crypto");

const seedAdmin = async () => {
  await connectDB();

  try {
    // 1. Create or Find Admin Role
    let adminRole = await Role.findOne({ name: "Admin" });

    if (!adminRole) {
      const fullPermission = { view: true, create: true, edit: true, delete: true };
      
      adminRole = new Role({
        name: "Admin",
        permissions: {
          dashboard: fullPermission,
          product_master: fullPermission,
          vendor: fullPermission,
          stock_entry: fullPermission,
          stock_out: fullPermission,
          stock_ledger: fullPermission,
          user: fullPermission,
          role: fullPermission,
        },
      });
      await adminRole.save();
      console.log("✅ Admin role created successfully.");
    } else {
      console.log("ℹ️ Admin role already exists.");
    }

    // 2. Create or Find Admin User
    let adminUser = await User.findOne({ email: "admin@admin.com" });

    if (!adminUser) {
      const encryptedPassword = encryptData("123456");
      
      adminUser = new User({
        fullName: "Super Admin",
        email: "admin@gmail.com",
        phone: "9999999999",
        password: encryptedPassword,
        status: "active",
        role: adminRole._id,
      });
      await adminUser.save();
      console.log("✅ Admin user created successfully. (email: admin@admin.com, password: admin123)");
    } else {
      console.log("ℹ️ Admin user already exists.");
    }

    console.log("🎉 Seeding completed.");
  } catch (error) {
    console.error("❌ Seeding failed:", error);
  } finally {
    process.exit(0);
  }
};

seedAdmin();
