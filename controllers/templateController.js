const Template = require("../models/templateModel.js");
const { throwError, handleSuccessResponse, handleErrorResponse } = require("../helpers/utils.js");
const { getTemplatesKey, getTemplateKey } = require("../helpers/cacheKeys.js");
const { getCacheAndRespond, setCacheAndRespond, deleteCache } = require("../helpers/cache.js");

// add new template
const addTemplate = async (req, res) => {
    const cacheKey = getTemplatesKey();

    try {
        const { templateName, description, previewImage, sections } = req.body;

        if (!templateName || !description || !previewImage || !sections) {
            throwError(400, "Required: templateName, description, previewImage & sections")
        }

        const newTemplate = new Template({
            templateName,
            description,
            previewImage,
            sections,
        });

        await newTemplate.save();
        await deleteCache(cacheKey);

        handleSuccessResponse(res, 201, "Successfully added template")
    } catch (error) {
        handleErrorResponse(res, error)
    }
}

// get all templates
const getAllTemplates = async (_, res) => {
    const cacheKey = getTemplatesKey();

    try {
        if (await getCacheAndRespond(cacheKey, res, "Successfully fetched templates")) {
            return; // send response and exit on cache hit 
        }

        const templates = await Template.find({})
            .select("-sections")
            .sort({ createdAt: -1 })
            .lean(); // newest first

        return setCacheAndRespond(cacheKey, templates, res, "Successfully fetched templates");
    } catch (error) {
        handleErrorResponse(res, error)
    }
}

// get single template
const getTemplate = async (req, res) => {
    const { templateId } = req.params;
    const cacheKey = getTemplateKey(templateId);

    try {
        if (await getCacheAndRespond(cacheKey, res, "Successfully fetched template")) {
            return; // send response and exit on cache hit 
        }

        const template = await Template.findById(templateId).lean();
        if (!template) {
            throwError(404, "Template not found")
        }

        setCacheAndRespond(cacheKey, template, res, "Successfully fetched tempalte")
    } catch (error) {
        handleErrorResponse(res, error)
    }
};

module.exports = { addTemplate, getAllTemplates, getTemplate }
