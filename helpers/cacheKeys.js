// templates
export const templates = 'templates:all';
export const template = (templateId) => `template:${templateId}`;

// events
export const userEventsKey = (userId) => `user:${userId}:events:all`
export const userEvent = (userId, eventId) => `user:${userId}:event:${eventId}`
