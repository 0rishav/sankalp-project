/**
 * Category Seeding Script
 * ------------------------
 * Brochure ki "उपलब्ध सामग्री" list ke har item ko ek Category document
 * ke roop mein database mein insert karta hai.
 *
 * Run karne ka tareeka (backend folder ke andar se):
 *   node utils/seedCategories.js
 */

import mongoose from "mongoose";
import dotenv from "dotenv";
import Category from "../models/categoryModal.js";

dotenv.config();

// Brochure ki "उपलब्ध सामग्री" list - jaisa hai waisa hi, ek bullet = ek category
const categoryNames = [
  "सभी प्रकार की सामान्य पूजन सामग्री",
  "सभी प्रकार के पूजा के वस्त्र एवं धार्मिक परिधान",
  "पंडित जी, यजमान एवं यजमान पत्नी हेतु विशेष वस्त्र",
  "लड्डू गोपाल एवं सभी देवी-देवताओं की पोशाक एवं श्रृंगार सामग्री",
  "गले के पटके, गऊमुखी, पूजन झोली, आसन एवं झंडे",
  "सभी प्रकार के पूजन बर्तन",
  "चांदी, पीतल, तांबा, लोहा एवं अष्टधातु के पूजन सामग्री",
  "अन्य धातु एवं स्टील (इंट्रोन) के धार्मिक सामान",
  "लकड़ी के पूजन में उपयोगी सभी सामान",
  "मिट्टी के पूजन में लगने वाले सभी प्रकार के सामान",
  "सभी प्रकार की देवी-देवताओं की मूर्तियां",
  "सभी प्रकार की धार्मिक पुस्तकें",
  "अनेक प्रकार के गिफ्ट आइटम",
];

// Hindi text se slugify khali string deta hai (Devanagari transliterate nahi karta),
// isliye yahan manually unique slug bana rahe hain
const generateSlug = (index) => `category-${index + 1}-${Date.now()}`;

const seedCategories = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB se connect ho gaya.");

    let createdCount = 0;
    let skippedCount = 0;

    for (let i = 0; i < categoryNames.length; i++) {
      const name = categoryNames[i];

      // Agar same naam ki category pehle se exist karti hai to skip karo
      const existing = await Category.findOne({ name, isDeleted: false });

      if (existing) {
        console.log(`Skip kiya (already exists): ${name}`);
        skippedCount++;
        continue;
      }

      await Category.create({
        name,
        slug: generateSlug(i),
        isActive: true,
      });

      console.log(`Add hui: ${name}`);
      createdCount++;
    }

    console.log("\n--- Seeding poori hui ---");
    console.log(`Nayi categories bani: ${createdCount}`);
    console.log(`Pehle se maujood (skip ki gayi): ${skippedCount}`);
  } catch (error) {
    console.error("Seeding mein error aaya:", error.message);
  } finally {
    await mongoose.disconnect();
    console.log("MongoDB se disconnect ho gaya.");
  }
};

seedCategories();