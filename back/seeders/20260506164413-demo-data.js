'use strict';
const { v4: uuidv4 } = require('uuid');
const bcrypt = require('bcryptjs');

module.exports = {
  async up(queryInterface, Sequelize) {
    const adminId = uuidv4();
    const techIds = [uuidv4(), uuidv4(), uuidv4()];
    const catSolarId = uuidv4();
    const catElecId = uuidv4();
    
    const customerIds = Array.from({ length: 15 }, () => uuidv4());
    const productIds = Array.from({ length: 20 }, () => uuidv4());

    // 1. USERS
    await queryInterface.bulkInsert('Users', [
      { id: adminId, username: 'admin', password: await bcrypt.hash('admin123', 10), role: 'admin', fullName: 'Administrateur Système', createdAt: new Date(), updatedAt: new Date() },
      { id: techIds[0], username: 'amadou', password: await bcrypt.hash('tech123', 10), role: 'technician', fullName: 'Amadou Diallo', createdAt: new Date(), updatedAt: new Date() },
      { id: techIds[1], username: 'jean', password: await bcrypt.hash('tech123', 10), role: 'technician', fullName: 'Jean Koffi', createdAt: new Date(), updatedAt: new Date() },
      { id: techIds[2], username: 'sarah', password: await bcrypt.hash('tech123', 10), role: 'technician', fullName: 'Sarah Mensah', createdAt: new Date(), updatedAt: new Date() }
    ]);

    // 2. CATEGORIES
    await queryInterface.bulkInsert('Categories', [
      { id: catSolarId, name: 'Énergie Solaire', type: 'solar', createdAt: new Date(), updatedAt: new Date() },
      { id: catElecId, name: 'Électronique & Mobile', type: 'electronics', createdAt: new Date(), updatedAt: new Date() }
    ]);

    // 3. CUSTOMERS
    const customerNames = ['Moussa Traoré', 'Alice Yao', 'Koffi Gado', 'Sika Aménou', 'John Doe', 'Marie Curie', 'Robert Smith', 'Fatima Sow', 'Ousmane Sy', 'Tunde Folawiyo', 'Aliko Dangote', 'Tony Elumelu', 'Strive Masiyiwa', 'Patrice Motsepe', 'Folorunsho Alakija'];
    await queryInterface.bulkInsert('Customers', customerIds.map((id, i) => ({
      id,
      name: customerNames[i],
      email: `customer${i}@example.com`,
      phone: `+228 90 ${10 + i} ${20 + i} 30`,
      password: null,
      address: i % 2 === 0 ? 'Lomé, Togo' : 'Kpalimé, Togo',
      city: i % 2 === 0 ? 'Lomé' : 'Kpalimé',
      country: 'Togo',
      points: 100 + i * 10,
      loyaltyLevel: i > 10 ? 'gold' : i > 5 ? 'silver' : 'bronze',
      isActive: true,
      lastLogin: i % 3 === 0 ? new Date(Date.now() - (i * 24 * 60 * 60 * 1000)) : null,
      createdAt: new Date(),
      updatedAt: new Date()
    })));

    // 4. PRODUCTS
    const products = [
      { name: 'Panneau 400W Mono', price: 150000, catId: catSolarId, stock: 20 },
      { name: 'Batterie Gel 200Ah', price: 280000, catId: catSolarId, stock: 8 },
      { name: 'Onduleur Hybrid 5KW', price: 650000, catId: catSolarId, stock: 3 },
      { name: 'Régulateur MPPT 60A', price: 85000, catId: catSolarId, stock: 12 },
      { name: 'Kit Solaire 500W', price: 450000, catId: catSolarId, stock: 5 },
      { name: 'iPhone 15 Pro', price: 950000, catId: catElecId, stock: 4 },
      { name: 'Samsung S23 Ultra', price: 780000, catId: catElecId, stock: 6 },
      { name: 'MacBook Air M2', price: 1200000, catId: catElecId, stock: 2 },
      { name: 'Ecran LED 32"', price: 125000, catId: catElecId, stock: 15 },
      { name: 'Powerbank 20000mAh', price: 25000, catId: catElecId, stock: 50 },
      { name: 'Câble Solaire 6mm2', price: 1200, catId: catSolarId, stock: 200 },
      { name: 'Support Panneau Toit', price: 15000, catId: catSolarId, stock: 40 },
      { name: 'Projecteur LED Solaire', price: 45000, catId: catSolarId, stock: 25 },
      { name: 'Ventilateur Rechargeable', price: 35000, catId: catSolarId, stock: 18 },
      { name: 'Routeur 4G Huawei', price: 65000, catId: catElecId, stock: 10 },
      { name: 'Souris Sans Fil', price: 15000, catId: catElecId, stock: 30 },
      { name: 'Clavier Mécanique', price: 45000, catId: catElecId, stock: 12 },
      { name: 'Casque Bluetooth JBL', price: 55000, catId: catElecId, stock: 8 },
      { name: 'Station Energie Portable', price: 250000, catId: catSolarId, stock: 4 },
      { name: 'Tablette iPad 10th', price: 450000, catId: catElecId, stock: 7 }
    ];

    await queryInterface.bulkInsert('Products', products.map((p, i) => ({
      id: productIds[i],
      name: p.name,
      description: `Description pour ${p.name}`,
      price: p.price,
      stockQuantity: p.stock,
      status: 'available',
      isFeatured: i < 4,
      categoryId: p.catId,
      createdAt: new Date(),
      updatedAt: new Date()
    })));

    // 5. REPAIRS
    const devices = ['iPhone 13', 'Samsung A52', 'Ordinateur HP', 'TV LG 43"', 'Onduleur APC', 'Radio Solaire', 'Tablette Huawei', 'iPhone 11', 'Dell Latitude', 'MacBook Pro'];
    const statuses = ['received', 'diagnosing', 'repairing', 'ready', 'delivered'];
    await queryInterface.bulkInsert('Repairs', Array.from({ length: 10 }, (_, i) => ({
      id: uuidv4(),
      deviceType: devices[i],
      brand: devices[i].split(' ')[0],
      serialNumber: `SN-${1000 + i}`,
      reportedIssue: 'Ne s\'allume pas',
      diagnosis: i > 2 ? 'Problème de circuit de charge' : null,
      status: statuses[i % 5],
      priority: i % 3 === 0 ? 'high' : 'normal',
      estimatedCost: 25000 + (i * 5000),
      receivedAt: new Date(),
      customerId: customerIds[i % 15],
      createdAt: new Date(),
      updatedAt: new Date()
    })));

    // 6. INSTALLATIONS
    await queryInterface.bulkInsert('Installations', Array.from({ length: 8 }, (_, i) => ({
      id: uuidv4(),
      location: `Quartier ${i + 1}, Lomé`,
      gpsCoordinates: `6.12${i}, 1.23${i}`,
      kitType: i % 2 === 0 ? 'Système Résidentiel 3KW' : 'Système Pompage Solaire',
      components: JSON.stringify(['Panneau 400W x4', 'Batterie 200Ah x2', 'Onduleur 3KW']),
      powerCapacity: i % 2 === 0 ? '3 KVA' : '5 HP',
      roofType: 'Tôle',
      status: i < 3 ? 'completed' : 'planned',
      scheduledDate: new Date(Date.now() + (i * 24 * 60 * 60 * 1000)),
      totalPrice: 1200000 + (i * 300000),
      customerId: customerIds[i % 15],
      technicianId: techIds[i % 3],
      createdAt: new Date(),
      updatedAt: new Date()
    })));

    // 7. ORDERS (NEW)
    const orderIds = Array.from({ length: 5 }, () => uuidv4());
    await queryInterface.bulkInsert('Orders', orderIds.map((id, i) => ({
      id,
      orderNumber: `ORD-${2024001 + i}`,
      subtotal: 25000,
      totalAmount: 27000,
      paidAmount: i % 2 === 0 ? 27000 : 0,
      discount: 0,
      tax: 2000,
      paymentMethod: 'cash',
      paymentStatus: i % 2 === 0 ? 'paid' : 'pending',
      status: i % 2 === 0 ? 'paid' : 'pending',
      deliveryAddress: 'Adresse client',
      customerId: customerIds[i],
      createdAt: new Date(),
      updatedAt: new Date()
    })));

    // 8. ORDER ITEMS (NEW)
    const orderItems = [];
    orderIds.forEach((orderId, i) => {
      // Add 2 items per order
      orderItems.push({
        id: uuidv4(),
        quantity: 1,
        unitPrice: 15000,
        totalPrice: 15000,
        orderId: orderId,
        productId: productIds[i % 20],
        createdAt: new Date(),
        updatedAt: new Date()
      });
      orderItems.push({
        id: uuidv4(),
        quantity: 2,
        unitPrice: 5000,
        totalPrice: 10000,
        orderId: orderId,
        productId: productIds[(i + 1) % 20],
        createdAt: new Date(),
        updatedAt: new Date()
      });
    });
    await queryInterface.bulkInsert('OrderItems', orderItems);

    // 9. TRANSACTIONS
    await queryInterface.bulkInsert('CashTransactions', Array.from({ length: 20 }, (_, i) => ({
      id: uuidv4(),
      type: i % 3 === 0 ? 'expense' : 'income',
      amount: 10000 + (Math.random() * 50000),
      description: i % 3 === 0 ? 'Achat consommables' : 'Vente accessoire',
      category: i % 3 === 0 ? 'Achat' : 'Vente',
      date: new Date(Date.now() - (i * 12 * 60 * 60 * 1000)),
      createdAt: new Date(),
      updatedAt: new Date()
    })));
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('CashTransactions', null, {});
    await queryInterface.bulkDelete('OrderItems', null, {});
    await queryInterface.bulkDelete('Orders', null, {});
    await queryInterface.bulkDelete('Installations', null, {});
    await queryInterface.bulkDelete('Repairs', null, {});
    await queryInterface.bulkDelete('Products', null, {});
    await queryInterface.bulkDelete('Customers', null, {});
    await queryInterface.bulkDelete('Categories', null, {});
    await queryInterface.bulkDelete('Users', null, {});
  }
};
