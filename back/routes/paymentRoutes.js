const express = require('express');
const router = express.Router();
const Flutterwave = require('flutterwave-node-v3');
const { Order, CashTransaction } = require('../models');
const sequelize = require('../config/database');

const flw = new Flutterwave(process.env.FLW_PUBLIC_KEY, process.env.FLW_SECRET_KEY);

// Mock payment data - in production, this should be a database model
const payments = [];

// Initialize Flutterwave payment
router.post('/flutterwave/init', async (req, res) => {
  try {
    const { amount, currency = 'XOF', orderId, customer } = req.body;
    const txRef = `order_${orderId}_${Date.now()}`;
    const redirectUrl = `${req.protocol}://${req.get('host')}/api/payments/flutterwave/callback?orderId=${orderId}`;

    const payload = {
      tx_ref: txRef,
      amount: amount.toString(),
      currency,
      redirect_url: redirectUrl,
      customer: {
        email: customer?.email || 'client@example.com',
        phonenumber: customer?.phone || '',
        name: customer?.name || customer?.fullName || 'Client'
      },
      meta: {
        orderId
      },
      customizations: {
        title: 'Solar ERP Paiement',
        description: `Paiement commande ${orderId}`
      }
    };

    const response = await flw.Payment.initialize(payload);

    if (response.status === 'success') {
      res.json({ link: response.data.link, txRef });
    } else {
      res.status(400).json({ error: response.message || 'Erreur Flutterwave' });
    }
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

router.get('/flutterwave/callback', async (req, res) => {
  try {
    const { status, tx_ref, transaction_id, orderId } = req.query;

    if (status !== 'successful') {
      return res.redirect(`${process.env.FRONTEND_URL}/orders?payment=failed&orderId=${orderId || ''}`);
    }

    const verifyResponse = await flw.Transaction.verify({ id: transaction_id, tx_ref });
    const paymentData = verifyResponse.data;

    if (!verifyResponse.status || verifyResponse.status !== 'success' || paymentData.status !== 'successful') {
      return res.redirect(`${process.env.FRONTEND_URL}/orders?payment=failed&orderId=${orderId || ''}`);
    }

    const resolvedOrderId = orderId || paymentData.meta?.orderId;
    const amount = Number(paymentData.amount) || 0;

    const t = await sequelize.transaction();
    try {
      const order = await Order.findByPk(resolvedOrderId, { transaction: t });
      if (order) {
        await order.update({ status: 'paid', paidAmount: amount, paymentMethod: 'card' }, { transaction: t });
      }

      await CashTransaction.create({
        type: 'income',
        amount,
        description: `Paiement Flutterwave ${resolvedOrderId}`,
        category: 'Sales',
        date: new Date()
      }, { transaction: t });

      await t.commit();

      if (order && global.sendWebSocketNotification) {
        global.sendWebSocketNotification(order.customerId, {
          title: 'Paiement reçu',
          body: `Votre commande ${order.orderNumber} a été payée avec succès.`,
          type: 'payment'
        });
      }

      if (global.broadcastNotification) {
        global.broadcastNotification({
          title: 'Paiement confirmé',
          body: `Paiement reçu pour la commande ${order?.orderNumber || resolvedOrderId}.`
        });
      }
    } catch (err) {
      await t.rollback();
      console.error('Error updating order after payment callback:', err);
    }

    res.redirect(`${process.env.FRONTEND_URL}/orders?payment=success&orderId=${resolvedOrderId}`);
  } catch (error) {
    console.error('Flutterwave callback error:', error);
    res.redirect(`${process.env.FRONTEND_URL}/orders?payment=failed&orderId=${req.query.orderId || ''}`);
  }
});

// Process payment
router.post('/', async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { orderId, amount, paymentMethod, currency = 'FCFA', status = 'pending', notes } = req.body;

    const payment = {
      id: `pay_${Date.now()}`,
      orderId,
      amount,
      paymentMethod,
      currency,
      status,
      transactionId: `txn_${Date.now()}`,
      paymentDate: new Date(),
      notes
    };

    payments.push(payment);

    const order = await Order.findByPk(orderId, { transaction: t });
    if (order) {
      await order.update({ status: 'paid', paidAmount: amount }, { transaction: t });
      await CashTransaction.create({
        type: 'income',
        amount,
        description: `Paiement ${order.orderNumber}`,
        category: 'Sales',
        date: new Date()
      }, { transaction: t });
    }

    await t.commit();
    res.json(payment);
  } catch (error) {
    await t.rollback();
    res.status(400).json({ error: error.message });
  }
});

// Get payment by ID
router.get('/:id', async (req, res) => {
  try {
    const payment = payments.find(p => p.id === req.params.id);
    if (payment) {
      res.json(payment);
    } else {
      res.status(404).json({ error: 'Payment not found' });
    }
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get payments for order
router.get('/order/:orderId', async (req, res) => {
  try {
    const orderPayments = payments.filter(p => p.orderId === req.params.orderId);
    res.json(orderPayments);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Refund payment
router.post('/:id/refund', async (req, res) => {
  try {
    const payment = payments.find(p => p.id === req.params.id);
    if (!payment) {
      return res.status(404).json({ error: 'Payment not found' });
    }

    const { amount } = req.body;
    const refundAmount = amount || payment.amount;

    const refund = {
      id: `ref_${Date.now()}`,
      paymentId: payment.id,
      amount: refundAmount,
      status: 'completed',
      refundDate: new Date(),
      originalAmount: payment.amount,
      remainingBalance: payment.amount - refundAmount
    };

    payment.status = refundAmount === payment.amount ? 'refunded' : 'partially_refunded';

    res.json(refund);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Verify mobile money payment
router.post('/verify-mobile-money', async (req, res) => {
  try {
    const { transactionId, phoneNumber } = req.body;

    // In production, call actual mobile money provider API
    // (Orange Money, Maroc Telecom, etc.)
    // For now, simulate success
    
    res.json({
      success: true,
      transactionId,
      phoneNumber,
      status: 'verified',
      timestamp: new Date()
    });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

module.exports = router;
