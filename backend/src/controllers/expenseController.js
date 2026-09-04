const Expense = require('../models/Expense');
const ExpenseCategory = require('../models/ExpenseCategory');
const { getNextSequence } = require('../services/sequenceService');

const getExpenses = async (req, res, next) => {
  try {
    const { startDate, endDate, category, paymentMethod, search } = req.query;
    const query = {};

    if (startDate || endDate) {
      query.transactionDate = {};
      if (startDate) query.transactionDate.$gte = new Date(startDate);
      if (endDate) query.transactionDate.$lte = new Date(endDate);
    }

    if (category) query.category = category;
    if (paymentMethod) query.paymentMethod = paymentMethod;

    if (search) {
      query.$or = [
        { expenseNumber: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { categoryName: { $regex: search, $options: 'i' } },
      ];
    }

    const expenses = await Expense.find(query).sort({ transactionDate: -1, createdAt: -1 });
    res.json({ success: true, count: expenses.length, data: expenses });
  } catch (error) {
    next(error);
  }
};

const createExpense = async (req, res, next) => {
  try {
    const { transactionDate, categoryId, amount, paymentMethod, description, referenceNumber, receiptImage, notes } = req.body;

    const cat = await ExpenseCategory.findById(categoryId);
    if (!cat) return res.status(400).json({ success: false, message: 'Expense category not found' });

    const expenseNumber = await getNextSequence('expense');
    const expense = await Expense.create({
      expenseNumber,
      transactionDate: transactionDate ? new Date(transactionDate) : new Date(),
      category: cat._id,
      categoryName: cat.name,
      amount: Number(amount),
      paymentMethod,
      description,
      referenceNumber,
      receiptImage,
      notes,
      createdBy: req.user?._id,
    });

    res.status(201).json({ success: true, data: expense });
  } catch (error) {
    next(error);
  }
};

const updateExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.json({ success: true, data: expense });
  } catch (error) {
    next(error);
  }
};

const deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findByIdAndDelete(req.params.id);
    if (!expense) return res.status(404).json({ success: false, message: 'Expense not found' });
    res.json({ success: true, message: 'Expense deleted successfully' });
  } catch (error) {
    next(error);
  }
};

const getExpenseCategories = async (req, res, next) => {
  try {
    const categories = await ExpenseCategory.find().sort({ name: 1 });
    res.json({ success: true, count: categories.length, data: categories });
  } catch (error) {
    next(error);
  }
};

const createExpenseCategory = async (req, res, next) => {
  try {
    const category = await ExpenseCategory.create(req.body);
    res.status(201).json({ success: true, data: category });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
  getExpenseCategories,
  createExpenseCategory,
};
