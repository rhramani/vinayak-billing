const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Category = require('../models/Category');
const Product = require('../models/Product');
const Customer = require('../models/Customer');
const Garage = require('../models/Garage');
const Supplier = require('../models/Supplier');
const Sale = require('../models/Sale');
const Purchase = require('../models/Purchase');
const Payment = require('../models/Payment');
const ExpenseCategory = require('../models/ExpenseCategory');
const Expense = require('../models/Expense');
const LedgerEntry = require('../models/LedgerEntry');
const Settings = require('../models/Settings');
const { calculateInvoiceTotals } = require('../services/profitEngine');
const { round2 } = require('../utils/currencyUtils');
const { ROLES, PAYMENT_METHODS, PAYMENT_STATUS, PARTY_TYPES, LEDGER_ENTRY_TYPES, DOCUMENT_STATUS } = require('../config/constants');

const seedData = async () => {
  try {
    await connectDB();
    console.log('[Seed] Connected to MongoDB. Clearing existing collections...');

    await Promise.all([
      User.deleteMany({}),
      Category.deleteMany({}),
      Product.deleteMany({}),
      Customer.deleteMany({}),
      Garage.deleteMany({}),
      Supplier.deleteMany({}),
      Sale.deleteMany({}),
      Purchase.deleteMany({}),
      Payment.deleteMany({}),
      ExpenseCategory.deleteMany({}),
      Expense.deleteMany({}),
      LedgerEntry.deleteMany({}),
      Settings.deleteMany({}),
    ]);

    console.log('[Seed] Collections cleared. Creating users...');

    // 1. Users - Single Role (Admin/Owner)
    const adminUser = await User.create({
      name: 'Vinayak Admin',
      username: 'admin',
      email: 'admin@newsiddhivinayak.com',
      password: 'admin123',
      role: ROLES.ADMIN,
    });

    // 2. Settings
    await Settings.create({
      shopName: 'New Siddhi Vinayak Car Accessories',
      tagline: 'Premium Car Accessories & Electrical Fitting Specialist',
      address: 'Shop No. 4-5, Near Overbridge, Ring Road, Surat, Gujarat - 395002',
      phone: '+91 98765 43210',
      whatsapp: '+91 98765 43210',
      email: 'info@newsiddhivinayak.com',
      gstin: '24AAAAA0000A1Z5',
      invoicePrefix: 'INV-',
      purchasePrefix: 'PUR-',
      paymentPrefix: 'PAY-',
      expensePrefix: 'EXP-',
    });

    console.log('[Seed] Creating categories...');
    const catLed = await Category.create({ name: 'LED & Lighting', description: 'Headlights, fog lamps, ambient lights' });
    const catAudio = await Category.create({ name: 'Android & Audio', description: 'Touchscreens, speakers, amplifiers' });
    const catSeats = await Category.create({ name: 'Seat Covers & Interior', description: 'Leatherette seat covers, armrests' });
    const catMats = await Category.create({ name: 'Car Mats', description: '7D floor mats, rubber mats' });
    const catCamera = await Category.create({ name: 'Cameras & Security', description: 'Reverse parking cameras, dashcams' });
    const catHorn = await Category.create({ name: 'Horns & Electrical', description: 'Dual tone horns, relays, wiring' });

    console.log('[Seed] Creating suppliers...');
    const supNippon = await Supplier.create({
      supplierName: 'Naveen Bhai',
      companyName: 'Nippon Auto Accessories Ltd',
      phone: '9825011223',
      whatsapp: '9825011223',
      email: 'sales@nipponauto.com',
      address: 'Delhi Wholesale Auto Market',
      gstin: '07AAACN1234F1Z8',
    });
    const supBlaupunkt = await Supplier.create({
      supplierName: 'Vikas Sharma',
      companyName: 'Blaupunkt Wholesale India',
      phone: '9825033445',
      whatsapp: '9825033445',
      email: 'contact@blaupunktwholesale.com',
      address: 'Mumbai Warehousing Hub',
      gstin: '27AAACB5678G1Z2',
    });
    const supGujarat = await Supplier.create({
      supplierName: 'Ketan Patel',
      companyName: 'Gujarat Auto Spares & Mats',
      phone: '9825099887',
      whatsapp: '9825099887',
      email: 'ketan@gujratauto.com',
      address: 'Ring Road Spares Market, Surat',
      gstin: '24AAACG9999K1Z4',
    });

    console.log('[Seed] Creating products...');
    const prodLed = await Product.create({
      name: 'MaxGlow 130W LED Headlight H7/H4',
      sku: 'LED-H7-130W',
      category: catLed._id,
      brand: 'MaxGlow',
      vehicleCompatibility: 'Universal H4/H7',
      purchasePrice: 1800,
      sellingPrice: 3200,
      labourPrice: 200,
      otherDirectCost: 0,
      gstPercent: 18,
      supplier: supNippon._id,
    });

    const prodAndroid = await Product.create({
      name: 'Blaupunkt 9-inch Android 4GB/64GB DSP System',
      sku: 'ANDR-BLAU-9',
      category: catAudio._id,
      brand: 'Blaupunkt',
      vehicleCompatibility: 'Universal Frame',
      purchasePrice: 9500,
      sellingPrice: 14500,
      labourPrice: 500,
      otherDirectCost: 100,
      gstPercent: 18,
      supplier: supBlaupunkt._id,
    });

    const prodMats = await Product.create({
      name: 'Custom Fit 7D Luxury Floor Mats',
      sku: 'MAT-7D-CRETA',
      category: catMats._id,
      brand: 'Autofit',
      vehicleCompatibility: 'Hyundai Creta / Seltos',
      purchasePrice: 2200,
      sellingPrice: 3800,
      labourPrice: 100,
      otherDirectCost: 0,
      gstPercent: 18,
      supplier: supGujarat._id,
    });

    const prodSeatCover = await Product.create({
      name: 'Premium Napa Leatherette Seat Covers',
      sku: 'SEAT-NAPA-UNIV',
      category: catSeats._id,
      brand: 'Vinayak Custom',
      vehicleCompatibility: 'Sedan & Compact SUV',
      purchasePrice: 4200,
      sellingPrice: 7500,
      labourPrice: 600,
      otherDirectCost: 200,
      gstPercent: 18,
      supplier: supGujarat._id,
    });

    const prodCamera = await Product.create({
      name: 'Sony Night Vision HD Reverse Camera AHD',
      sku: 'CAM-AHD-SONY',
      category: catCamera._id,
      brand: 'Sony Optical',
      vehicleCompatibility: 'Universal',
      purchasePrice: 850,
      sellingPrice: 1650,
      labourPrice: 250,
      otherDirectCost: 0,
      gstPercent: 18,
      supplier: supNippon._id,
    });

    const prodHorn = await Product.create({
      name: 'Roots Windtone Dual Horn Set with Relay',
      sku: 'HORN-ROOTS-90',
      category: catHorn._id,
      brand: 'Roots',
      vehicleCompatibility: 'Universal 12V',
      purchasePrice: 650,
      sellingPrice: 1100,
      labourPrice: 150,
      otherDirectCost: 0,
      gstPercent: 18,
      supplier: supNippon._id,
    });

    const prodAmbient = await Product.create({
      name: 'RGB 64-Color Symphony Ambient Car Lighting Kit',
      sku: 'LGT-AMB-64C',
      category: catLed._id,
      brand: 'OptiGlow',
      vehicleCompatibility: 'Universal',
      purchasePrice: 2400,
      sellingPrice: 4800,
      labourPrice: 700,
      otherDirectCost: 100,
      gstPercent: 18,
      supplier: supNippon._id,
    });

    const prodDashcam = await Product.create({
      name: '4K Ultra HD Dual Dashcam Front & Rear',
      sku: 'CAM-DASH-4K',
      category: catCamera._id,
      brand: 'SafeDrive',
      vehicleCompatibility: 'Universal',
      purchasePrice: 4800,
      sellingPrice: 7800,
      labourPrice: 300,
      otherDirectCost: 0,
      gstPercent: 18,
      supplier: supBlaupunkt._id,
    });

    const prodSpeaker = await Product.create({
      name: 'JBL Stage3 6.5-inch 2-Way Component Speakers',
      sku: 'SPK-JBL-65',
      category: catAudio._id,
      brand: 'JBL',
      vehicleCompatibility: 'Universal',
      purchasePrice: 3100,
      sellingPrice: 4900,
      labourPrice: 300,
      otherDirectCost: 0,
      gstPercent: 18,
      supplier: supBlaupunkt._id,
    });

    const prodVisor = await Product.create({
      name: 'Chrome Finish Injection Moulded Door Visors',
      sku: 'ACC-VISOR-CHR',
      category: catMats._id,
      brand: 'AutoPlast',
      vehicleCompatibility: 'Universal Swift / Dzire',
      purchasePrice: 550,
      sellingPrice: 1150,
      labourPrice: 100,
      otherDirectCost: 0,
      gstPercent: 18,
      supplier: supGujarat._id,
    });

    console.log('[Seed] Creating customers...');
    const cust1 = await Customer.create({
      name: 'Amit Shah',
      phone: '9898012345',
      whatsapp: '9898012345',
      email: 'amit.shah@gmail.com',
      address: 'Adajan, Surat',
      vehicles: [{ vehicleNumber: 'GJ-05-CD-1234', brand: 'Hyundai', model: 'Creta', variant: 'SX(O)', year: '2023' }],
    });
    const cust2 = await Customer.create({
      name: 'Pooja Patel',
      phone: '9898023456',
      whatsapp: '9898023456',
      address: 'Vesu, Surat',
      vehicles: [{ vehicleNumber: 'GJ-05-EF-5678', brand: 'Maruti Suzuki', model: 'Swift Dzire', variant: 'ZXi', year: '2022' }],
    });
    const cust3 = await Customer.create({
      name: 'Rohan Mehta',
      phone: '9898034567',
      whatsapp: '9898034567',
      address: 'Piplod, Surat',
      vehicles: [{ vehicleNumber: 'GJ-05-GH-9012', brand: 'Mahindra', model: 'Thar', variant: 'LX Hardtop', year: '2024' }],
    });
    const cust4 = await Customer.create({
      name: 'Hardik Desai',
      phone: '9898045678',
      address: 'Varachha, Surat',
      vehicles: [{ vehicleNumber: 'GJ-05-JK-3456', brand: 'Tata', model: 'Nexon', variant: 'Fearless+', year: '2023' }],
    });
    const cust5 = await Customer.create({
      name: 'Nitin Jariwala',
      phone: '9898056789',
      address: 'Ghod Dod Road, Surat',
      vehicles: [{ vehicleNumber: 'GJ-05-LM-7890', brand: 'Honda', model: 'City', variant: 'ZX', year: '2021' }],
    });

    console.log('[Seed] Creating garage customers...');
    const gar1 = await Garage.create({
      garageName: 'Maruti Care Multi-Brand Garage',
      ownerName: 'Chetan Bhai',
      phone: '9727011111',
      whatsapp: '9727011111',
      email: 'maruticare@gmail.com',
      address: 'Near Katargam GIDC, Surat',
      creditLimit: 60000,
      paymentTerms: 'Weekly Payment',
    });
    const gar2 = await Garage.create({
      garageName: 'Om Sai Auto Works',
      ownerName: 'Manoj Parmar',
      phone: '9727022222',
      whatsapp: '9727022222',
      address: 'Bhatar Road, Surat',
      creditLimit: 40000,
      paymentTerms: '15 Days Credit',
    });
    const gar3 = await Garage.create({
      garageName: 'Star Car Detailing & Electricals',
      ownerName: 'Irfan Khan',
      phone: '9727033333',
      address: 'Udhna Main Road, Surat',
      creditLimit: 50000,
      paymentTerms: 'Net 30 Days',
    });
    const gar4 = await Garage.create({
      garageName: 'Royal Car Care Studio',
      ownerName: 'Sunil Rao',
      phone: '9727044444',
      address: 'Pal Gam, Surat',
      creditLimit: 75000,
      paymentTerms: 'Monthly Settle',
    });
    const gar5 = await Garage.create({
      garageName: 'Shivam Motors & Garage',
      ownerName: 'Pradeep Jha',
      phone: '9727055555',
      address: 'Dindoli, Surat',
      creditLimit: 30000,
      paymentTerms: '10 Days Credit',
    });

    console.log('[Seed] Creating expense categories...');
    const expCatRent = await ExpenseCategory.create({ name: 'Shop Rent', description: 'Monthly premises rental' });
    const expCatSalary = await ExpenseCategory.create({ name: 'Staff Salary', description: 'Helper & technician salaries' });
    const expCatElec = await ExpenseCategory.create({ name: 'Electricity Bill', description: 'DGVCL Power charges' });
    const expCatTea = await ExpenseCategory.create({ name: 'Tea & Refreshments', description: 'Daily staff tea and customer coffee' });
    const expCatMkt = await ExpenseCategory.create({ name: 'Marketing & Banners', description: 'Social media ads and hoardings' });
    const expCatMisc = await ExpenseCategory.create({ name: 'Repairs & Maintenance', description: 'Shop fittings, tool replacements' });

    console.log('[Seed] Creating purchases from suppliers...');
    // Helper to record purchase and ledger
    let purCount = 1;
    const makePurchase = async (supplier, date, items, discount, paidAmount, paymentMethod, billNo) => {
      const purchaseNumber = `PUR-${String(purCount++).padStart(6, '0')}`;
      let subtotal = 0;
      let gstTotal = 0;
      const processedItems = items.map((it) => {
        const cost = round2(it.quantity * it.purchaseRate);
        const gst = round2(cost * (it.gstPercent / 100));
        subtotal += cost;
        gstTotal += gst;
        return {
          product: it.product._id,
          sku: it.product.sku,
          name: it.product.name,
          quantity: it.quantity,
          purchaseRate: it.purchaseRate,
          gstPercent: it.gstPercent,
          gstAmount: gst,
          lineTotal: round2(cost + gst),
        };
      });

      const grandTotal = round2(subtotal - discount + gstTotal);
      const paid = round2(Math.min(grandTotal, paidAmount));
      const pending = round2(grandTotal - paid);
      const paymentStatus = pending <= 0 ? PAYMENT_STATUS.PAID : paid > 0 ? PAYMENT_STATUS.PARTIAL : PAYMENT_STATUS.UNPAID;

      const purchase = await Purchase.create({
        purchaseNumber,
        transactionDate: date,
        supplier: supplier._id,
        supplierName: supplier.companyName,
        supplierBillNumber: billNo,
        items: processedItems,
        subtotal,
        discount,
        gstTotal,
        grandTotal,
        paidAmount: paid,
        pendingAmount: pending,
        paymentStatus,
        paymentMethod: paid === 0 ? PAYMENT_METHODS.CREDIT : paymentMethod,
        createdBy: adminUser._id,
      });

      // Supplier ledger: Credit adds to payable
      await LedgerEntry.create({
        partyType: PARTY_TYPES.SUPPLIER,
        partyId: supplier._id,
        transactionDate: date,
        entryType: LEDGER_ENTRY_TYPES.PURCHASE,
        referenceNumber: purchaseNumber,
        referenceId: purchase._id,
        referenceModel: 'Purchase',
        debit: 0,
        credit: grandTotal,
        runningBalance: grandTotal,
        notes: `Bill: ${billNo}`,
      });

      if (paid > 0) {
        const payNum = `PAY-${String(purCount + 500).padStart(6, '0')}`;
        await Payment.create({
          paymentNumber: payNum,
          paymentDate: date,
          partyType: PARTY_TYPES.SUPPLIER,
          partyId: supplier._id,
          partyName: supplier.companyName,
          amount: paid,
          paymentMethod,
          isAdvance: false,
          allocations: [{ documentType: 'Purchase', documentId: purchase._id, documentNumber: purchaseNumber, allocatedAmount: paid }],
          createdBy: adminUser._id,
        });

        // Supplier ledger: Debit reduces payable
        await LedgerEntry.create({
          partyType: PARTY_TYPES.SUPPLIER,
          partyId: supplier._id,
          transactionDate: date,
          entryType: LEDGER_ENTRY_TYPES.PAYMENT,
          referenceNumber: payNum,
          referenceId: purchase._id,
          referenceModel: 'Payment',
          debit: paid,
          credit: 0,
          runningBalance: pending,
          notes: `Paid via ${paymentMethod}`,
        });
      }

      return purchase;
    };

    const dToday = new Date();
    const dYesterday = new Date(Date.now() - 86400000);
    const d3DaysAgo = new Date(Date.now() - 3 * 86400000);
    const d10DaysAgo = new Date(Date.now() - 10 * 86400000);
    const d20DaysAgo = new Date(Date.now() - 20 * 86400000);

    // Purchases
    await makePurchase(supNippon, d20DaysAgo, [{ product: prodLed, quantity: 20, purchaseRate: 1800, gstPercent: 18 }, { product: prodHorn, quantity: 20, purchaseRate: 650, gstPercent: 18 }], 500, 30000, PAYMENT_METHODS.BANK, 'NIPP-7821');
    await makePurchase(supBlaupunkt, d10DaysAgo, [{ product: prodAndroid, quantity: 5, purchaseRate: 9500, gstPercent: 18 }, { product: prodSpeaker, quantity: 10, purchaseRate: 3100, gstPercent: 18 }], 1000, 50000, PAYMENT_METHODS.BANK, 'BLAU-9912');
    await makePurchase(supGujarat, d3DaysAgo, [{ product: prodMats, quantity: 15, purchaseRate: 2200, gstPercent: 18 }, { product: prodSeatCover, quantity: 8, purchaseRate: 4200, gstPercent: 18 }], 0, 35000, PAYMENT_METHODS.BANK, 'GUJ-3341');
    await makePurchase(supNippon, dYesterday, [{ product: prodAmbient, quantity: 10, purchaseRate: 2400, gstPercent: 18 }, { product: prodCamera, quantity: 15, purchaseRate: 850, gstPercent: 18 }], 200, 20000, PAYMENT_METHODS.BANK, 'NIPP-8120');

    console.log('[Seed] Creating sales invoices across dates...');
    let saleCount = 1;
    const makeSale = async ({ customerType, customerDoc, date, items, discountTotal = 0, labourTotal = 0, otherCharges = 0, paidAmount = 0, paymentMethod = 'CASH', vehicleNumber = '' }) => {
      const invoiceNumber = `INV-${String(saleCount++).padStart(6, '0')}`;

      const itemsToCalc = items.map((it) => ({
        product: it.product._id,
        sku: it.product.sku,
        name: it.product.name,
        quantity: it.quantity,
        purchasePrice: it.purchasePrice || it.product.purchasePrice,
        sellingPrice: it.sellingPrice || it.product.sellingPrice,
        labour: it.labour !== undefined ? it.labour : it.product.labourPrice,
        discount: it.discount || 0,
        otherCost: it.otherCost || 0,
        gstPercent: it.gstPercent !== undefined ? it.gstPercent : it.product.gstPercent,
      }));

      const calc = calculateInvoiceTotals(itemsToCalc, { discountTotal, labourTotal, otherCharges });
      const grandTotal = calc.grandTotal;
      const initialPaid = round2(Math.min(grandTotal, paidAmount));
      const balanceAmount = round2(grandTotal - initialPaid);
      const paymentStatus = initialPaid >= grandTotal ? PAYMENT_STATUS.PAID : initialPaid > 0 ? PAYMENT_STATUS.PARTIAL : PAYMENT_STATUS.UNPAID;

      const sale = await Sale.create({
        invoiceNumber,
        transactionDate: date,
        customerType,
        customer: customerDoc._id,
        customerName: customerDoc.name || customerDoc.garageName,
        customerPhone: customerDoc.phone,
        vehicleNumber,
        items: calc.items,
        subtotal: calc.subtotal,
        discountTotal: calc.discountTotal,
        labourTotal: calc.labourTotal,
        gstTotal: calc.gstTotal,
        otherCharges: calc.otherCharges,
        grandTotal,
        totalCost: calc.totalCost,
        grossProfit: calc.grossProfit,
        paidAmount: initialPaid,
        balanceAmount,
        paymentStatus,
        paymentMethod: initialPaid === 0 ? PAYMENT_METHODS.CREDIT : paymentMethod,
        createdBy: adminUser._id,
      });

      // Customer / Garage ledger: Debit adds to receivable
      await LedgerEntry.create({
        partyType: customerType,
        partyId: customerDoc._id,
        transactionDate: date,
        entryType: LEDGER_ENTRY_TYPES.SALE,
        referenceNumber: invoiceNumber,
        referenceId: sale._id,
        referenceModel: 'Sale',
        debit: grandTotal,
        credit: 0,
        runningBalance: grandTotal,
        notes: `Invoice ${invoiceNumber} (${paymentStatus})`,
      });

      // If initial payment:
      if (initialPaid > 0) {
        const payNum = `PAY-${String(saleCount + 1000).padStart(6, '0')}`;
        await Payment.create({
          paymentNumber: payNum,
          paymentDate: date,
          partyType: customerType,
          partyId: customerDoc._id,
          partyName: sale.customerName,
          amount: initialPaid,
          paymentMethod,
          isAdvance: false,
          allocations: [{ documentType: 'Sale', documentId: sale._id, documentNumber: invoiceNumber, allocatedAmount: initialPaid }],
          createdBy: adminUser._id,
        });

        await LedgerEntry.create({
          partyType: customerType,
          partyId: customerDoc._id,
          transactionDate: date,
          entryType: LEDGER_ENTRY_TYPES.PAYMENT,
          referenceNumber: payNum,
          referenceId: sale._id,
          referenceModel: 'Payment',
          debit: 0,
          credit: initialPaid,
          runningBalance: balanceAmount,
          notes: `Paid at billing via ${paymentMethod}`,
        });
      }

      return sale;
    };

    // Multiple Sales across dates
    // 1. Retail Customers - Today
    await makeSale({ customerType: 'Customer', customerDoc: cust1, date: dToday, items: [{ product: prodAndroid, quantity: 1 }, { product: prodCamera, quantity: 1 }], paidAmount: 18000, paymentMethod: 'UPI', vehicleNumber: 'GJ-05-CD-1234' });
    await makeSale({ customerType: 'Customer', customerDoc: cust2, date: dToday, items: [{ product: prodMats, quantity: 1 }, { product: prodHorn, quantity: 1 }], paidAmount: 5500, paymentMethod: 'CASH', vehicleNumber: 'GJ-05-EF-5678' });
    await makeSale({ customerType: 'Customer', customerDoc: cust3, date: dToday, items: [{ product: prodLed, quantity: 1 }, { product: prodAmbient, quantity: 1 }], paidAmount: 4000, paymentMethod: 'CARD', vehicleNumber: 'GJ-05-GH-9012' }); // Partial

    // 2. Retail Customers - Yesterday
    await makeSale({ customerType: 'Customer', customerDoc: cust4, date: dYesterday, items: [{ product: prodSeatCover, quantity: 1 }], paidAmount: 9000, paymentMethod: 'UPI', vehicleNumber: 'GJ-05-JK-3456' });
    await makeSale({ customerType: 'Customer', customerDoc: cust5, date: dYesterday, items: [{ product: prodDashcam, quantity: 1 }, { product: prodSpeaker, quantity: 1 }], paidAmount: 15000, paymentMethod: 'BANK', vehicleNumber: 'GJ-05-LM-7890' });

    // 3. Garage Customers - Credit & Partial Sales (Past few days & today)
    await makeSale({ customerType: 'Garage', customerDoc: gar1, date: dToday, items: [{ product: prodLed, quantity: 4 }, { product: prodHorn, quantity: 4 }], paidAmount: 5000, paymentMethod: 'UPI' }); // Partial credit
    await makeSale({ customerType: 'Garage', customerDoc: gar1, date: d3DaysAgo, items: [{ product: prodAndroid, quantity: 2 }, { product: prodCamera, quantity: 2 }], paidAmount: 0, paymentMethod: 'CREDIT' }); // Full Credit
    await makeSale({ customerType: 'Garage', customerDoc: gar2, date: dYesterday, items: [{ product: prodMats, quantity: 3 }, { product: prodVisor, quantity: 3 }], paidAmount: 10000, paymentMethod: 'CHEQUE' });
    await makeSale({ customerType: 'Garage', customerDoc: gar2, date: d10DaysAgo, items: [{ product: prodSeatCover, quantity: 2 }], paidAmount: 0, paymentMethod: 'CREDIT' });
    await makeSale({ customerType: 'Garage', customerDoc: gar3, date: dToday, items: [{ product: prodSpeaker, quantity: 2 }, { product: prodAmbient, quantity: 1 }], paidAmount: 8000, paymentMethod: 'CASH' });
    await makeSale({ customerType: 'Garage', customerDoc: gar3, date: d20DaysAgo, items: [{ product: prodAndroid, quantity: 1 }], paidAmount: 10000, paymentMethod: 'UPI' });
    await makeSale({ customerType: 'Garage', customerDoc: gar4, date: d3DaysAgo, items: [{ product: prodDashcam, quantity: 2 }, { product: prodLed, quantity: 5 }], paidAmount: 15000, paymentMethod: 'BANK' });
    await makeSale({ customerType: 'Garage', customerDoc: gar5, date: dYesterday, items: [{ product: prodMats, quantity: 2 }, { product: prodHorn, quantity: 2 }], paidAmount: 0, paymentMethod: 'CREDIT' });

    // 4. More past sales to build a healthy 30-day history
    await makeSale({ customerType: 'Customer', customerDoc: cust1, date: d10DaysAgo, items: [{ product: prodSeatCover, quantity: 1 }, { product: prodMats, quantity: 1 }], paidAmount: 13000, paymentMethod: 'UPI' });
    await makeSale({ customerType: 'Customer', customerDoc: cust2, date: d20DaysAgo, items: [{ product: prodLed, quantity: 1 }], paidAmount: 4000, paymentMethod: 'CASH' });
    await makeSale({ customerType: 'Customer', customerDoc: cust4, date: d10DaysAgo, items: [{ product: prodCamera, quantity: 1 }, { product: prodHorn, quantity: 1 }], paidAmount: 3200, paymentMethod: 'CASH' });

    console.log('[Seed] Creating expenses across dates...');
    let expCount = 1;
    const makeExpense = async (cat, date, amount, method, desc) => {
      const expNum = `EXP-${String(expCount++).padStart(6, '0')}`;
      return await Expense.create({
        expenseNumber: expNum,
        transactionDate: date,
        category: cat._id,
        categoryName: cat.name,
        amount,
        paymentMethod: method,
        description: desc,
        createdBy: adminUser._id,
      });
    };

    // Today expenses
    await makeExpense(expCatTea, dToday, 250, 'CASH', 'Morning and evening staff tea and snacks');
    await makeExpense(expCatMisc, dToday, 750, 'CASH', 'Shop electrical socket repair and bulb replacement');

    // Yesterday expenses
    await makeExpense(expCatTea, dYesterday, 200, 'CASH', 'Daily refreshments');
    await makeExpense(expCatMkt, dYesterday, 1500, 'UPI', 'Local Instagram car accessories sponsorship banner');

    // Past days expenses
    await makeExpense(expCatRent, d3DaysAgo, 22000, 'BANK', 'Shop monthly rent for current premises');
    await makeExpense(expCatSalary, d10DaysAgo, 18000, 'BANK', 'Fitter & helper staff advance and salary');
    await makeExpense(expCatElec, d20DaysAgo, 4200, 'UPI', 'DGVCL Power commercial electricity bill');

    console.log('[Seed] Recalculating all party ledgers and balances...');
    const { recalculatePartyStats } = require('../services/ledgerService');
    for (const c of [cust1, cust2, cust3, cust4, cust5]) {
      await recalculatePartyStats(PARTY_TYPES.CUSTOMER, c._id);
    }
    for (const g of [gar1, gar2, gar3, gar4, gar5]) {
      await recalculatePartyStats(PARTY_TYPES.GARAGE, g._id);
    }
    for (const s of [supNippon, supBlaupunkt, supGujarat]) {
      await recalculatePartyStats(PARTY_TYPES.SUPPLIER, s._id);
    }

    console.log('[Seed] Verification: Checking party balances...');
    const allGarages = await Garage.find();
    console.log('[Seed] Garage Pending Balances:');
    allGarages.forEach((g) => console.log(`  - ${g.garageName}: Total Sales: ₹${g.totalSales}, Paid: ₹${g.totalPaid}, Pending: ₹${g.totalPending}`));

    const allSuppliers = await Supplier.find();
    console.log('[Seed] Supplier Payables:');
    allSuppliers.forEach((s) => console.log(`  - ${s.companyName}: Total Purchases: ₹${s.totalPurchases}, Paid: ₹${s.totalPaid}, Payable: ₹${s.totalPending}`));

    console.log('✅ Seed process completed successfully with rich test data!');
    process.exit(0);
  } catch (error) {
    console.error('[Seed] Error during seeding:', error);
    process.exit(1);
  }
};

seedData();
