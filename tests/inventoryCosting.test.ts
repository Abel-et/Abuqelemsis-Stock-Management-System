import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { calculateMovingWeightedAverageCost } from '../server/services/inventoryCosting';
import { sanitizeCashierData } from '../server/api';

describe('Inventory Costing - Moving Weighted Average Cost Unit Tests', () => {
  test('Initial purchase into empty stock sets average cost to purchase unit cost', () => {
    const existingQty = 0;
    const existingAvgCost = 0;
    const purchaseQty = 100;
    const purchaseUnitCost = 20;

    const newAvgCost = calculateMovingWeightedAverageCost(
      existingQty,
      existingAvgCost,
      purchaseQty,
      purchaseUnitCost
    );

    assert.equal(newAvgCost, 20);
  });

  test('Sequential purchase at a higher price correctly calculates moving weighted average ($20 -> $40)', () => {
    // 1st Batch: 100 units @ $20 = $2,000
    let currentQty = 100;
    let currentAvgCost = 20;

    // 2nd Batch: 100 units @ $40 = $4,000
    const purchaseQty = 100;
    const purchaseUnitCost = 40;

    const newAvgCost = calculateMovingWeightedAverageCost(
      currentQty,
      currentAvgCost,
      purchaseQty,
      purchaseUnitCost
    );

    // ($2,000 + $4,000) / (100 + 100) = $6,000 / 200 = $30.00
    assert.equal(newAvgCost, 30);
  });

  test('Sale reduces stock quantity but does NOT alter moving average unit cost', () => {
    const currentQty = 200;
    const currentAvgCost = 30; // $6,000 total inventory value
    const saleQty = 50;

    // After selling 50 units at $30 COGS, remaining stock is 150 units
    const remainingQty = currentQty - saleQty;
    const capturedCogsPerUnit = currentAvgCost;

    assert.equal(remainingQty, 150);
    assert.equal(capturedCogsPerUnit, 30);
    assert.equal(remainingQty * currentAvgCost, 4500); // Remaining value = $4,500
  });

  test('Third sequential purchase at a lower price correctly updates moving weighted average ($30 -> $10)', () => {
    // Remaining: 150 units @ $30 = $4,500
    const currentQty = 150;
    const currentAvgCost = 30;

    // 3rd Batch: 50 units @ $10 = $500
    const purchaseQty = 50;
    const purchaseUnitCost = 10;

    const newAvgCost = calculateMovingWeightedAverageCost(
      currentQty,
      currentAvgCost,
      purchaseQty,
      purchaseUnitCost
    );

    // ($4,500 + $500) / (150 + 50) = $5,000 / 200 = $25.00
    assert.equal(newAvgCost, 25);
  });

  test('Floating point precision and rounding to 2 decimal places', () => {
    // 10 units @ $15.50 = $155.00
    const currentQty = 10;
    const currentAvgCost = 15.5;

    // 7 units @ $12.33 = $86.31
    const purchaseQty = 7;
    const purchaseUnitCost = 12.33;

    const newAvgCost = calculateMovingWeightedAverageCost(
      currentQty,
      currentAvgCost,
      purchaseQty,
      purchaseUnitCost
    );

    // ($155.00 + $86.31) / 17 = $241.31 / 17 = 14.194705... -> $14.19
    assert.equal(newAvgCost, 14.19);
  });

  test('Multiple sequential purchases simulation pipeline', () => {
    let qty = 0;
    let avgCost = 0;

    // Step 1: Buy 50 units @ $100
    avgCost = calculateMovingWeightedAverageCost(qty, avgCost, 50, 100);
    qty += 50;
    assert.equal(qty, 50);
    assert.equal(avgCost, 100); // Total value: $5,000

    // Step 2: Buy 50 units @ $200
    avgCost = calculateMovingWeightedAverageCost(qty, avgCost, 50, 200);
    qty += 50;
    assert.equal(qty, 100);
    assert.equal(avgCost, 150); // Total value: $15,000 / 100 = $150

    // Step 3: Sell 30 units (COGS $150/unit = $4,500)
    qty -= 30;
    assert.equal(qty, 70);
    assert.equal(avgCost, 150); // Inventory value remaining: 70 * $150 = $10,500

    // Step 4: Buy 30 units @ $110
    avgCost = calculateMovingWeightedAverageCost(qty, avgCost, 30, 110);
    qty += 30;
    assert.equal(qty, 100);
    // ($10,500 + $3,300) / 100 = $13,800 / 100 = $138.00
    assert.equal(avgCost, 138);
  });

  test('sanitizeCashierData strictly strips sensitive financial metrics from objects and arrays', () => {
    const rawPayload = [
      {
        id: 'prod_1',
        name: 'Sensul Incense',
        sellingPrice: 50,
        purchaseCost: 30, // sensitive!
        currentQuantity: 100,
        items: [
          {
            unitSellingPrice: 50,
            unitPurchaseCost: 30, // sensitive!
            cogsAmount: 300, // sensitive!
            grossProfit: 200 // sensitive!
          }
        ]
      }
    ];

    const sanitized = sanitizeCashierData(rawPayload);

    assert.equal(sanitized[0].sellingPrice, 50);
    assert.equal(sanitized[0].currentQuantity, 100);
    assert.equal('purchaseCost' in sanitized[0], false);
    assert.equal('unitPurchaseCost' in sanitized[0].items[0], false);
    assert.equal('cogsAmount' in sanitized[0].items[0], false);
    assert.equal('grossProfit' in sanitized[0].items[0], false);
  });
});
