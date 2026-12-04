const bcrypt = require("bcrypt");

const password = "Admin@12345";

async function generateHash() {
  const hash = await bcrypt.hash(password, 12);

  console.log("Admin password:");
  console.log(password);

  console.log("\nPassword hash:");
  console.log(hash);
}

generateHash();