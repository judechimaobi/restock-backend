const express = require('express');
const router = express.Router();
const axios = require("axios");
const { put, del } = require("@vercel/blob"); // Import Vercel Blob
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// const password = '12345678';
// const saltRounds = 10;

// bcrypt.hash(password, saltRounds, function(err, hash) {
//   if (err) {
//     console.error('Error hashing password:', err);
//   } else {
//     console.log('Hashed password:', hash);
//   }
// });


// Endpoint: Get all products
router.get("/", (req, res) => res.send("Admin routes are connected."));


// CATEGORIES ENDPOINTS

// Endpoint to Create a Category
router.post("/create-category", async (req, res) => {
  try {
    const { category_name, description } = req.body;
    const file = req.files?.categoryImage;

    if (!category_name || !description || !file) {
      return res.status(400).json({ message: "All fields are required, including an image." });
    }
    // Upload image to Vercel Blob Storage
    let img_url;
    try {
      const blob = await put(`categories/${file.name}`, file.data, { access: "public" });
      img_url = blob.url;
    } catch (uploadError) {
      console.error("Image upload failed:", uploadError);
      return res.status(500).json({ message: "Image upload failed." });
    }
    // Insert category into the database
    try {
      const categoryRes = await req.db.query(
        "INSERT INTO categories (category_name, description, image_url) VALUES (?, ?, ?)",
        [category_name, description, img_url]
      );

      res.status(201).json({
        message: "Category added successfully",
        category_id: categoryRes.insertId,
        img_url,
      });
    } catch (dbError) {
      console.error("Database insertion failed:", dbError);
      return res.status(500).json({ message: "Database error." });
    }
  } catch (err) {
    console.error("Unexpected error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
});



// Rerieve categories
router.get('/categories', async (req, res) => {
  const query = `SELECT * FROM categories`;

  try {
    const results = await req.db.query(query);
    res.json(results);
  } catch (err) {
    console.error('Error fetching categories:', err.message);
    res.status(500).send('Server Error');
  }
});



// Endpoint to Update a Category
router.put("/update-category/:id", async (req, res) => {
  try {
    const categoryId = req.params.id;
    const { category_name, description } = req.body;
    const file = req.files?.categoryImage;

    // Get existing image URL
    const existing = await req.db.query("SELECT image_url FROM categories WHERE category_id = ?", [categoryId]);
    if (existing.length === 0) {
      return res.status(404).json({ message: "Category not found." });
    }

    let newImageUrl = existing[0].image_url;

    // If a new image is uploaded
    if (file) {
      try {
        // Upload new image
        const blob = await put(`categories/${file.name}`, file.data, { access: "public" });
        newImageUrl = blob.url;

        // Delete old image from blob
        const oldBlobKey = new URL(existing[0].image_url).pathname.slice(1); // remove leading "/"
        await del(oldBlobKey);
      } catch (imageError) {
        console.error("Image update failed:", imageError);
        return res.status(500).json({ message: "Image update failed." });
      }
    }

    // Update DB
    await req.db.query(
      "UPDATE categories SET category_name = ?, description = ?, image_url = ? WHERE category_id = ?",
      [category_name, description, newImageUrl, categoryId]
    );

    res.json({ message: "Category updated successfully", image_url: newImageUrl });
  } catch (err) {
    console.error("Update failed:", err);
    res.status(500).json({ message: "Server error." });
  }
});







// Endpoint to Update a Bundle Item
router.put("/bundle/update-bundle-item", async (req, res) => {
  try {
    const { bundle_id, bundle_item_id, quantity } = req.body;
    // Update DB
    await req.db.query(
      "UPDATE bundle_items SET quantity = ? WHERE bundle_id = ? AND bundle_item_id = ?",
      [quantity, bundle_id, bundle_item_id]
    );
    res.json({ message: "Bundle item updated successfully" });
  } catch (err) {
    console.error("Update failed:", err);
    res.status(500).json({ message: "Server error." });
  }
});


// Endpoint to Delete a Category
router.delete("/delete-category/:id", async (req, res) => {
  try {
    const categoryId = req.params.id;

    // Fetch existing image URL
    const existing = await req.db.query("SELECT image_url FROM categories WHERE category_id = ?", [categoryId]);
    if (existing.length === 0) {
      return res.status(404).json({ message: "Category not found." });
    }

    const blobKey = new URL(existing[0].image_url).pathname.slice(1); // remove leading "/"

    // Delete image from Blob Storage
    try {
      await del(blobKey);
    } catch (blobErr) {
      console.warn("Image deletion from blob failed:", blobErr.message);
    }

    // Delete category from DB
    await req.db.query("DELETE FROM categories WHERE category_id = ?", [categoryId]);


    res.json({ message: "Category deleted successfully" });
  } catch (err) {
    console.error("Delete failed:", err);
    res.status(500).json({ message: "Server error." });
  }
});




















// PRODUCT ENDPOINTS


// Endpoint to Add a Product
router.post("/add-product", async (req, res) => {
  try {
    const { name, description, local_name } = req.body;
    const category_id = Number(req.body.category_id); // Convert category_id to number
    const file = req.files?.productImage;

    if (!name || !description || isNaN(category_id) || !file) {
      return res.status(400).json({ message: "All fields are required, including an image." });
    }

    let img_url;
    try {
      const blob = await put(`products/${file.name}`, file.data, { access: "public" });
      img_url = blob.url;
    } catch (uploadError) {
      console.error("Image upload failed:", uploadError);
      return res.status(500).json({ message: "Image upload failed." });
    }

    try {
      const productRes = await req.db.query(
        "INSERT INTO products (category_id, name, description, image_url, local_name) VALUES (?, ?, ?, ?, ?)",
        [category_id, name, description, img_url, local_name]
      );

      res.status(201).json({
        message: "Product added successfully",
        product_id: productRes.insertId,
        img_url,
      });
    } catch (dbError) {
      console.error("Database insertion failed:", dbError);
      return res.status(500).json({ message: "Database error." });
    }
  } catch (err) {
    console.error("Unexpected error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
});



// Endpoint to Retrieve All Products
router.get('/all-products', async (req, res) => {
  const query = `
    SELECT * FROM products
    ORDER BY product_id DESC
  `;

  try {
    const results = await req.db.query(query);
    res.status(200).json(results);
  } catch (err) {
    console.error('Error fetching products:', err.message);
    res.status(500).json({ error: 'Server Error', details: err.message });
  }
});


// Update a Product
router.put("/update-product/:id", async (req, res) => {
  try {
    const productId = req.params.id;
    const { category_id, name, local_name, description } = req.body;
    const file = req.files?.productImage;

    // Get existing product
    const existing = await req.db.query("SELECT image_url FROM products WHERE product_id = ?", [productId]);
    // console.log("Query result (raw):", existing);

    if (existing.length === 0) {
      return res.status(404).json({ message: "Product not found." });
    }
    
    let imageUrl = existing[0].image_url;

    if (file) {
      try {
        const blob = await put(`products/${file.name}`, file.data, { access: "public" });
        imageUrl = blob.url;

        const oldBlobKey = new URL(existing[0].image_url).pathname.slice(1);
        await del(oldBlobKey);
      } catch (err) {
        console.error("Product image upload failed:", err.message);
        return res.status(500).json({ message: "Image upload failed." });
      }
    }

    await req.db.query(
      "UPDATE products SET category_id = ?, name = ?, local_name = ?, description = ?, image_url = ? WHERE product_id = ?",
      [category_id, name, local_name, description, imageUrl, productId]
    );

    res.json({ message: "Product updated successfully", image_url: imageUrl });
  } catch (err) {
    console.error("Product update failed:", err.message);
    res.status(500).json({ message: "Server error." });
  }
});


// Delete a Product
router.delete("/delete-product/:id", async (req, res) => {
  try {
    const productId = req.params.id;

    const existing = await req.db.query("SELECT image_url FROM products WHERE product_id = ?", [productId]);
    if (existing.length === 0) {
      return res.status(404).json({ message: "Product not found." });
    }
    const blobKey = new URL(existing[0].image_url).pathname.slice(1);
    try {
      await del(blobKey);
    } catch (err) {
      console.warn("Product image deletion failed:", err.message);
    }
    await req.db.query("DELETE FROM products WHERE product_id = ?", [productId]);
    res.json({ message: "Product deleted successfully." });
  } catch (err) {
    console.error("Product delete failed:", err.message);
    res.status(500).json({ message: "Server error." });
  }
});













// PRODUCT TYPES ENDPOINTS

// Endpoint to Add a ProductType
router.post("/add-product-type", async (req, res) => {
  try {
    const { product_id, name, local_name, unit, price } = req.body;
    const file = req.files?.productImage;

    if (!name || !unit || !file || !price) {
      return res.status(400).json({ message: "All fields are required, including an image and price." });
    }

    // Upload image to Vercel Blob Storage
    let img_url;
    try {
      const blob = await put(`product-types/${file.name}`, file.data, { access: "public" });
      img_url = blob.url;
    } catch (uploadError) {
      console.error("Image upload failed:", uploadError);
      return res.status(500).json({ message: "Image upload failed." });
    }
    // Insert product type into the database
    try {
      const productRes = await req.db.query(
        "INSERT INTO producttypes (product_id, name, local_name, image_url, unit) VALUES (?, ?, ?, ?, ?)",
        [product_id, name, local_name, img_url, unit]
      );

      const type_id = productRes.insertId;

      const sku = `PROD-00${type_id}`;
      await req.db.query(
        "UPDATE producttypes SET sku = ? WHERE type_id = ?",
        [sku, type_id]
      );
      await req.db.query(
        "INSERT INTO inventory (type_id, price) VALUES (?, ?)",
        [type_id, price]
      );

      res.status(201).json({
        message: "Product type added and inventory created successfully",
        productType: {
          type_id,
          product_id,
          name,
          local_name,
          image_url: img_url,
          unit,
          sku: `PROD-00${type_id}`,
          price, // optional: for client use
        },
      });
    } catch (dbError) {
      console.error("Database insertion failed:", dbError);
      return res.status(500).json({ message: "Database error." });
    }
  } catch (err) {
    console.error("Unexpected error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
});




// GET /producttypes?ids=1,2,3           THIS MUST COME FIRST BEFORE /producttypes/:product_id

router.get('/producttypes/bulk', async (req, res) => {
  // read ids from the query‑string
  const raw = req.query.ids || '';
  const typeIds = raw.split(',').map(n => parseInt(n.trim(), 10)).filter(n => !isNaN(n));

  if (typeIds.length === 0) {
    return res.status(400).send('Invalid type IDs');
  }

  // build IN (…) placeholders
  const placeholders = typeIds.map(() => '?').join(',');
  const query = `
    SELECT
      pt.type_id,
      pt.name AS type_name,
      pt.sku,
      pt.discount,
      pt.local_name,
      pt.image_url,
      inv.quantity,
      inv.price,
      pt.unit
    FROM producttypes pt
    LEFT JOIN inventory inv ON pt.type_id = inv.type_id
    WHERE pt.type_id IN (${placeholders})
  `;

  try {
    const rows = await req.db.query(query, typeIds);
    if (rows.length === 0) return res.status(404).send('No product types found');
    res.json(rows);
  } catch (err) {
    console.error('bulk GET failed:', err);
    res.status(500).send('Server error');
  }
});




// New Endpoint: Retrieve producttypes by Product ID
router.get('/producttypes/:product_id', async (req, res) => {
  try {
    const productId = req.params.product_id;

    // Validate product ID
    if (isNaN(productId)) {
      return res.status(400).send('Invalid product ID');
    }

    const query = `
      SELECT 
        producttypes.type_id,
        producttypes.name AS type_name,
        producttypes.sku,
        producttypes.discount,
        producttypes.local_name,
        producttypes.image_url,
        inventory.quantity,
        inventory.price,
        inventory.availability,
        producttypes.unit AS unit
      FROM producttypes
      LEFT JOIN inventory ON producttypes.type_id = inventory.type_id
      WHERE producttypes.product_id = ?
    `;

    // Execute the query
    const results = await req.db.query(query, [productId]);

    // Check if results are empty
    if (results.length === 0) {
      return res.status(404).send('No product types found for the given product ID');
    }

    // Return the results
    res.json(results);
  } catch (err) {
    console.error('Error fetching product types:', err.message);
    res.status(500).send('Server Error');
  }
});












// router.get('/producttypes/bulk', async (req, res) => {
//   try {
//     if (!req.query.ids) {
//       return res.status(400).send('You must supply ?ids=1,2,3');
//     }

//     const typeIds = req.query.ids
//       .split(',')
//       .map(n => parseInt(n.trim(), 10))
//       .filter(n => !isNaN(n));

//     if (typeIds.length === 0) {
//       return res.status(400).send('Invalid type IDs');
//     }

//     // Create ?,?,?… placeholders the same length as typeIds
//     const placeholders = typeIds.map(() => '?').join(',');

//     const query = `
//       SELECT
//         pt.type_id,
//         pt.name        AS type_name,
//         pt.sku,
//         pt.discount,
//         pt.local_name,
//         pt.image_url,
//         inv.quantity,
//         inv.price,
//         pt.unit         AS unit
//       FROM producttypes pt
//       LEFT JOIN inventory inv ON pt.type_id = inv.type_id
//       WHERE pt.type_id IN (${placeholders})
//     `;

//     /* ---------- 3. Execute & respond ---------- */
//     const [results] = await req.db.query(query, typeIds);

//     if (results.length === 0) {
//       return res.status(404).send('No product types found for the given type IDs');
//     }

//     res.json(results);
//   } catch (err) {
//     console.error('Error fetching product types:', err);
//     res.status(500).send('Server Error');
//   }
// });


















router.get('/producttypes/:type_id', async (req, res) => {
  try {
    const typeId = req.params.type_id;

    // Validate product ID
    if (isNaN(typeId)) {
      return res.status(400).send('Invalid type ID');
    }

    const query = `
      SELECT 
        producttypes.type_id,
        producttypes.name AS type_name,
        producttypes.sku,
        producttypes.discount,
        producttypes.local_name,
        producttypes.image_url,
        inventory.quantity,
        inventory.price,
        producttypes.unit AS unit
      FROM producttypes
      LEFT JOIN inventory ON producttypes.type_id = inventory.type_id
      WHERE producttypes.type_id = ?
    `;

    // Execute the query
    const [results] = await req.db.query(query, [typeId]);

    // Check if results are empty
    if (results.length === 0) {
      return res.status(404).send('No product types found for the given type ID');
    }

    // Return the results
    res.json(results);
  } catch (err) {
    console.error('Error fetching product types:', err.message);
    res.status(500).send('Server Error');
  }
});





// Retrieve producttypes by Product ID
router.get('/bundle/producttypes/:type_id', async (req, res) => {
  try {
    const typeId = req.params.type_id;

    // Validate product ID
    if (isNaN(typeId)) {
      return res.status(400).send('Invalid type ID');
    }

    const query = `
      SELECT 
        producttypes.type_id,
        producttypes.name AS type_name,
        producttypes.sku,
        producttypes.discount,
        producttypes.local_name,
        producttypes.image_url,
        inventory.quantity,
        inventory.price,
        producttypes.unit AS unit
      FROM producttypes
      LEFT JOIN inventory ON producttypes.type_id = inventory.type_id
      WHERE producttypes.type_id = ?
    `;

    // Execute the query
    const [results] = await req.db.query(query, [typeId]);

    // Check if results are empty
    if (results.length === 0) {
      return res.status(404).send('No product types found for the given type ID');
    }

    // Return the results
    res.json(results);
  } catch (err) {
    console.error('Error fetching product types:', err.message);
    res.status(500).send('Server Error');
  }
});


// Update a Product Type
router.put("/update-producttype/:id", async (req, res) => {
  try {
    const typeId = req.params.id;
    const { name, sku, discount, local_name, unit, quantity, price } = req.body;
    const file = req.files?.typeImage;

    const existing = await req.db.query("SELECT image_url FROM producttypes WHERE type_id = ?", [typeId]);
    if (existing.length === 0) {
      return res.status(404).json({ message: "Product type not found." });
    }

    let imageUrl = existing[0].image_url;

    if (file) {
      try {
        const blob = await put(`producttypes/${file.name}`, file.data, { access: "public" });
        imageUrl = blob.url;

        const oldBlobKey = new URL(existing[0].image_url).pathname.slice(1);
        await del(oldBlobKey);
      } catch (err) {
        console.error("Product type image update failed:", err.message);
        return res.status(500).json({ message: "Image upload failed." });
      }
    }

    await req.db.query(
      "UPDATE producttypes SET name = ?, discount = ?, local_name = ?, unit = ?, image_url = ? WHERE type_id = ?",
      [name, discount, local_name, unit, imageUrl, typeId]
    );

    await req.db.query(
      "UPDATE inventory SET quantity = ?, price = ? WHERE type_id = ?",
      [quantity, price, typeId]
    );

    res.json({ message: "Product type updated successfully", image_url: imageUrl });
  } catch (err) {
    console.error("Product type update failed:", err.message);
    res.status(500).json({ message: "Server error." });
  }
});

// Delete a Product Type
router.delete("/delete-producttype/:id", async (req, res) => {
  try {
    const typeId = req.params.id;

    const existing = await req.db.query("SELECT image_url FROM producttypes WHERE type_id = ?", [typeId]);
    if (existing.length === 0) {
      return res.status(404).json({ message: "Product type not found." });
    }

    const blobKey = new URL(existing[0].image_url).pathname.slice(1);

    await req.db.query("DELETE FROM producttypes WHERE type_id = ?", [typeId]);
    await req.db.query("DELETE FROM inventory WHERE type_id = ?", [typeId]);

    try {
      await del(blobKey);
    } catch (err) {
      console.warn("Product type image deletion failed:", err.message);
    }

    res.json({ message: "Product type deleted successfully." });
  } catch (err) {
    console.error("Product type delete failed:", err.message);
    res.status(500).json({ message: "Server error." });
  }
});


router.get('/producttypes/search/:query', async (req, res) => {
  const { query } = req.params;

  try {
    const searchRes = await req.db.query(
      'SELECT type_id, name FROM producttypes WHERE LOWER(name) LIKE ? LIMIT 10',
      [`%${query.toLowerCase()}%`]
    );

    const items = searchRes; // Assuming `req.db.query` returns an array
    res.json({ items });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});










router.post("/bundle/create-bundle", async (req, res) => {
  try {
    const { bundle_name, description } = req.body;
    const file = req.files?.bundleImage;

    if (!bundle_name || !description || !file) {
      return res.status(400).json({ message: "All fields are required, including an image." });
    }

    let img_url;
    try {
      const blob = await put(`bundles/${file.bundle_name}`, file.data, { access: "public" });
      img_url = blob.url;
    } catch (uploadError) {
      console.error("Image upload failed:", uploadError);
      return res.status(500).json({ message: "Image upload failed." });
    }

    try {
      const bundleRes = await req.db.query(
        "INSERT INTO bundles (bundle_name, description, image_url) VALUES (?, ?, ?)",
        [bundle_name, description, img_url]
      );

      res.status(201).json({
        message: "Bundle added successfully",
        bundle_id: bundleRes.insertId,
        img_url,
      });
    } catch (dbError) {
      console.error("Database insertion failed:", dbError);
      return res.status(500).json({ message: "Database error." });
    }
  } catch (err) {
    console.error("Unexpected error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
});




// Endpoint to Update a Bundle
router.put("/bundle/update-bundle/:id", async (req, res) => {
  try {
    const bundleId = req.params.id;
    const { bundle_name, description } = req.body;
    const file = req.files?.bundleImage;

    // Get existing image URL
    const existing = await req.db.query("SELECT image_url FROM bundles WHERE bundle_id = ?", [bundleId]);
    if (existing.length === 0) {
      return res.status(404).json({ message: "Bundle not found." });
    }

    let newImageUrl = existing[0].image_url;

    // If a new image is uploaded
    if (file) {
      try {
        // Upload new image
        const blob = await put(`bundles/${file.name}`, file.data, { access: "public" });
        newImageUrl = blob.url;

        // Delete old image from blob
        const oldBlobKey = new URL(existing[0].image_url).pathname.slice(1); // remove leading "/"
        await del(oldBlobKey);
      } catch (imageError) {
        console.error("Image update failed:", imageError);
        return res.status(500).json({ message: "Image update failed." });
      }
    }

    // Update DB
    await req.db.query(
      "UPDATE bundles SET bundle_name = ?, description = ?, image_url = ? WHERE bundle_id = ?",
      [bundle_name, description, newImageUrl, bundleId]
    );

    res.json({ message: "Bundle updated successfully", image_url: newImageUrl });
  } catch (err) {
    console.error("Update failed:", err);
    res.status(500).json({ message: "Server error." });
  }
});



// Retrieve All Bundles
router.get('/all-bundles', async (req, res) => {
  const query = 'SELECT * FROM bundles';

  try {
    const results = await req.db.query(query);
    res.json(results);
  } catch (err) {
    console.error('Error fetching bundles:', err.message);
    res.status(500).json({ error: 'Server Error' });
  }
});


// Retrieve Bundle Items by ID
// Retrieve Bundle Items by ID and calculate total bundle price
router.get('/bundle/:bundle_id/items', async (req, res) => {
  try {
    const { bundle_id } = req.params;
    // Fetch bundle items and calculate the total price
    const bundleItems = await req.db.query(
      `SELECT 
          bi.bundle_item_id,
          bi.bundle_id,
          bi.type_id,
          pt.name AS product_name,
          pt.local_name,
          pt.discount,
          inv.price AS product_price,
          inv.availability,
          pt.unit,
          pt.image_url,
          bi.quantity,
          (inv.price * bi.quantity) AS total_price
      FROM bundle_items bi
      JOIN producttypes pt ON bi.type_id = pt.type_id
      JOIN inventory inv ON pt.type_id = inv.type_id  -- Linking inventory to get price
      WHERE bi.bundle_id = ?;`,
      [bundle_id]
    );

    // Calculate total bundle price
    const totalBundlePrice = bundleItems.reduce((sum, item) => sum + Number(item.total_price), 0);

    res.json({
      bundle_id,
      total_price: totalBundlePrice.toFixed(2),
      items: bundleItems
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// Endpoint to Add a Product
router.post("/bundle/add-bundle-item", async (req, res) => {
  try {
    const { bundle_id, type_id, quantity } = req.body;
    if (!type_id || !quantity || isNaN(bundle_id)) {
      return res.status(400).json({ message: "All fields are required." });
    }
    const bundleRes = await req.db.query(
      "INSERT INTO bundle_items (bundle_id, type_id, quantity) VALUES (?, ?, ?)",
      [bundle_id, type_id, quantity]
    );
    res.status(201).json({
      message: "Item added successfully",
      bundle_id: bundleRes.insertId,
    });
  } catch (dbError) {
    console.error("Database insertion failed:", dbError);
    return res.status(500).json({ message: "Database error." });
  }
});


// Endpoint to Update a Bundle Item
router.put("/bundle/update-bundle-item", async (req, res) => {
  try {
    const { bundle_id, bundle_item_id, quantity } = req.body;
    // Update DB
    await req.db.query(
      "UPDATE bundle_items SET quantity = ? WHERE bundle_id = ? AND bundle_item_id = ?",
      [quantity, bundle_id, bundle_item_id]
    );
    res.json({ message: "Bundle item updated successfully" });
  } catch (err) {
    console.error("Update failed:", err);
    res.status(500).json({ message: "Server error." });
  }
});


// Delete a Bundle Item
router.delete("/bundle/delete-bundle-item/:id", async (req, res) => {
  try {
    const bundleId = req.params.id;
    await req.db.query("DELETE FROM bundle_items WHERE bundle_item_id = ?", [bundleId]);
    res.json({ message: "Item deleted successfully." });
  } catch (err) {
    console.error("Item delete failed:", err.message);
    res.status(500).json({ message: "Server error." });
  }
});







// ORDERS


router.get('/all-orders', async (req, res) => {
  const query = `
    SELECT 
      orders.*,
      users.first_name,
      users.last_name,
      users.email,
      users.phone,
      users.gender,
      users.dob
    FROM orders
    JOIN users ON orders.user_id = users.id
    ORDER BY orders.created_at DESC
  `;

  try {
    const results = await req.db.query(query);
    res.status(200).json(results);
  } catch (err) {
    console.error('Error fetching orders with user info:', err.message);
    res.status(500).json({ error: 'Server Error', details: err.message });
  }
});




// PATCH /orders/:id/status
router.patch('/orders/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  const ALLOWED = ['pending','processing','shipped','delivered','cancelled','refunded'];
  if (!ALLOWED.includes(status)) {
    return res.status(400).json({ error: 'Invalid order status' });
  }

  try {
    const updateResult = await req.db.query(
      'UPDATE orders SET status = ? WHERE order_id = ?',
      [status, id]
    );

    if (updateResult.affectedRows === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    const rows = await req.db.query(
      'SELECT status FROM orders WHERE order_id = ?',
      [id]
    );
    console.log(rows);
    const row = rows[0];
    res.json({ id, newStatus: row.status });
  } catch (err) {
    console.error('Order-status route error:', err);
    res.status(500).json({ error: 'Server error' });
  }
});



router.get('/order-items/:order_id', async (req, res) => {
  const { order_id } = req.params;

  try {
    const orderItems = await req.db.query(
      'SELECT * FROM order_items WHERE order_id = ?',
      [order_id]
    );

    if (orderItems.length === 0) {
      return res.status(404).json({ message: 'No items found for this order' });
    }

    res.status(200).json({ orderItems });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});








// STATS ENDPOINTS

// Endpoint to retrieve total number of orders, products, and users
router.get('/home-stats', async (req, res) => {
  const query = `
    SELECT 
      (SELECT COUNT(*) FROM orders) AS total_orders,
      (SELECT COUNT(*) FROM products) AS total_products,
      (SELECT COUNT(*) FROM users) AS total_users
  `;

  try {
    const [results] = await req.db.query(query);
    res.status(200).json(results[0] || results);
  } catch (error) {
    console.error('Unexpected Error:', error.message);
    res.status(500).json({ error: 'Unexpected server error', details: error.message });
  }
});

// Endpoint to retrieve total number of categories, products, and product types
router.get('/products-stats', async (req, res) => {
  const query = `
    SELECT 
      (SELECT COUNT(*) FROM categories) AS total_categories,
      (SELECT COUNT(*) FROM products) AS total_products,
      (SELECT COUNT(*) FROM producttypes) AS total_product_types
  `;

  try {
    const results = await req.db.query(query);
    res.status(200).json(results[0] || results);
  } catch (error) {
    console.error('Unexpected Error:', error.message);
    res.status(500).json({ error: 'Unexpected server error', details: error.message });
  }
});

router.get('/orders-stats', async (req, res) => {
  const query = `
    SELECT 
      (SELECT COUNT(*) FROM orders) AS total_orders,
      (SELECT COUNT(*) FROM orders WHERE created_at >= NOW() - INTERVAL 7 DAY) AS last_7_days_orders,
      (SELECT COUNT(*) FROM orders WHERE status NOT IN ('delivered', 'cancelled', 'refunded')) AS pending_orders
  `;
  try {
    const results = await req.db.query(query);
    res.status(200).json(results[0] || results);
  } catch (error) {
    console.error('Unexpected Error:', error.message);
    res.status(500).json({ error: 'Unexpected server error', details: error.message });
  }
});


// Endpoint to get sales stats for the past 7 days
router.get('/report-stats', async (req, res) => {
  const query = `
    SELECT 
      COUNT(*) AS total_orders,
      SUM(subtotal) AS gross_sales,
      SUM(grand_total) AS total_revenue,
      SUM(subtotal - vat - delivery_fee) AS net_sales,
      SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_orders,
      SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS completed_orders,
      SUM(CASE WHEN status = 'canceled' THEN 1 ELSE 0 END) AS cancelled_orders,
      IF(COUNT(*) > 0, SUM(grand_total) / COUNT(*), 0) AS avg_order_value
    FROM orders
    WHERE created_at >= NOW() - INTERVAL 30 DAY
  `;

  try {
    const results = await req.db.query(query);
    res.status(200).json(results[0] || results);
  } catch (error) {
    console.error('Unexpected Error:', error.message);
    res.status(500).json({ error: 'Unexpected server error', details: error.message });
  }
});


// Endpoint to get revenue stats for the past 30 days
router.get('/revenue-last-30-days', async (req, res) => {
  const query = `
    SELECT 
      DATE(created_at) AS order_date, 
      SUM(grand_total) AS total_revenue
    FROM orders
    WHERE created_at >= NOW() - INTERVAL 30 DAY
    GROUP BY order_date
    ORDER BY order_date ASC;
  `;

  try {
    const results = await req.db.query(query); // ✅ Use await here

    // Create a map for quick lookup
    const revenueMap = new Map(
      results.map(({ order_date, total_revenue }) => [order_date, total_revenue])
    );

    // Generate the last 30 days array
    const revenueData = Array.from({ length: 30 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (29 - i)); // Go back in time
      const day = date.toLocaleString('en-US', { weekday: 'short' }); // Mon, Tue, etc.
      const dayNum = date.getDate();

      // Add suffix (st, nd, rd, th)
      const suffix = ["th", "st", "nd", "rd"][
        (dayNum % 10 > 3 || Math.floor(dayNum / 10) === 1) ? 0 : dayNum % 10
      ];
      const formattedDate = `${day}, ${dayNum}${suffix}`;

      const revenue = revenueMap.get(date.toISOString().split("T")[0]) || 0;

      return { date: formattedDate, revenue };
    });

    res.status(200).json(revenueData);
  } catch (error) {
    console.error("Error fetching revenue data:", error.message);
    res.status(500).json({ error: "Server Error", details: error.message });
  }
});






// Get User Stats
router.get("/user-stats", async (req, res) => {
  const query = `
    SELECT 
      (SELECT COUNT(*) FROM users) AS total_users,
      (SELECT COUNT(*) FROM users WHERE last_log_in >= NOW() - INTERVAL 30 DAY) AS active_users,
      (SELECT COUNT(*) FROM users WHERE created_at >= NOW() - INTERVAL 30 DAY) AS new_users
  `;

  try {
    const [results] = await req.db.query(query);
    res.status(200).json(results[0] || results);
  } catch (error) {
    console.error("Unexpected Error:", error.message);
    res.status(500).json({ error: "Unexpected server error", details: error.message });
  }
});

// Get Daily User Acquisition for Last 30 Days
router.get("/user-acquisition", async (req, res) => {
  const query = `
    SELECT 
      DATE_FORMAT(created_at, '%a, %D') AS date, 
      COUNT(*) AS new_users
    FROM users
    WHERE created_at >= NOW() - INTERVAL 30 DAY
    GROUP BY DATE(created_at)
    ORDER BY created_at ASC
  `;

  try {
    const results = await req.db.query(query);
    res.status(200).json(results);
  } catch (error) {
    console.error("Unexpected Error:", error.message);
    res.status(500).json({ error: "Unexpected server error", details: error.message });
  }
});

// Get All Users
router.get("/all-users", async (req, res) => {
  const query = `
    SELECT 
      user_id, name, email, created_at, last_log_in
    FROM users
    ORDER BY created_at DESC
  `;

  try {
    const [results] = await req.db.query(query);
    res.status(200).json(results[0] || results);
  } catch (error) {
    console.error("Unexpected Error:", error.message);
    res.status(500).json({ error: "Unexpected server error", details: error.message });
  }
});






// Admin Login
router.post('/admin-login', async (req, res) => {
  const { email, password } = req.body;

  try {
    // Get only required fields
    const adminRes = await req.db.query(
      'SELECT id, first_name, last_name, email, role, password FROM admins WHERE email = ?',
      [email]
    );

    const admin = adminRes[0];

    if (!admin) {
      return res.status(400).json({ message: 'Admin account not found' });
    }

    // console.log(admin) 

    if (!admin.password) {
      return res.status(400).json({ message: 'Admin does not have a password set' });
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Update last_login and is_active
    await req.db.query(
      'UPDATE admins SET last_login = NOW(), is_active = 1 WHERE id = ?',
      [admin.id]
    );

    // Create JWT token
    const token = jwt.sign(
      { id: admin.id, role: admin.role },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    // Return admin details (excluding password)
    const safeAdmin = {
      id: admin.id,
      first_name: admin.first_name,
      last_name: admin.last_name,
      username: admin.username,
      email: admin.email,
      role: admin.role,
    };

    res.json({ token, admin: safeAdmin });

  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});



// Fetch an admin details 
router.get('/admin-details/:id', async (req, res) => {
  const { id } = req.params;

  try {
    // let adminRes = await req.db.query('SELECT * FROM admins WHERE id = ?', [id]);
    // const admin = adminRes[0];  // Get the first record if any
    const rows = await req.db.query('SELECT * FROM admins WHERE id = ?', [id]);
    const admin = rows[0];
    if (!admin) {
      return res.status(404).json({ message: 'Admin not found' });
    }
    res.json({ admin });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server error');
  }
});


// Endpoint to Update Admin Profile
router.post("/update-admin-profile", async (req, res) => {
  try {
    const { admin_id, first_name, last_name } = req.body;
    const file = req.files?.profileImage;

    if (!admin_id || !first_name || !last_name) {
      return res.status(400).json({ message: "Admin ID, first name, and last name are required." });
    }
    let img_url;
    if (file) {
      // Upload image to Vercel Blob Storage
      try {
        const blob = await put(`admins/${file.name}`, file.data, { access: "public" });
        img_url = blob.url;
      } catch (uploadError) {
        console.error("Image upload failed:", uploadError);
        return res.status(500).json({ message: "Image upload failed." });
      }
    }

    // Update admin in the database
    try {
      const query = `
        UPDATE admins 
        SET first_name = ?, last_name = ?
        ${img_url ? ", image_url = ?" : ""} 
        WHERE id = ?
      `;
      const params = img_url
        ? [first_name, last_name, img_url, admin_id]
        : [first_name, last_name, admin_id];

      await req.db.query(query, params);
      res.status(200).json({
        message: "Admin profile updated successfully",
        first_name,
        last_name,
        ...(img_url && { image_url: img_url })
      });
    } catch (dbError) {
      console.error("Database update failed:", dbError);
      return res.status(500).json({ message: "Database error." });
    }
  } catch (err) {
    console.error("Unexpected error:", err.message);
    res.status(500).json({ message: "Server error." });
  }
});






router.patch('/availability/:table/:id', async (req, res) => {
  const { table, id } = req.params;

  const tableConfig = {
    inventory: 'type_id',
    products: 'product_id',
    producttypes: 'type_id',
    categories: 'category_id',
    bundles: 'bundle_id',
    bundle_items: 'bundle_item_id',
  };

  if (!tableConfig.hasOwnProperty(table)) {
    return res.status(400).json({ error: 'Invalid table name' });
  }

  const idColumn = tableConfig[table];

  try {
    // Toggle availability and return the new value
    const updateQuery = `
      UPDATE ${table}
      SET availability = NOT availability
      WHERE ${idColumn} = ?
    `;

    await req.db.query(updateQuery, [id]);

    // Fetch the new value
    const [result] = await req.db.query(
      `SELECT availability FROM ${table} WHERE ${idColumn} = ?`,
      [id]
    );

    const newAvailability = result?.availability;

    res.json({ id, table, newAvailability });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: 'Server error' });
  }
});




router.get('/billingaddress/:id', async (req, res) => {
  const { id } = req.params;

  const query = `
    SELECT * FROM billingaddresses 
    WHERE user_id = ? 
    ORDER BY id ASC
  `;

  try {
    // Convert db.query to a promise if not already using a promise-based driver
    const [results] = await req.db.query(query, [id]);

    res.json(results); // Return retrieved rows
  } catch (err) {
    console.error('Error fetching billing addresses:', err.message);
    res.status(500).json({ error: 'Server Error' });
  }
});



module.exports = router;
