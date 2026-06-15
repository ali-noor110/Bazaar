require("dotenv").config();
const mongoose = require("mongoose");
const Message = require("./models/Message");

async function test() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("Connected to DB");

  const rooms = await Message.aggregate([
    {
      $group: {
        _id: "$roomId",
        productId: { $first: "$productId" },
        messages: { $sum: 1 },
        senders: { $addToSet: "$sender" }
      }
    }
  ]);
  
  console.log("All rooms in DB:", JSON.stringify(rooms, null, 2));
  process.exit(0);
}

test().catch(console.error);
