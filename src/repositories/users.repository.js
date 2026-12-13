
import User from "../models/User.js";

class UsersRepository {
  async create(userData) {
    return User.create(userData);
  }

  async findById(id) {
    return User.findById(id).lean();
  }

  async findByEmail(email, { includePassword = false } = {}) {
    const query = User.findOne({ email: email.toLowerCase().trim() });

    if (includePassword) {
      query.select("+password");
    }

    return query.lean();
  }

  async findAll({ page = 1, limit = 10, role, active } = {}) {
    const filter = {};

    if (role) filter.role = role;
    if (active !== undefined) filter.active = active;

    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("-password")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      User.countDocuments(filter)
    ]);

    return {
      users,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  async updateById(id, updateData) {
    return User.findByIdAndUpdate(
      id,
      updateData,
      {
        new: true,
        runValidators: true
      }
    )
      .select("-password")
      .lean();
  }

  async deactivateById(id) {
    return User.findByIdAndUpdate(
      id,
      { active: false },
      { new: true, runValidators: true }
    )
      .select("-password")
      .lean();
  }
}

export default new UsersRepository();
