const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const app = express();
app.use(cors()); app.use(express.json());

const userSchema = new mongoose.Schema({ name: String, email: { type: String, unique: true }, password: String });
userSchema.pre('save', async function(next) { if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 10); next(); });
userSchema.methods.matchPassword = function(p) { return bcrypt.compare(p, this.password); };
const User = mongoose.model('User', userSchema);

const expenseSchema = new mongoose.Schema({
  title:     { type: String, required: true },
  amount:    { type: Number, required: true },
  category:  { type: String, required: true },
  type:      { type: String, enum: ['income', 'expense'], required: true },
  date:      { type: Date, default: Date.now },
  note:      { type: String },
  owner:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });
const Expense = mongoose.model('Expense', expenseSchema);

const protect = async (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Not authorized' });
  try { req.user = await User.findById(jwt.verify(token, process.env.JWT_SECRET).id).select('-password'); next(); }
  catch { res.status(401).json({ message: 'Invalid token' }); }
};
const genToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

app.post('/api/auth/register', async (req, res) => {
  try {
    if (await User.findOne({ email: req.body.email })) return res.status(400).json({ message: 'Email exists' });
    const user = await User.create(req.body);
    res.status(201).json({ token: genToken(user._id), user: { id: user._id, name: user.name } });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user || !(await user.matchPassword(req.body.password))) return res.status(401).json({ message: 'Invalid credentials' });
    res.json({ token: genToken(user._id), user: { id: user._id, name: user.name } });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

app.get('/api/expenses', protect, async (req, res) => {
  const { month, year, category, type } = req.query;
  const filter = { owner: req.user._id };
  if (type) filter.type = type;
  if (category) filter.category = category;
  if (month && year) {
    filter.date = {
      $gte: new Date(year, month - 1, 1),
      $lt: new Date(year, month, 1)
    };
  }
  res.json(await Expense.find(filter).sort('-date'));
});

app.post('/api/expenses', protect, async (req, res) => {
  const exp = await Expense.create({ ...req.body, owner: req.user._id });
  res.status(201).json(exp);
});

app.delete('/api/expenses/:id', protect, async (req, res) => {
  await Expense.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  res.json({ message: 'Deleted' });
});

app.get('/api/expenses/summary', protect, async (req, res) => {
  const expenses = await Expense.find({ owner: req.user._id });
  const income = expenses.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0);
  const spent = expenses.filter(e => e.type === 'expense').reduce((s, e) => s + e.amount, 0);
  const byCategory = {};
  expenses.filter(e => e.type === 'expense').forEach(e => {
    byCategory[e.category] = (byCategory[e.category] || 0) + e.amount;
  });
  res.json({ income, spent, balance: income - spent, byCategory });
});

mongoose.connect(process.env.MONGO_URI)
  .then(() => app.listen(process.env.PORT || 5000, () => console.log('Expense Tracker API running')));
