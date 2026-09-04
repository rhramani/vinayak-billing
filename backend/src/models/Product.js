const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: false,
    },
    brand: {
      type: String,
      trim: true,
    },
    vehicleCompatibility: {
      type: String,
      trim: true,
      default: 'Universal',
    },
    // Default master prices - snapshots must be used on invoices/purchases
    purchasePrice: {
      type: Number,
      required: [true, 'Purchase price is required'],
      min: [0, 'Purchase price cannot be negative'],
      default: 0,
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: [0, 'Selling price cannot be negative'],
      default: 0,
    },
    labourPrice: {
      type: Number,
      min: [0, 'Labour price cannot be negative'],
      default: 0,
    },
    otherDirectCost: {
      type: Number,
      min: [0, 'Other cost cannot be negative'],
      default: 0,
    },
    gstPercent: {
      type: Number,
      min: [0, 'GST % cannot be negative'],
      max: [100, 'GST % cannot exceed 100'],
      default: 18,
    },
    unit: {
      type: String,
      default: 'Pcs',
      trim: true,
    },
    supplier: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Supplier',
    },
    image: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

// Index for quick search
productSchema.index({ name: 'text', sku: 'text', brand: 'text' });

module.exports = mongoose.model('Product', productSchema);
