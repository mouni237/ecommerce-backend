const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
dotenv.config();
const dns = require('dns');

dns.setServers(['8.8.8.8', '1.1.1.1']);
const app = express();
app.use(cors());
app.use(express.json());

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB is connected"))
  .catch((error) => console.log("MongoDB Error:", error));

// 1. PRODUCT SCHEMA & MODEL
const Product1Schema = new mongoose.Schema({
  name: String,
  category: String,
  Price: String,
  DiscountedPrice: String,
  OfferPercentage: String,
  ratings: Number,
  rattingUsers: Number,
  Image: String,
  Discription: String,
  Stock: String
});
const Product1 = mongoose.model('Product1', Product1Schema);

// 2. CART SCHEMA & MODEL (Multi-user + ratings + offer)
const CartSchema = new mongoose.Schema({
  userEmail: String,
  productId: String,
  name: String,
  category: String,
  Price: String,
  DiscountedPrice: String,
  OfferPercentage: String,
  ratings: Number,
  Image: String,
  qty: { type: Number, default: 1 }
});
const Cart = mongoose.model('Cart', CartSchema);

// 3. WISHLIST SCHEMA & MODEL
const WishlistSchema = new mongoose.Schema({
  productId: String,
  name: String,
  category: String,
  Price: String,
  DiscountedPrice: String,
  Image: String
});
const Wishlist = mongoose.model('Wishlist', WishlistSchema);

// 4. ORDER SCHEMA & MODEL (My Orders + Admin Orders)
const OrderSchema = new mongoose.Schema({
  userEmail: String,
  customerName: String,
  address: String,
  phone: String,
  items: [
    {
      name: String,
      category: String,
      Price: String,
      DiscountedPrice: String,
      OfferPercentage: String,
      ratings: Number,
      Image: String,
      qty: { type: Number, default: 1 }
    }
  ],
  totalAmount: Number,
  status: { type: String, default: "Order Placed" } // Order Placed -> In Transit -> Out for Delivery -> Delivered
});
const Order = mongoose.model('Order', OrderSchema);

// --- PRODUCT ROUTES ---
app.post('/addProducts', (req, res) => {
  Product1.create(req.body)
    .then((prod) => res.json({ success: true, data: prod }))
    .catch((err) => res.status(500).json({ success: false, error: err.message }));
});

app.get('/addProducts', (req, res) => {
  Product1.find()
    .then((prod) => res.send(prod))
    .catch((err) => res.status(500).json({ error: err.message }));
});

// --- CART ROUTES ---
app.post('/cart', (req, res) => {
  const email = req.body.userEmail || "guest";
  Cart.findOne({ productId: req.body._id, userEmail: email })
    .then((existing) => {
      if (existing) {
        existing.qty += 1;
        return existing.save().then((savedItem) => res.json(savedItem));
      }
      return Cart.create({
        userEmail: email,
        productId: req.body._id,
        name: req.body.name,
        category: req.body.category,
        Price: req.body.Price,
        DiscountedPrice: req.body.DiscountedPrice,
        OfferPercentage: req.body.OfferPercentage,
        ratings: req.body.ratings,
        Image: req.body.Image
      }).then((item) => res.json(item));
    })
    .catch((err) => res.status(500).json({ error: err.message }));
});

// Specific user-oda cart mattum edukka
app.get('/cart/:email', (req, res) => {
  Cart.find({ userEmail: req.params.email })
    .then((items) => res.json(items))
    .catch((err) => res.status(500).json({ error: err.message }));
});

// Fallback GET /cart (in case old component calls /cart without email)
app.get('/cart', (req, res) => {
  Cart.find()
    .then((items) => res.json(items))
    .catch((err) => res.status(500).json({ error: err.message }));
});

// Qty increase / decrease panna
app.put('/cart/:id', (req, res) => {
  Cart.findByIdAndUpdate(req.params.id, { qty: req.body.qty }, { new: true })
    .then((updated) => res.json(updated))
    .catch((err) => res.status(500).json({ error: err.message }));
});

app.delete('/cart/:id', (req, res) => {
  Cart.findByIdAndDelete(req.params.id)
    .then(() => res.json({ success: true }))
    .catch((err) => res.status(500).json({ error: err.message }));
});

// --- WISHLIST ROUTES ---
app.post('/wishlist', (req, res) => {
  Wishlist.findOne({ productId: req.body._id })
    .then((existing) => {
      if (existing) {
        return res.json({ message: 'Already in Wishlist!' });
      }
      return Wishlist.create({
        productId: req.body._id,
        name: req.body.name,
        category: req.body.category,
        Price: req.body.Price,
        DiscountedPrice: req.body.DiscountedPrice,
        Image: req.body.Image
      }).then((item) => res.json({ message: 'Added to Wishlist!', item }));
    })
    .catch((err) => res.status(500).json({ error: err.message }));
});

app.get('/wishlist', (req, res) => {
  Wishlist.find()
    .then((items) => res.json(items))
    .catch((err) => res.status(500).json({ error: err.message }));
});

app.delete('/wishlist/:id', (req, res) => {
  Wishlist.findByIdAndDelete(req.params.id)
    .then(() => res.json({ success: true }))
    .catch((err) => res.status(500).json({ error: err.message }));
});

// --- ORDER ROUTES (Place Order, My Orders, Admin Orders) ---
// 1. Cart-la irunthu Order place panna
app.post('/orders', (req, res) => {
  Order.create(req.body)
    .then((newOrder) => res.json({ success: true, message: "Order Placed Successfully!", data: newOrder }))
    .catch((err) => res.status(500).json({ success: false, error: err.message }));
});

// 2. My Orders (Specific user-oda orders mattum edukka)
app.get('/orders/user/:email', (req, res) => {
  Order.find({ userEmail: req.params.email })
    .then((orders) => res.json(orders))
    .catch((err) => res.status(500).json({ success: false, error: err.message }));
});

// 3. Admin Orders (Ella users-oda orders-um edukka)
app.get('/orders/admin', (req, res) => {
  Order.find()
    .then((orders) => res.json(orders))
    .catch((err) => res.status(500).json({ success: false, error: err.message }));
});

// 4. Admin Tracking Status Update panna
app.put('/orders/:id', (req, res) => {
  Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true })
    .then((updated) => res.json(updated))
    .catch((err) => res.status(500).json({ success: false, error: err.message }));
});

app.listen(process.env.PORT || 1000, '0.0.0.0', () => {
  console.log('Server running on port 1000');
});
module.exports = app;
