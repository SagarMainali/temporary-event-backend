const express = require("express");
const { addTemplate, getAllTemplates, getTemplate } = require("../controllers/templateController.js");

const router = express.Router();

router
    .post("/add", addTemplate)
    .get("/all", getAllTemplates)
    .get("/:templateId", getTemplate)

module.exports = router;
