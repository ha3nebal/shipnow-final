
import Upload from "../models/Upload.js";

class UploadsRepository {
  async create(uploadData) {
    return Upload.create(uploadData);
  }

  async findById(id) {
    return Upload.findById(id)
      .populate("uploaded_by", "first_name last_name email")
      .lean();
  }

  async findByStoredName(storedName) {
    return Upload.findOne({ stored_name: storedName }).lean();
  }

  async findByRelatedResource(relatedModel, relatedId) {
    return Upload.find({
      related_model: relatedModel,
      related_id: relatedId
    })
      .sort({ createdAt: -1 })
      .lean();
  }

  async deleteById(id) {
    return Upload.findByIdAndDelete(id).lean();
  }
}

export default new UploadsRepository();
