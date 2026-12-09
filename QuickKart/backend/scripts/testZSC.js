const { pipeline } = require('@huggingface/transformers');

async function testZSC() {
    try {
        console.log("Loading pipeline...");
        const classifier = await pipeline('zero-shot-image-classification', 'Xenova/clip-vit-base-patch32', {
            quantized: true,
        });
        console.log("Pipeline loaded. Classifying...");
        
        // This is a test image url - replace with one that looks like the woman's tracksuit if possible
        const url = 'https://i.pinimg.com/736x/21/df/b6/21dfb68d672eaada700df23cae5ee507.jpg';
        
        console.log("Combined Labels:");
        console.log(await classifier(url, [
            "mens top wear", "mens bottom wear", "womens top wear", "womens bottom wear"
        ]));

        console.log("\nSeparated - Gender:");
        console.log(await classifier(url, [
            "mens clothing", "womens clothing"
        ]));

        console.log("\nSeparated - Person:");
        console.log(await classifier(url, [
            "photo of a man", "photo of a woman"
        ]));

        console.log("\nSeparated - Category:");
        console.log(await classifier(url, [
            "top wear clothing", "bottom wear clothing"
        ]));

    } catch (e) {
        console.error(e);
    }
}
testZSC();
