const mongoose = require('mongoose');
require('dotenv').config({ path: '../.env' });
const Product = require('../models/Product');

async function check() {
    await mongoose.connect(process.env.MONGO_URI);
    const total = await Product.countDocuments();
    const published = await Product.countDocuments({ isPublished: true });
    const withEmbedding = await Product.countDocuments({ imageEmbedding: { $exists: true, $not: { $size: 0 } } });
    console.log(`Total: ${total}, Published: ${published}, WithEmbedding: ${withEmbedding}`);
    process.exit();
}
check();
