const axios = require('axios');

let embeddingPipeline = null;
let zscPipeline = null;

async function getEmbeddingPipeline() {
    if (!embeddingPipeline) {
        const transformers = await import('@huggingface/transformers');
        transformers.env.allowLocalModels = true;
        embeddingPipeline = await transformers.pipeline('image-feature-extraction', 'Xenova/clip-vit-base-patch32');
    }
    return embeddingPipeline;
}

async function getZSCPipeline() {
    if (!zscPipeline) {
        const transformers = await import('@huggingface/transformers');
        transformers.env.allowLocalModels = true;
        zscPipeline = await transformers.pipeline('zero-shot-image-classification', 'Xenova/clip-vit-base-patch32');
    }
    return zscPipeline;
}

// Helper function to safely load RawImage from Buffer or URL (with User-Agent header)
async function loadImage(imageInput) {
    const { RawImage } = await import('@huggingface/transformers');
    if (Buffer.isBuffer(imageInput)) {
        const blob = new Blob([imageInput]);
        return await RawImage.fromBlob(blob);
    } else if (typeof imageInput === 'string') {
        try {
            const response = await axios.get(imageInput, {
                responseType: 'arraybuffer',
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                }
            });
            const blob = new Blob([response.data]);
            return await RawImage.fromBlob(blob);
        } catch (err) {
            // Fallback to RawImage.read
            return await RawImage.read(imageInput);
        }
    }
    throw new Error("Invalid image input type. Expected Buffer or URL string.");
}

// Function to generate embedding from image buffer or URL
async function generateImageEmbedding(imageInput) {
    try {
        const extractor = await getEmbeddingPipeline();
        const image = await loadImage(imageInput);

        // Run the extractor
        const output = await extractor(image);
        
        // Convert the Tensor object data to a standard Javascript array
        const embedding = Array.from(output.data);
        
        return embedding;
    } catch (error) {
        console.error("Error generating image embedding:", error);
        throw error;
    }
}

// Calculate cosine similarity between two vectors
function cosineSimilarity(vecA, vecB) {
    let dotProduct = 0.0;
    let normA = 0.0;
    let normB = 0.0;
    const length = Math.min(vecA.length, vecB.length);
    
    for (let i = 0; i < length; i++) {
        dotProduct += vecA[i] * vecB[i];
        normA += vecA[i] * vecA[i];
        normB += vecB[i] * vecB[i];
    }
    if (normA === 0 || normB === 0) return 0;
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

// Function to predict category and gender using Zero-Shot Classification
async function predictImageAttributes(imageInput) {
    try {
        const classifier = await getZSCPipeline();
        const image = await loadImage(imageInput);

        // 1. Predict Gender
        const gender_labels = ["photo of a man", "photo of a woman"];
        const genderResults = await classifier(image, gender_labels);
        const bestGenderLabel = genderResults[0]?.label;

        let gender = "Unisex";
        if (bestGenderLabel === "photo of a man") gender = "Men";
        else if (bestGenderLabel === "photo of a woman") gender = "Women";

        // 2. Predict Category
        const category_labels = ["top wear clothing", "bottom wear clothing", "accessories", "shoes"];
        const categoryResults = await classifier(image, category_labels);
        const bestCategoryLabel = categoryResults[0]?.label;

        let category = "Top Wear";
        if (bestCategoryLabel === "bottom wear clothing") category = "Bottom Wear";
        else if (bestCategoryLabel === "accessories") category = "Accessories";

        // Subcategory predictions (for stricter matching within Top/Bottom wear)
        const sub_labels = [
            "shirt",
            "t-shirt",
            "jacket",
            "hoodie",
            "jeans",
            "trousers or pants",
            "shorts",
            "skirt",
            "dress"
        ];

        const subResults = await classifier(image, sub_labels);
        const bestSubLabel = subResults[0]?.label;
        const subScore = subResults[0]?.score || 0;

        let detectedType = null;
        if (bestSubLabel && subScore > 0.2) {
            // Mapping predictions back to simplified regex keywords
            if (bestSubLabel === "trousers or pants") detectedType = ["trouser", "pant", "jogger", "chinos"];
            else if (bestSubLabel === "t-shirt") detectedType = ["t-shirt", "tee"];
            else detectedType = [bestSubLabel];
        }

        return { gender, category, detectedType };
    } catch (err) {
        console.error("Error predicting image attributes:", err);
        return null;
    }
}

module.exports = {
    generateImageEmbedding,
    cosineSimilarity,
    predictImageAttributes
};
