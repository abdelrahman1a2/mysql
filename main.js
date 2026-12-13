const express = require('express');
const mysql = require('mysql2/promise');

const app = express();
app.use(express.json());

const DB_NAME = 'store_db';
const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: '',          
};

let pool;

// (Q1) 

async function initDatabase() {
  const conn = await mysql.createConnection(dbConfig);
  await conn.query(`CREATE DATABASE IF NOT EXISTS ${DB_NAME}`);
  await conn.end();

  pool = mysql.createPool({
    ...dbConfig,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
  });

  await pool.query(`
    CREATE TABLE IF NOT EXISTS Suppliers (
      SupplierID INT AUTO_INCREMENT PRIMARY KEY,
      SupplierName VARCHAR(100) NOT NULL,
      ContactNumber VARCHAR(11)
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS Products (
      ProductID INT AUTO_INCREMENT PRIMARY KEY,
      ProductName VARCHAR(100),
      Price DECIMAL(10,2),
      StockQuantity INT,
      SupplierID INT,
      FOREIGN KEY (SupplierID) REFERENCES Suppliers(SupplierID) ON DELETE CASCADE
    )
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS Sales (
      SaleID INT AUTO_INCREMENT PRIMARY KEY,
      ProductID INT,
      QuantitySold INT,
      SaleDate DATE,
      FOREIGN KEY (ProductID) REFERENCES Products(ProductID) ON DELETE CASCADE
    )
  `);

  console.log('Database and tables are ready');
}

// start the server
initDatabase()
  .then(() => {
    app.listen(3000, () => console.log('Server running on http://localhost:3000'));
  })
  .catch((err) => {
    console.error('Could not start:', err.message);
  });

// ------------------------------------------------------------------------------------------

// (Q2) ========>>

// create a product 
app.post('/products', async (req, res) => {
  try {
    const { ProductName, Price, StockQuantity, SupplierID } = req.body;
    const [result] = await pool.query(
      'INSERT INTO Products (ProductName, Price, StockQuantity, SupplierID) VALUES (?, ?, ?, ?)',
      [ProductName, Price, StockQuantity, SupplierID]
    );
    res.status(201).json({ message: 'Product created', id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// get all products
app.get('/products', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM Products');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// get product by id
app.get('/products/:id', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM Products WHERE ProductID = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: 'Product not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// update a product
app.put('/products/:id', async (req, res) => {
  try {
    const { ProductName, Price, StockQuantity, SupplierID } = req.body;
    const [result] = await pool.query(
      'UPDATE Products SET ProductName = ?, Price = ?, StockQuantity = ?, SupplierID = ? WHERE ProductID = ?',
      [ProductName, Price, StockQuantity, SupplierID, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Product not found' });
    res.json({ message: 'Product updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// delete a product
app.delete('/products/:id', async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM Products WHERE ProductID = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Product not found' });
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ------------------------------------------------------------------------------------------

// (Q3) ==========>>>

// create a supplier
app.post('/suppliers', async (req, res) => {
  try {
    const { SupplierName, ContactNumber } = req.body;
    const [result] = await pool.query(
      'INSERT INTO Suppliers (SupplierName, ContactNumber) VALUES (?, ?)',
      [SupplierName, ContactNumber]
    );
    res.status(201).json({ message: 'Supplier created', id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// get all suppliers
app.get('/suppliers', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM Suppliers');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// update supplier
app.put('/suppliers/:id', async (req, res) => {
  try {
    const { SupplierName, ContactNumber } = req.body;
    const [result] = await pool.query(
      'UPDATE Suppliers SET SupplierName = ?, ContactNumber = ? WHERE SupplierID = ?',
      [SupplierName, ContactNumber, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Supplier not found' });
    res.json({ message: 'Supplier updated' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// delete supplier
app.delete('/suppliers/:id', async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM Suppliers WHERE SupplierID = ?', [req.params.id]);
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Supplier not found' });
    res.json({ message: 'Supplier deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ------------------------------------------------------------------------------------------

//(Q4)========>>>>>>


// record a sale
app.post('/sales', async (req, res) => {
  try {
    const { ProductID, QuantitySold, SaleDate } = req.body;
    const [result] = await pool.query(
      'INSERT INTO Sales (ProductID, QuantitySold, SaleDate) VALUES (?, ?, ?)',
      [ProductID, QuantitySold, SaleDate]
    );
    res.status(201).json({ message: 'Sale recorded', id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// get all sales
app.get('/sales', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM Sales');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// get sales of one product
app.get('/sales/product/:productId', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM Sales WHERE ProductID = ?', [req.params.productId]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------------------------------------------------------

//(Q5)=========>>>>>>

// add Category column to Products
app.post('/alter/add-category', async (req, res) => {
  try {
    await pool.query('ALTER TABLE Products ADD COLUMN Category VARCHAR(50)');
    res.json({ message: 'Category column added' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// remove Category column
app.post('/alter/drop-category', async (req, res) => {
  try {
    await pool.query('ALTER TABLE Products DROP COLUMN Category');
    res.json({ message: 'Category column removed' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// change ContactNumber to VARCHAR(15)
app.post('/alter/contact-number', async (req, res) => {
  try {
    await pool.query('ALTER TABLE Suppliers MODIFY ContactNumber VARCHAR(15)');
    res.json({ message: 'ContactNumber changed to VARCHAR(15)' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// add NOT NULL to ProductName
app.post('/alter/product-name-not-null', async (req, res) => {
  try {
    await pool.query('ALTER TABLE Products MODIFY ProductName VARCHAR(100) NOT NULL');
    res.json({ message: 'ProductName is now NOT NULL' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------------------------------------------------------

//(Q6)========>>>>>>


app.post('/seed', async (req, res) => {
  try {
    // (a)  supplier FreshFoods
    const [sup] = await pool.query(
      'INSERT INTO Suppliers (SupplierName, ContactNumber) VALUES (?, ?)',
      ['FreshFoods', '01001234567']
    );
    const supplierId = sup.insertId;

    // (b) three products
    const [milk] = await pool.query(
      'INSERT INTO Products (ProductName, Price, StockQuantity, SupplierID) VALUES (?, ?, ?, ?)',
      ['Milk', 15.00, 50, supplierId]
    );
    await pool.query(
      'INSERT INTO Products (ProductName, Price, StockQuantity, SupplierID) VALUES (?, ?, ?, ?)',
      ['Bread', 10.00, 30, supplierId]
    );
    await pool.query(
      'INSERT INTO Products (ProductName, Price, StockQuantity, SupplierID) VALUES (?, ?, ?, ?)',
      ['Eggs', 20.00, 40, supplierId]
    );

    // (c)
    await pool.query(
      'INSERT INTO Sales (ProductID, QuantitySold, SaleDate) VALUES (?, ?, ?)',
      [milk.insertId, 2, '2025-05-20']
    );

    res.status(201).json({ message: 'Data inserted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------------------------------------------------------

//(Q7)========>>>>>>


app.put('/special/bread-price', async (req, res) => {
  try {
    const [result] = await pool.query("UPDATE Products SET Price = 25.00 WHERE ProductName = 'Bread'");
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Bread not found' });
    res.json({ message: 'Bread price updated to 25.00' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ------------------------------------------------------------------------------------------

//(Q8)========>>>>>>


app.delete('/special/delete-eggs', async (req, res) => {
  try {
    const [result] = await pool.query("DELETE FROM Products WHERE ProductName = 'Eggs'");
    if (result.affectedRows === 0) return res.status(404).json({ message: 'Eggs not found' });
    res.json({ message: 'Eggs deleted' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});



// ------------------------------------------------------------------------------------------

//(Q9)========>>>>>>


app.get('/reports/total-sold', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.ProductName, SUM(s.QuantitySold) AS TotalSold
      FROM Products p
      JOIN Sales s ON p.ProductID = s.ProductID
      GROUP BY p.ProductID, p.ProductName
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ------------------------------------------------------------------------------------------

//(Q10)========>>>>>>


app.get('/reports/highest-stock', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT * FROM Products
      WHERE StockQuantity = (SELECT MAX(StockQuantity) FROM Products)
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});



// ------------------------------------------------------------------------------------------

//(Q11)========>>>>>>


app.get('/reports/suppliers-f', async (req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM Suppliers WHERE SupplierName LIKE 'F%'");
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ------------------------------------------------------------------------------------------

//(Q12)========>>>>>>


app.get('/reports/never-sold', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT * FROM Products
      WHERE ProductID NOT IN (SELECT ProductID FROM Sales)
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});



// ------------------------------------------------------------------------------------------

//(Q12)========>>>>>>


app.get('/reports/sales-details', async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT p.ProductName, s.QuantitySold, s.SaleDate
      FROM Sales s
      JOIN Products p ON s.ProductID = p.ProductID
    `);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ------------------------------------------------------------------------------------------

//(Q13)========>>>>>>

function checkAdmin(req, res, next) {
  if (req.headers['x-admin-key'] !== 'admin123') {
    return res.status(403).json({ message: 'Not allowed' });
  }
  next();
}


// ------------------------------------------------------------------------------------------

//(Q14)========>>>>>>


app.post('/admin/create-user', checkAdmin, async (req, res) => {
  try {
    await pool.query("CREATE USER IF NOT EXISTS 'store_manager'@'localhost' IDENTIFIED BY 'Manager@123'");
    await pool.query(`GRANT SELECT, INSERT, UPDATE ON ${DB_NAME}.* TO 'store_manager'@'localhost'`);
    res.json({ message: 'User store_manager created with SELECT, INSERT, UPDATE' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ------------------------------------------------------------------------------------------

//(Q15)========>>>>>>
app.post('/admin/revoke-update', checkAdmin, async (req, res) => {
  try {
    await pool.query(`REVOKE UPDATE ON ${DB_NAME}.* FROM 'store_manager'@'localhost'`);
    res.json({ message: 'UPDATE permission revoked' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});


// ------------------------------------------------------------------------------------------

//(Q16)========>>>>>>
app.post('/admin/grant-delete-sales', checkAdmin, async (req, res) => {
  try {
    await pool.query(`GRANT DELETE ON ${DB_NAME}.Sales TO 'store_manager'@'localhost'`);
    res.json({ message: 'DELETE permission granted on Sales only' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

