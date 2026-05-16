const mongoose = require("mongoose");
const dotenv = require("dotenv");
dotenv.config();

const User = require("./modules/user/model");

mongoose.connect(process.env.MONGO_URI)
  .then(async () => {
    console.log("Connected to DB");
    const users = await User.find({}, { name: 1, email: 1, role: 1 });
    console.log("Users in DB:", JSON.stringify(users, null, 2));
    process.exit(0);
  })
  .catch(err => {
    console.error("Error:", err);
    process.exit(1);
  });
