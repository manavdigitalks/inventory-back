const ROLE = require("../model/role");

exports.createRoleService = async (body) => {
  const roleDetails = await ROLE.create(body);
  return roleDetails;
};

exports.fetchAllRolesService = async ({ page, limit, search }) => {
  const skip = (page - 1) * limit;
  let query = { isDeleted: { $ne: true } };
  if (search) {
    query.name = { $regex: search, $options: "i" };
  }
  
  const totalRoles = await ROLE.countDocuments(query);
  const rolesData = await ROLE.find(query).skip(skip).limit(limit).sort({ createdAt: -1 });
  return { totalRoles, rolesData, page, limit };
};

exports.fetchRoleByIdService = async (roleId) => {
  const roleData = await ROLE.findById(roleId);
  if (!roleData) throw new Error("Role not found");
  return roleData;
};

exports.roleUpdateService = async (roleId, body) => {
  const oldRole = await ROLE.findById(roleId);
  if (!oldRole) throw new Error("Role not found");
  const updatedRole = await ROLE.findByIdAndUpdate(roleId, body, { new: true, runValidators: true });
  return updatedRole;
};

exports.roleDeleteService = async (roleId) => {
  const oldRole = await ROLE.findById(roleId);
  if (!oldRole) throw new Error("Role not found");
  await ROLE.findByIdAndUpdate(roleId, { isDeleted: true });
};
