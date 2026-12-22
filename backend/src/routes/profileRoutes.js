import { Router } from "express";
import {
  updateAvatar,
  deleteAvatar,
  uploadDocument,
} from "../controllers/profileController.js";
import { uploadAvatar, uploadPdf } from "../middleware/upload.js";
import { checkFileSignature } from "../middleware/checkFileSignature.js";

const router = Router();

router.put("/avatar", uploadAvatar, checkFileSignature, updateAvatar);
router.delete("/avatar", deleteAvatar);
router.put("/document", uploadPdf, checkFileSignature, uploadDocument);

export default router;
