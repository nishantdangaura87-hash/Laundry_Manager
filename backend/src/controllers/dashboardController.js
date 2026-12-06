import { getDashboardSummary } from "../models/orderModel.js";

export async function getDashboard(req, res) {
  const data = await getDashboardSummary();
  res.json(data);
}
