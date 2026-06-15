
require("dotenv").config();
const mongoose = require("mongoose");

async function main() {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ MongoDB connected");

    const User = require("./models/User");
    const Product = require("./models/Product");

    let seller = await User.findOne({ email: "demo.seller@bazaar.com" });
    if (!seller) {
        seller = await User.create({
            firebaseUid: "seed_seller_001",
            email: "demo.seller@bazaar.com",
            displayName: "Bazaar Demo Store",
            role: "seller",
        });
        console.log("✅ Demo seller created");
    }
    await Product.deleteMany({ seller: seller._id });
    console.log("🗑  Old seed products removed");
    const products = [
        // 1. Electronics
        {
            title: "Sony WH-1000XM5 Headphones",
            description: "Industry-leading noise cancellation with 30-hour battery life. Crystal clear audio with multipoint Bluetooth connection.",
            price: 349.99, category: "Electronics", stock: 15,
            tags: ["wireless", "noise-cancelling", "sony"],
            images: ["https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600"],
        },
        {
            title: "Samsung 65\" 4K QLED Smart TV",
            description: "Quantum Dot technology delivers brilliant colour. Built-in Alexa and Google Assistant. 120Hz refresh rate.",
            price: 1199.99, category: "Electronics", stock: 8,
            tags: ["tv", "samsung", "4k", "smart-tv"],
            images: ["https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=600"],
        },
        {
            title: "Apple MacBook Air M3",
            description: "15.3-inch Liquid Retina display. Up to 18 hours battery. M3 chip with 8-core CPU and 10-core GPU.",
            price: 1299.00, category: "Electronics", stock: 12,
            tags: ["apple", "laptop", "macbook", "m3"],
            images: ["https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600"],
        },

        // 2. Clothing & Fashion
        {
            title: "Classic Slim-Fit Oxford Shirt",
            description: "100% premium cotton. Machine washable. Available in white, blue, and grey. Perfect for formal and casual wear.",
            price: 49.99, category: "Clothing & Fashion", stock: 50,
            tags: ["shirt", "formal", "cotton", "men"],
            images: ["https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?w=600"],
        },
        {
            title: "Women's Floral Maxi Dress",
            description: "Lightweight chiffon fabric with elegant floral print. Adjustable straps and flowy silhouette for summer.",
            price: 65.00, category: "Clothing & Fashion", stock: 30,
            tags: ["dress", "women", "summer", "floral"],
            images: ["https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=600"],
        },
        {
            title: "Nike Air Force 1 Sneakers",
            description: "The iconic silhouette. Leather upper with perforations for ventilation. Air-Sole unit for all-day comfort.",
            price: 110.00, category: "Clothing & Fashion", stock: 25,
            tags: ["shoes", "nike", "sneakers", "casual"],
            images: ["https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600"],
        },

        // 3. Books & Stationery
        {
            title: "Atomic Habits — James Clear",
            description: "An easy and proven way to build good habits and break bad ones. Over 10 million copies sold worldwide.",
            price: 16.99, category: "Books & Stationery", stock: 100,
            tags: ["self-help", "habits", "bestseller"],
            images: ["https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600"],
        },
        {
            title: "Leuchtturm1917 Hardcover Notebook",
            description: "A5 size. 251 numbered pages, table of contents, and two bookmark ribbons. Acid-free paper, 80 g/m².",
            price: 24.99, category: "Books & Stationery", stock: 60,
            tags: ["notebook", "journal", "stationery"],
            images: ["https://images.unsplash.com/photo-1531346680769-a1d79b57de5c?w=600"],
        },
        {
            title: "Staedtler Mars Lumograph Pencil Set",
            description: "12-piece set. Degrees 2H to 6B. Break-resistant bonded lead. Ideal for sketching and technical drawing.",
            price: 14.50, category: "Books & Stationery", stock: 80,
            tags: ["pencils", "art", "drawing", "staedtler"],
            images: ["https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?w=600"],
        },

        // 4. Home & Garden
        {
            title: "Philips Hue Smart LED Bulb Starter Kit",
            description: "4 colour-changing bulbs + bridge. 16 million colours. Control via app or voice. Works with Alexa, Siri, Google.",
            price: 89.99, category: "Home & Garden", stock: 20,
            tags: ["smart-home", "philips", "lighting", "alexa"],
            images: ["https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600"],
        },
        {
            title: "Ceramic Plant Pot Set (Set of 3)",
            description: "Modern minimalist design with drainage holes and bamboo trays. Sizes: 10cm, 14cm, 18cm. Matte white finish.",
            price: 34.00, category: "Home & Garden", stock: 45,
            tags: ["plant", "pot", "garden", "ceramic"],
            images: ["https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=600"],
        },
        {
            title: "Nespresso Vertuo Next Coffee Machine",
            description: "Centrifusion technology for perfect espresso and lungo. Includes 12 capsule welcome kit. Auto-detect capsule size.",
            price: 159.00, category: "Home & Garden", stock: 18,
            tags: ["coffee", "nespresso", "kitchen", "espresso"],
            images: ["https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=600"],
        },

        // 5. Sports & Outdoors
        {
            title: "Adidas Ultraboost 23 Running Shoes",
            description: "Boost midsole for incredible energy return. Primeknit upper adapts to your foot. For road and light trail running.",
            price: 190.00, category: "Sports & Outdoors", stock: 22,
            tags: ["running", "adidas", "shoes", "ultraboost"],
            images: ["https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=600"],
        },
        {
            title: "Coleman 4-Person Camping Tent",
            description: "Easy setup in under 10 minutes. WeatherTec system with patented welded floors. Fits 2 queen airbeds.",
            price: 129.99, category: "Sports & Outdoors", stock: 14,
            tags: ["camping", "tent", "outdoor", "coleman"],
            images: ["https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=600"],
        },
        {
            title: "Fitbit Charge 6 Fitness Tracker",
            description: "Built-in GPS. Heart rate, sleep, stress tracking. 7-day battery. Google Maps and Google Wallet integration.",
            price: 159.95, category: "Sports & Outdoors", stock: 30,
            tags: ["fitbit", "fitness", "tracker", "gps"],
            images: ["https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=600"],
        },

        // 6. Beauty & Personal Care
        {
            title: "CeraVe Moisturising Cream 454g",
            description: "Developed with dermatologists. Contains hyaluronic acid and 3 essential ceramides. Non-comedogenic and fragrance-free.",
            price: 19.99, category: "Beauty & Personal Care", stock: 75,
            tags: ["skincare", "moisturiser", "cerave", "fragrance-free"],
            images: ["https://images.unsplash.com/photo-1556228578-0d85b1a4d571?w=600"],
        },
        {
            title: "Dyson Supersonic Hair Dryer",
            description: "Intelligent heat control. Four heat settings, three speed settings. Includes magnetic attachments. 1600W motor.",
            price: 429.99, category: "Beauty & Personal Care", stock: 10,
            tags: ["dyson", "hair-dryer", "hair", "styling"],
            images: ["https://images.unsplash.com/photo-1522338242992-e1a54906a8da?w=600"],
        },
        {
            title: "Maybelline Fit Me Matte Foundation",
            description: "Pore-minimising formula. SPF 22. Available in 40+ shades. Natural finish for normal to oily skin.",
            price: 12.49, category: "Beauty & Personal Care", stock: 90,
            tags: ["makeup", "foundation", "maybelline", "spf"],
            images: ["https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=600"],
        },

        // 7. Toys & Games
        {
            title: "LEGO Technic Lamborghini Sián 42115",
            description: "3696 pieces. 1:8 scale model with V12 engine, all-wheel drive, and aerodynamic features. For ages 18+.",
            price: 379.99, category: "Toys & Games", stock: 7,
            tags: ["lego", "technic", "car", "lamborghini"],
            images: ["https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=600"],
        },
        {
            title: "PlayStation 5 DualSense Controller",
            description: "Haptic feedback and adaptive triggers. Built-in microphone and USB-C charging. Works with PS5 and PC.",
            price: 74.99, category: "Toys & Games", stock: 35,
            tags: ["ps5", "controller", "playstation", "gaming"],
            images: ["https://images.unsplash.com/photo-1606144042614-b2417e99c4e3?w=600"],
        },
        {
            title: "Jenga Classic Block Stacking Game",
            description: "54 precision-crafted wooden blocks. Includes stacking sleeve. For 2 or more players. Ages 6 and up.",
            price: 22.00, category: "Toys & Games", stock: 55,
            tags: ["jenga", "family", "board-game", "wood"],
            images: ["https://images.unsplash.com/photo-1611996575749-79a3a250f948?w=600"],
        },

        // 8. Food & Groceries
        {
            title: "Nescafé Gold Blend Coffee 200g",
            description: "Rich and smooth instant coffee. Made from 100% high quality arabica and robusta beans. Resealable jar.",
            price: 8.99, category: "Food & Groceries", stock: 120,
            tags: ["coffee", "instant", "nescafe", "arabica"],
            images: ["https://images.unsplash.com/photo-1559056199-641a0ac8b55e?w=600"],
        },
        {
            title: "Organic Extra Virgin Olive Oil 1L",
            description: "Cold-pressed from hand-picked olives. Single estate, first harvest. Acidity below 0.3%. Certified organic.",
            price: 18.50, category: "Food & Groceries", stock: 40,
            tags: ["olive-oil", "organic", "cooking"],
            images: ["https://images.unsplash.com/photo-1474979266404-7eaacbcd87c5?w=600"],
        },
        {
            title: "Lindt Excellence 85% Dark Chocolate",
            description: "Intense dark chocolate with smooth texture. 100g bar. Sustainably sourced cocoa. Rich in antioxidants.",
            price: 4.99, category: "Food & Groceries", stock: 200,
            tags: ["chocolate", "lindt", "dark", "organic"],
            images: ["https://images.unsplash.com/photo-1481391319762-47dff72954d9?w=600"],
        },

        // 9. Automotive
        {
            title: "Bosch S5 AGM Car Battery 70Ah",
            description: "Start-stop technology compatible. Enhanced cycling stability. 680A cold cranking amps. 3-year warranty.",
            price: 149.00, category: "Automotive", stock: 12,
            tags: ["battery", "bosch", "car", "agm"],
            images: ["https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600"],
        },
        {
            title: "Michelin Pilot Sport 4S Tyre 245/35R20",
            description: "Ultra-high performance summer tyre. Excellent wet and dry grip. Bi-compound tread for maximum cornering.",
            price: 289.00, category: "Automotive", stock: 16,
            tags: ["tyre", "michelin", "performance"],
            images: ["https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600"],
        },
        {
            title: "Garmin DriveSmart 76 GPS Navigator",
            description: "7-inch display. Lifetime map updates. Driver alerts, hands-free calling via Bluetooth. Traffic avoidance.",
            price: 229.99, category: "Automotive", stock: 20,
            tags: ["gps", "garmin", "navigation", "car"],
            images: ["https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=600"],
        },

        // 10. Health & Wellness
        {
            title: "Optimum Nutrition Gold Standard Whey 2.27kg",
            description: "24g protein per serving. Over 5g BCAAs. Gluten free. Available in Double Rich Chocolate, Vanilla Ice Cream.",
            price: 74.99, category: "Health & Wellness", stock: 40,
            tags: ["protein", "whey", "gym", "supplement"],
            images: ["https://images.unsplash.com/photo-1593095948071-474c5cc2989d?w=600"],
        },
        {
            title: "Yoga Mat Non-Slip 6mm — Purple",
            description: "TPE eco-friendly material. Double-layer non-slip surface. 183cm × 61cm. Includes carry strap. Odour-free.",
            price: 39.99, category: "Health & Wellness", stock: 55,
            tags: ["yoga", "mat", "fitness", "exercise"],
            images: ["https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=600"],
        },
        {
            title: "Omron M3 Upper Arm Blood Pressure Monitor",
            description: "Clinically validated. Detects irregular heartbeat. 60 reading memory. Fits upper arm 22–32cm. Easy cuff.",
            price: 54.99, category: "Health & Wellness", stock: 28,
            tags: ["health", "blood-pressure", "omron", "monitor"],
            images: ["https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=600"],
        },
    ];

    // ── Insert ────────────────────────────────────────────────────────────────
    const docs = products.map((p) => ({
        ...p,
        seller: seller._id,
        sellerName: seller.displayName,
        sellerEmail: seller.email,
        isAvailable: true,
    }));

    await Product.insertMany(docs);
    console.log(`✅ ${docs.length} seed products inserted across all 10 categories`);

    // Summary
    const Product2 = require("./models/Product");
    for (const cat of Product2.CATEGORIES) {
        const count = docs.filter((p) => p.category === cat).length;
        console.log(`   ${cat}: ${count} products`);
    }

    await mongoose.disconnect();
    console.log("\n🎉 Seed complete. Run 'npm run dev' and open the shop to see products.");
}

main().catch((err) => {
    console.error("Seed failed:", err.message);
    process.exit(1);
});
