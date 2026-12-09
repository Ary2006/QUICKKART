const express = require("express");
const Product = require("../models/Product");
const { protect, admin } = require("../middleware/authMiddleware");
const { cosineSimilarity } = require("../utils/mlService");

const RECOMMENDATION_LIMIT = 4;

const router = express.Router();

//@route POST /api/products
//@desc create a new product
//@access private-admin
router.post("/", protect, admin, async (req, res) => {
    try {
        const {name, description, price, discountPrice, countInStock, category, brand,
            sizes, colors, collections, material, gender, images, isFeatured,
            isPublished, tags, dimensions, weight, sku} 
            = req.body;

            const product = new Product({name, description, price, discountPrice, countInStock, category, brand,
            sizes, colors, collections, material, gender, images, isFeatured,
            isPublished, tags, dimensions, weight, sku, user:req.user._id,} );

        const createdProduct = await product.save();
        res.status(201).json(createdProduct);

    } catch (error) {
        console.error(error);
        res.status(500).send("Server error.");
    }
});

//@route PUT /api/products/:id
//@desc update a product
//@access private-admin
router.put("/:id", protect, admin, async (req, res) => {
    try {
        const {name, description, price, discountPrice, countInStock, category, brand,
            sizes, colors, collections, material, gender, images, isFeatured,
            isPublished, tags, dimensions, weight, sku} 
            = req.body;

        //find product by id
        const product = await Product.findById(req.params.id);

        if(product) {
            //update product fields
            product.name = name || product.name; //updated name or not give new name remain old name
            product.description = description || product.description;
            product.price = price || product.price;
            product.discountPrice = discountPrice || product.discountPrice;
            product.countInStock = countInStock || product.countInStock;
            product.category = category || product.category;
            product.brand = brand || product.brand;
            product.sizes = sizes || product.sizes;
            product.colors = colors || product.colors;
            product.collections = collections || product.collections;
            product.material = material || product.material;
            product.gender = gender || product.gender;
            product.images = images || product.images;
            product.isFeatured = isFeatured !== undefined ? isFeatured : product.isFeatured;
            product.isPublished = isPublished !== undefined ? isPublished : product.isPublished;
            product.tags = tags || product.tags;
            product.dimensions = dimensions || product.dimensions;
            product.weight = weight || product.weight;
            product.sku = sku || product.sku;

            //save the updated product
            const updatedProduct = await product.save();
            res.json(updatedProduct);
            } else {
                res.status(404).json({message: "Product not found."});
            }
        
    } catch (error) {
        console.error(error);
        res.status(500).send("Server error.");
    }
});

//@route delete /api/products/:id
//@desc delete a product by ID
//@access private-admin
router.delete("/:id", protect, admin, async (req, res) => {
    try {
        //find the product by id
        const product = await Product.findById(req.params.id);

        if(product){
            //if exist remove
            await product.deleteOne();
            res.json({message: "Product removed successfully."})
        }else{
            res.status(404).json({message: "Product not found."})
        }

    } catch (error) {
        console.error(error);
        res.status(500).send("Server error.");
    }
});

//@route GET /api/products
//@desc get all products with optional query filters
//@access public
router.get("/", async(req, res) => {
    try {
        const {collection, size, color, gender, minPrice, maxPrice,
                sortBy, search, category, material, brand, limit} = req.query;

        let query = {};

        //filter logic
        if(collection && collection.toLowerCase() !== "all") {
            query.collections = collection;
        }

        if(category && category.toLocaleLowerCase() !== "all") {
            query.category = category;
        }

        if(material) {
            query.material = { $in: material.split(",") };
        }

        if(brand) {
            query.brand = { $in: brand.split(",") };
        }

        if(size) {
            query.sizes = { $in: size.split(",") };
        }

        if(color) {
            query.colors = { $in: [color] };
        }

        if(gender) {
            query.gender = gender;
        }

        if(minPrice || maxPrice) {
            query.price = {};
            if(minPrice) query.price.$gte = Number(minPrice);
            if(maxPrice) query.price.$lte = Number(maxPrice);
        }

        if(search) {
            query.$or = [
                {name: {$regex: search, $options: "i"}},
                {description: {$regex: search, $options: "i"}}
            ];
        }

        //sort logic
        let sort = {};
        if(sortBy) {
            switch(sortBy) {
                case "priceAsc":
                    sort = {price: 1};// 1= asceding, -1= descending                  
                    break;
                case "priceDesc":
                    sort = {price: -1};
                    break;
                case "popularity":
                    sort = {rating: -1};
                    break;
                default:
                    break;
            }
        }

        //fetch products and apply and limit from database
        let products = await Product.find(query).sort(sort).limit(Number(limit) || 0);
        res.json(products);

    } catch (error) {
        console.error(error);
        res.status(500).send("Server error.")
    }
})

//@route GET /api/products/best-seller
//@desc Get best seller products with highest rating
//access public
router.get("/best-seller", async (req, res) => {
    try {
        const bestseller = await Product.findOne().sort({rating: -1});
        if(bestseller) {
            res.json(bestseller);
        }else{
            res.status(404).json({message: "No best seller found."})
        }

    } catch (error) {
        console.error(error);
        res.status(500).send("Server error.")
    }
});

//@route GET /api/products/new-arrivals
//@desc Get new arrivals products (Men's formal shirts)
//access public
router.get("/new-arrivals", async (req, res) => {
    try {
        // Fetch only Men's formal shirts
        const menFormalShirts = await Product.find({
            gender: "Men",
            name: { $regex: /shirt/i, $not: { $regex: /t-shirt|resort|seat|denim/i } }
        }).sort({ createdAt: -1 }).limit(10);

        res.json(menFormalShirts);
    } catch (error) {
        console.error(error);
        res.status(500).send("Server error.");
    }
});

//@route GET /api/products/similar/:id
//@desc Get similar products: same gender + category, ranked by image embedding similarity
//access public
router.get("/similar/:id", async (req, res) => {
    const { id } = req.params;
    const limit = Math.min(Number(req.query.limit) || RECOMMENDATION_LIMIT, 12);

    try {
        const product = await Product.findById(id).lean();

        if (!product) {
            return res.status(404).json({ message: "Product not found." });
        }

        const candidates = await Product.find({
            _id: { $ne: id },
            gender: product.gender,
            category: product.category,
        }).lean();

        const queryEmbedding = product.imageEmbedding;
        const hasQueryEmbedding =
            Array.isArray(queryEmbedding) && queryEmbedding.length > 0;

        let ranked;

        if (hasQueryEmbedding) {
            const withEmbeddings = [];
            const withoutEmbeddings = [];

            for (const candidate of candidates) {
                if (candidate.imageEmbedding?.length > 0) {
                    withEmbeddings.push({
                        ...candidate,
                        similarity: cosineSimilarity(
                            queryEmbedding,
                            candidate.imageEmbedding
                        ),
                    });
                } else {
                    withoutEmbeddings.push(candidate);
                }
            }

            withEmbeddings.sort((a, b) => b.similarity - a.similarity);
            ranked = [...withEmbeddings, ...withoutEmbeddings].slice(0, limit);
        } else {
            ranked = candidates.slice(0, limit);
        }

        const similarProducts = ranked.map(
            ({ imageEmbedding, similarity, ...rest }) => rest
        );

        res.json(similarProducts);
    } catch (error) {
        console.error(error);
        res.status(500).send("Server error.");
    }
});

//@route GET /api/products/:id
//@desc Get product by id
//access public
router.get("/:id", async (req, res) => {
    try {
        const product = await Product.findById(req.params.id);
        if(product) {
            res.json(product);
        }else{
            res.status(404).json({message: "Product not found."})    
        }

    } catch (error) {
        console.error(error);
        res.status(500).send("Server error.")
    }
});

module.exports = router; 