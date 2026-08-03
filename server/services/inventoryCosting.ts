import { executeSql, queryOne } from '../database';

export interface ProductCostUpdateResult {
  productId: string;
  previousQuantity: number;
  newQuantity: number;
  previousAverageCost: number;
  newAverageCost: number;
  addedQuantity: number;
  purchaseUnitCost: number;
}

/**
 * Pure calculation function for Moving Weighted Average Cost.
 * 
 * Formula:
 * New Average Cost = ((Existing Quantity * Existing Average Cost) + (Purchase Quantity * Purchase Unit Cost)) / (Existing Quantity + Purchase Quantity)
 */
export function calculateMovingWeightedAverageCost(
  existingQuantity: number,
  existingAverageCost: number,
  purchaseQuantity: number,
  purchaseUnitCost: number
): number {
  const prevQty = Math.max(0, Number(existingQuantity) || 0);
  const prevCost = Math.max(0, Number(existingAverageCost) || 0);
  const purQty = Math.max(0, Number(purchaseQuantity) || 0);
  const purCost = Math.max(0, Number(purchaseUnitCost) || 0);
  const newQty = prevQty + purQty;

  if (newQty <= 0) return 0;

  if (prevQty > 0) {
    const existingInventoryValue = prevQty * prevCost;
    const newPurchaseValue = purQty * purCost;
    const totalInventoryValue = existingInventoryValue + newPurchaseValue;
    return Math.round((totalInventoryValue / newQty) * 100) / 100;
  }

  return Math.round(purCost * 100) / 100;
}

/**
 * Calculates and updates the moving weighted average cost of a product whenever an approved purchase is processed.
 * 
 * Moving Weighted Average Formula:
 * New Average Cost = ((Existing Quantity * Existing Average Cost) + (Purchase Quantity * Purchase Unit Cost)) / (Existing Quantity + Purchase Quantity)
 *
 * Immutability Guarantee:
 * Historical sale records (`sales` and `sale_items`) permanently store `unit_purchase_cost` and `total_purchase_cost`
 * captured at the exact moment of sale. Updating the product's moving average cost for future inventory does NOT modify
 * past sale historical records.
 */
export function calculateAndUpdateMovingAverageCost(
  db: any,
  productId: string,
  purchaseQuantity: number,
  purchaseUnitCost: number,
  nowIsoString: string = new Date().toISOString()
): ProductCostUpdateResult | null {
  const product = queryOne<any>(db, 'SELECT * FROM products WHERE id = ?', [productId]);
  if (!product) return null;

  const previousQuantity = Math.max(0, Number(product.current_quantity) || 0);
  const previousAverageCost = Math.max(0, Number(product.purchase_cost) || 0);

  const newAverageCost = calculateMovingWeightedAverageCost(
    previousQuantity,
    previousAverageCost,
    purchaseQuantity,
    purchaseUnitCost
  );
  const newQuantity = previousQuantity + purchaseQuantity;

  // Persist updated quantity and weighted average cost to the product catalog
  executeSql(
    db,
    'UPDATE products SET current_quantity = ?, purchase_cost = ?, updated_at = ? WHERE id = ?',
    [newQuantity, newAverageCost, nowIsoString, productId]
  );

  return {
    productId,
    previousQuantity,
    newQuantity,
    previousAverageCost,
    newAverageCost,
    addedQuantity: purchaseQuantity,
    purchaseUnitCost
  };
}
