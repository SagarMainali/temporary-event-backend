// templates
export const getTemplatesKey = () => 'templates:all';
export const getTemplateKey = (templateId) => `template:${templateId}`;

// events
export const getUserEventsKey = (userId) => `user:${userId}:event:all`;
export const getUserEventKey = (userId, eventId) => `user:${userId}:event:${eventId}`;

// websites
export const getUserWebsiteKey = (userId, websiteId) => `user:${userId}:website:${websiteId}`;
export const getPublicWebsiteKey = (subdomain) => `website:subdomain:${subdomain}` // public
export const getUserWebsiteSectionKey = (userId, websiteId, sectionId) => `user:${userId}:website:${websiteId}:section:${sectionId}`;
export const getUserPublishedWebsitesKey = (userId) => `user:${userId}:website:published`;
export const getUserSubmissionsKey = (userId) => `user:${userId}:submission:all`;
export const getSubdomainOrganizerKey = (subdomain) => `organizer:subdomain:${subdomain}`; // public