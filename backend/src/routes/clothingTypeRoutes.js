import { Router } from "express";
import {
  getClothingTypes,
  getClothingTypeById,
  addClothingType,
  editClothingType,
  removeClothingType,
} from "../controllers/clothingTypeController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", protect, getClothingTypes);
router.get("/:id", protect, getClothingTypeById);

// Shop Owner only: manage clothing types & prices (per Use Case Diagram)
router.post("/", protect, authorize("owner"), addClothingType);
router.put("/:id", protect, authorize("owner"), editClothingType);
router.patch("/:id", protect, authorize("owner"), editClothingType);
router.delete("/:id", protect, authorize("owner"), removeClothingType);

export default router;
