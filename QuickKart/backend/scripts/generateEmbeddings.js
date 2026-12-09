const mongoose = require("mongoose");
const dotenv = require("dotenv");
const Product = require("../models/Product");
const { generateImageEmbedding } = require("../utils/mlService");

dotenv.config();

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI);

const generateEmbeddings = async () => {
    try {
        console.log("Connecting database and fetching products...");
        const products = await Product.find({});
        console.log(`Found ${products.length} products. Starting embedding generation...`);

        // Proceed one by one to avoid memory exhaustion
        for (let i = 0; i < products.length; i++) {
            const product = products[i];
            
            // Skip if it already has an embedding
            if (product.imageEmbedding && product.imageEmbedding.length > 0) {
                console.log(`[${i+1}/${products.length}] Skipping "${product.name}", embedding exists.`);
                continue;
            }

            if (!product.images || product.images.length === 0) {
                console.log(`[${i+1}/${products.length}] No images for "${product.name}", skipping.`);
                continue;
            }

            const imageUrl = product.images[0].url;
            console.log(`[${i+1}/${products.length}] Generating embedding for: ${product.name}`);
            
            try {
                // generateImageEmbedding supports URLs directly
                const embedding = await generateImageEmbedding(imageUrl);
                
                product.imageEmbedding = embedding;
                await product.save();
                console.log(`    -> Success! Saved embedding length: ${embedding.length}`);
            } catch (err) {
                console.error(`    -> Failed to generate embedding for ${product.name}: ${err.message}`);
                // Continue to the next one
            }
        }
        
        console.log("Embedding generation completed!");
        process.exit();

    } catch (error) {
        console.error("Error generating embeddings: ", error);
        process.exit(1);
    }
};

generateEmbeddings();
