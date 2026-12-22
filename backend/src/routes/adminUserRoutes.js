import { Router } from "express";
import {
  listUsers,
  removeUser,
  updateUser,
} from "../controllers/adminUserController.js";

const router = Router();

router.get("/", listUsers);
router.patch("/:id", updateUser);
router.delete("/:id", removeUser);

export default router;
