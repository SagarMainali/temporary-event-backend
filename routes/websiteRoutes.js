const express = require("express");
const {
    cloneWebsiteFromTemplate, getWebsite, updateSection, getPublicWebsite, deleteWebsite, publishWebsite, unpublishWebsite, getPublishedWebsites, handleFormSubmission, getSection, saveWebsite, getSubmissions
} = require("../controllers/websiteController.js");
const { authenticate } = require("../middleware/auth.js");
const upload = require('../middleware/fileUpload.js');

const router = express.Router();

router
    .get("/:subdomain/public", getPublicWebsite)
    .get("/published", authenticate, getPublishedWebsites)
    .get("/:websiteId/section/:sectionId", authenticate, getSection)
    .get("/:websiteId/private", authenticate, getWebsite)
    .post("/create", authenticate, cloneWebsiteFromTemplate)
    .patch("/:websiteId/save", authenticate, saveWebsite)
    .patch("/:websiteId/section/:sectionId", authenticate, upload.any(), updateSection)
    .delete("/:websiteId/delete", authenticate, deleteWebsite)
    .patch("/:websiteId/publish", authenticate, publishWebsite)
    .patch("/:websiteId/unpublish", authenticate, unpublishWebsite)
    .post("/sendEmail", handleFormSubmission)
    .get("/submissions", authenticate, getSubmissions)

module.exports = router;