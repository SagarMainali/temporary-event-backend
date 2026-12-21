const Template = require("../models/templateModel.js");
const { throwError, handleSuccessResponse, handleErrorResponse } = require("../helpers/utils.js");
const { templates, template } = require("../helpers/cacheKeys.js");
const { getCacheAndRespond, setCacheAndRespond, deleteCache } = require("../helpers/cache.js");

// add new template
const addTemplate = async (req, res) => {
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
        await deleteCache("templates:all");

        handleSuccessResponse(res, 201, "Successfully added template")
    } catch (error) {
        handleErrorResponse(res, error)
    }
}

// get all templates
const getAllTemplates = async (_, res) => {
    const cacheKey = templates;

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
    const cacheKey = template(templateId);

    try {
        if (await getCacheAndRespond(cacheKey, res, "Successfully fetched template")) {
            console.log('cache hit')
            return; // send response and exit on cache hit 
        }

        const template = await Template.findById(templateId).lean();
        if (!template) {
            throwError(404, "Template not found")
        }

        console.log('cache miss')
        setCacheAndRespond(cacheKey, template, res, "Successfully fetched tempalte")
    } catch (error) {
        handleErrorResponse(res, error)
    }
};

module.exports = { addTemplate, getAllTemplates, getTemplate }
