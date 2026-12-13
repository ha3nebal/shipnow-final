
import Shipment from "../models/Shipment.js";

class ShipmentsRepository {
  async create(shipmentData) {
    return Shipment.create(shipmentData);
  }

  async findById(id) {
    return Shipment.findById(id)
      .populate("user", "first_name last_name email")
      .populate("tracking_history.updated_by", "first_name last_name")
      .populate("delivery.proof_of_delivery")
      .lean();
  }

  async findByTrackingNumber(trackingNumber) {
    return Shipment.findOne({
      tracking_number: trackingNumber.toUpperCase().trim()
    })
      .populate("user", "first_name last_name email")
      .populate("tracking_history.updated_by", "first_name last_name")
      .populate("delivery.proof_of_delivery")
      .lean();
  }

  async findAll({
    page = 1,
    limit = 10,
    status,
    user,
    trackingNumber,
    sort = { createdAt: -1 }
  } = {}) {
    const filter = {};

    if (status) filter.status = status;
    if (user) filter.user = user;

    if (trackingNumber) {
      filter.tracking_number = {
        $regex: trackingNumber,
        $options: "i"
      };
    }

    const skip = (page - 1) * limit;

    const [shipments, total] = await Promise.all([
      Shipment.find(filter)
        .populate("user", "first_name last_name email")
        .sort(sort)
        .skip(skip)
        .limit(limit)
        .lean(),

      Shipment.countDocuments(filter)
    ]);

    return {
      shipments,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  async updateById(id, updateData) {
    return Shipment.findByIdAndUpdate(
      id,
      updateData,
      {
         returnDocument: "after",
          runValidators: true
      }
    )
      .populate("user", "first_name last_name email")
      .lean();
  }

  async deleteById(id) {
    return Shipment.findByIdAndDelete(id).lean();
  }
}

export default new ShipmentsRepository();
