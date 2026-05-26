const {
  createRoleService,
  fetchAllRolesService,
  fetchRoleByIdService,
  roleUpdateService,
  roleDeleteService,
} = require("../service/role");

exports.createRole = async (req, res) => {
  try {
    const roleDetails = await createRoleService(req.body);
    return res.status(201).json({ status: "Success", message: "Role created successfully", data: roleDetails });
  } catch (error) {
    return res.status(400).json({ status: "Fail", message: error.message });
  }
};

exports.fetchAllRoles = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const search = req.query.search || "";
    const { totalRoles, rolesData } = await fetchAllRolesService({ page, limit, search });
    return res.status(200).json({
      status: "Success",
      message: "Roles fetched successfully",
      pagination: { totalRecords: totalRoles, currentPage: page, totalPages: Math.ceil(totalRoles / limit), limit },
      data: rolesData,
    });
  } catch (error) {
    return res.status(500).json({ status: "Fail", message: error.message });
  }
};

exports.fetchRoleById = async (req, res) => {
  try {
    const roleData = await fetchRoleByIdService(req.params.id);
    return res.status(200).json({ status: "Success", message: "Role fetched successfully", data: roleData });
  } catch (error) {
    return res.status(404).json({ status: "Fail", message: error.message });
  }
};

exports.roleUpdate = async (req, res) => {
  try {
    const updatedRole = await roleUpdateService(req.params.id, req.body);
    return res.status(200).json({ status: "Success", message: "Role updated successfully", data: updatedRole });
  } catch (error) {
    return res.status(404).json({ status: "Fail", message: error.message });
  }
};

exports.roleDelete = async (req, res) => {
  try {
    await roleDeleteService(req.params.id);
    return res.status(200).json({ status: "Success", message: "Role deleted successfully" });
  } catch (error) {
    return res.status(404).json({ status: "Fail", message: error.message });
  }
};
