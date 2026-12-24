// templates
export const getTemplatesKey = () => 'templates:all';
export const getTemplateKey = (templateId) => `template:${templateId}`;

// events
export const getUserEventsKey = (userId) => `user:${userId}:events:all`
export const getUserEventKey = (userId, eventId) => `user:${userId}:event:${eventId}`

// websites
export const getUserWebsiteKey = (userId, websiteId) => `user:${userId}:website:${websiteId}`;
export const getPublicWebsiteKey = (subdomain) => `website:${subdomain}`