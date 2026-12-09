// const express = require("express");
// const dotenv = require("dotenv");
// const cors = require("cors");
// const multer = require("multer");
// const sharp = require("sharp");
// const connectDB = require("./config/db");
// const userRoutes = require("./routes/userRoutes");
// const productRoutes = require("./routes/productRoutes");
// const cartRoutes = require("./routes/cartRoutes");
// const checkoutRoutes = require("./routes/checkoutRoutes");
// const orderRoutes = require("./routes/orderRoutes");
// const uploadRoutes = require("./routes/uploadRoutes");
// const subscribeRoute = require("./routes/subscribeRoute");
// const adminRoutes = require("./routes/adminRoutes");
// const productAdminRoutes = require("./routes/productAdminRoutes");
// const adminOrderRoutes = require("./routes/adminOrderRoutes");

// dotenv.config();

// const app = express();
// app.use(express.json());
// app.use(cors({
//   origin: [
//     "http://localhost:5173",
//     "http://127.0.0.1:5173",
//     "http://localhost:5177",
//     "http://127.0.0.1:5177",
//   ],
//   credentials: true,
// }));

// const PORT = process.env.PORT || 3000;

// // MongoDB
// connectDB();

// // Multer setup
// const upload = multer({ storage: multer.memoryStorage() });

// app.get("/", (req, res) => {
//     res.send("Hello from backend server");
// });

// // API routes
// app.use("/api/users", userRoutes);
// app.use("/api/products", productRoutes);
// app.use("/api/cart", cartRoutes);
// app.use("/api/checkout", checkoutRoutes);
// app.use("/api/orders", orderRoutes);
// app.use("/api/upload", uploadRoutes);
// app.use("/api", subscribeRoute);

// // Admin
// app.use("/api/admin/users", adminRoutes);
// app.use("/api/admin/products", productAdminRoutes);
// app.use("/api/admin/orders", adminOrderRoutes);

// // ML-based Visual Search (True Image Similarity + Zero-Shot Classification)
// const { generateImageEmbedding, cosineSimilarity, predictImageAttributes } = require("./utils/mlService");

// app.post("/api/visual-search", upload.single("image"), async (req, res) => {
//   try {
//     if (!req.file) {
//       return res.status(400).json({ error: "No image uploaded" });
//     }

//     console.log("Analyzing uploaded image (Extracting Embeddings & Zero-Shot Classification)...");
//     const imageBuffer = req.file.buffer;
    
//     // Run both ML tasks in parallel
//     const [queryEmbedding, predictedAttributes] = await Promise.all([
//       generateImageEmbedding(imageBuffer),
//       predictImageAttributes(imageBuffer)
//     ]);

//     console.log("Predicted Image Attributes:", predictedAttributes);

//     // Build query with extracted attributes and embedding
//     const query = {
//       imageEmbedding: { $exists: true, $not: { $size: 0 } }
//     };
    
//     if (predictedAttributes) {
//       if (predictedAttributes.category) query.category = predictedAttributes.category;
      
//       if (predictedAttributes.gender) {
//         query.$or = [
//           { gender: predictedAttributes.gender },
//           { gender: "Unisex" }
//         ];
//       }

//       if (predictedAttributes.detectedType && predictedAttributes.detectedType.length > 0) {
//         // Construct Regex across name or tags
//         const regexes = predictedAttributes.detectedType.map(dt => new RegExp(dt, "i"));
//         query.$and = [
//           {
//             $or: [
//               ...regexes.map(r => ({ name: { $regex: r } })),
//               ...regexes.map(r => ({ tags: { $regex: r } }))
//             ]
//           }
//         ];
//       }
//     }

//     console.log("Fetching matching products from database with query:", JSON.stringify(query));
//     const Product = require("./models/Product");
//     let products = await Product.find(query)
//       .select("name price discountPrice images brand category colors gender material imageEmbedding")
//       .lean();

//     // Fallback layer 1: If strictly sub-category filtered query yields nothing, drop the strict type regex
//     if ((!products || products.length === 0) && predictedAttributes && predictedAttributes.detectedType) {
//       console.log("No exact sub-category match found. Removing strict type requirement.");
//       delete query.$and;
//       products = await Product.find(query)
//         .select("name price discountPrice images brand category colors gender material imageEmbedding")
//         .lean();
//     }

//     // Fallback: If strict classification yields nothing, fallback to just embeddings
//     if (!products || products.length === 0) {
//       console.log("No strictly filtered products found. Falling back to all embeddings.");
//       products = await Product.find({ imageEmbedding: { $exists: true, $not: { $size: 0 } } })
//         .select("name price discountPrice images brand category colors gender material imageEmbedding")
//         .lean();
//     }

//     if (!products || products.length === 0) {
//       console.log("No products with embeddings found in database. Retuning fallback products.");
//       const fallbackProducts = await Product.find({})
//         .select("name price discountPrice images brand category")
//         .limit(12)
//         .lean();
//       return res.json({ filters: {}, products: fallbackProducts });
//     }

//     console.log(`Calculating similarity against ${products.length} products...`);
    
//     // Calculate cosine similarity for all products
//     const productsWithSimilarity = products.map(product => {
//       const similarity = cosineSimilarity(queryEmbedding, product.imageEmbedding);
//       // Remove embedding from response to save bandwidth
//       const { imageEmbedding, ...productData } = product; 
//       return {
//         ...productData,
//         similarity
//       };
//     });

//     // Sort by descending similarity and get top 12
//     productsWithSimilarity.sort((a, b) => b.similarity - a.similarity);
//     const topMatches = productsWithSimilarity.slice(0, 12);

//     console.log(`Found ${topMatches.length} matching products. Highest match score: ${topMatches[0]?.similarity?.toFixed(4) || 0}`);

//     // Return predicted attributes as filters for the frontend UI chips
//     const filters = predictedAttributes ? {
//       gender: predictedAttributes.gender,
//       category: predictedAttributes.category
//     } : null;
    
//     // Append the specific clothing type back to the UI filter display!
//     if (filters && predictedAttributes.detectedType) {
//       filters.type = predictedAttributes.detectedType.join(" or ");
//     }

//     res.json({ filters, products: topMatches });
//   } catch (err) {
//     console.error("Visual search error:", err);
//     res.status(500).json({ error: "Visual search failed. Please try again later." });
//   }
// });

// app.listen(PORT, "0.0.0.0", () => {
//     console.log(`Server is running on http://localhost:${PORT}`);
// });






const dotenv = require("dotenv");
const path = require("path");

// Load environment variables BEFORE importing database and route modules
dotenv.config({ path: path.join(__dirname, ".env") });

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const sharp = require("sharp");

const connectDB = require("./config/db");
const userRoutes = require("./routes/userRoutes");
const productRoutes = require("./routes/productRoutes");
const cartRoutes = require("./routes/cartRoutes");
const checkoutRoutes = require("./routes/checkoutRoutes");
const orderRoutes = require("./routes/orderRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const subscribeRoute = require("./routes/subscribeRoute");
const adminRoutes = require("./routes/adminRoutes");
const productAdminRoutes = require("./routes/productAdminRoutes");
const adminOrderRoutes = require("./routes/adminOrderRoutes");

const app = express();

app.use(express.json());

app.use(cors({
  origin: [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5177",
    "http://127.0.0.1:5177",
  ],
  credentials: true,
}));

const PORT = process.env.PORT || 3000;

// MongoDB connection
connectDB();

// Multer setup
const upload = multer({ storage: multer.memoryStorage() });

app.get("/", (req, res) => {
  res.send("Hello from backend server");
});

// API routes
app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/checkout", checkoutRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api", subscribeRoute);

// Admin routes
app.use("/api/admin/users", adminRoutes);
app.use("/api/admin/products", productAdminRoutes);
app.use("/api/admin/orders", adminOrderRoutes);

// ML-based Visual Search
const {
  generateImageEmbedding,
  cosineSimilarity,
  predictImageAttributes
} = require("./utils/mlService");

app.post("/api/visual-search", upload.single("image"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No image uploaded" });
    }

    console.log(
      "Analyzing uploaded image (Extracting Embeddings & Zero-Shot Classification)..."
    );

    const imageBuffer = req.file.buffer;

    // Run both ML tasks in parallel
    const [queryEmbedding, predictedAttributes] = await Promise.all([
      generateImageEmbedding(imageBuffer),
      predictImageAttributes(imageBuffer)
    ]);

    console.log("Predicted Image Attributes:", predictedAttributes);

    // Build query with extracted attributes and embedding
    const query = {
      imageEmbedding: {
        $exists: true,
        $not: { $size: 0 }
      }
    };

    if (predictedAttributes) {
      if (predictedAttributes.category) {
        query.category = predictedAttributes.category;
      }

      if (predictedAttributes.gender) {
        query.$or = [
          { gender: predictedAttributes.gender },
          { gender: "Unisex" }
        ];
      }

      if (
        predictedAttributes.detectedType &&
        predictedAttributes.detectedType.length > 0
      ) {
        // Construct regex across product names or tags
        const regexes = predictedAttributes.detectedType.map(
          dt => new RegExp(dt, "i")
        );

        query.$and = [
          {
            $or: [
              ...regexes.map(r => ({ name: { $regex: r } })),
              ...regexes.map(r => ({ tags: { $regex: r } }))
            ]
          }
        ];
      }
    }

    console.log(
      "Fetching matching products from database with query:",
      JSON.stringify(query)
    );

    const Product = require("./models/Product");

    let products = await Product.find(query)
      .select(
        "name price discountPrice images brand category colors gender material imageEmbedding"
      )
      .lean();

    // Fallback 1: Remove strict clothing-type filtering
    if (
      (!products || products.length === 0) &&
      predictedAttributes &&
      predictedAttributes.detectedType
    ) {
      console.log(
        "No exact sub-category match found. Removing strict type requirement."
      );

      delete query.$and;

      products = await Product.find(query)
        .select(
          "name price discountPrice images brand category colors gender material imageEmbedding"
        )
        .lean();
    }

    // Fallback 2: Search all products with embeddings
    if (!products || products.length === 0) {
      console.log(
        "No strictly filtered products found. Falling back to all embeddings."
      );

      products = await Product.find({
        imageEmbedding: {
          $exists: true,
          $not: { $size: 0 }
        }
      })
        .select(
          "name price discountPrice images brand category colors gender material imageEmbedding"
        )
        .lean();
    }

    if (!products || products.length === 0) {
      console.log(
        "No products with embeddings found. Returning fallback products."
      );

      const fallbackProducts = await Product.find({})
        .select("name price discountPrice images brand category")
        .limit(12)
        .lean();

      return res.json({
        filters: {},
        products: fallbackProducts
      });
    }

    console.log(
      `Calculating similarity against ${products.length} products...`
    );

    // Calculate cosine similarity
    const productsWithSimilarity = products.map(product => {
      const similarity = cosineSimilarity(
        queryEmbedding,
        product.imageEmbedding
      );

      // Exclude embeddings from the API response
      const { imageEmbedding, ...productData } = product;

      return {
        ...productData,
        similarity
      };
    });

    // Sort by similarity and return the top 12
    productsWithSimilarity.sort(
      (a, b) => b.similarity - a.similarity
    );

    const topMatches = productsWithSimilarity.slice(0, 12);

    console.log(
      `Found ${topMatches.length} matching products. ` +
      `Highest match score: ${
        topMatches[0]?.similarity?.toFixed(4) || 0
      }`
    );

    // Return predicted attributes for frontend filter chips
    const filters = predictedAttributes
      ? {
          gender: predictedAttributes.gender,
          category: predictedAttributes.category
        }
      : null;

    if (filters && predictedAttributes.detectedType) {
      filters.type = predictedAttributes.detectedType.join(" or ");
    }

    return res.json({
      filters,
      products: topMatches
    });
  } catch (err) {
    console.error("Visual search error:", err);

    return res.status(500).json({
      error: "Visual search failed. Please try again later."
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
