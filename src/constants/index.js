
export const USER_ROLES = {
  USER: "user",
  ADMIN: "admin"
};

export const SHIPMENT_STATUS = {
  PENDING: "pending",
  PROCESSING: "processing",
  IN_TRANSIT: "in_transit",
  DELIVERED: "delivered",
  CANCELLED: "cancelled"
};

export const TICKET_STATUS = {
  OPEN: "open",
  RESOLVED: "resolved",
  CLOSED: "closed"
};

export const UPLOAD_TYPES = {
  USER_DOCUMENT: "user_document",
  SHIPMENT_RECEIPT: "shipment_receipt"
};

export const ALLOWED_FILE_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp"
];

export const MAX_MOCK_COUNT = 100;

export const DEFAULT_PAGE_SIZE = 10;

export const MAX_PAGE_SIZE = 100;
