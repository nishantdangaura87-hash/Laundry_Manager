import { Router } from "express";
import { authorize } from "../middleware/authMiddleware.js";
import {
  getOrders,
  getCollectionQueue,
  getOrderById,
  createOrder,
  editOrder,
  changeOrderStatus,
  changeCollectionDate,
  markOrderCollected,
  removeOrder,
} from "../controllers/orderController.js";

const router = Router();

router.get("/", getOrders);
router.get("/collection", getCollectionQueue);
router.get("/:id", getOrderById);
router.post("/", createOrder);
router.put("/:id", editOrder);
router.patch("/:id/status", changeOrderStatus);
router.patch("/:id/collection-date", changeCollectionDate);
router.patch("/:id/collect", markOrderCollected);
router.delete("/:id", authorize("owner"), removeOrder);

export default router;
