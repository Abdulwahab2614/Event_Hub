const FIELD_TYPES = ['text', 'textarea', 'email', 'phone', 'number', 'dropdown', 'radio', 'checkbox', 'date'];
const CHOICE_TYPES = ['dropdown', 'radio', 'checkbox'];
const SECTION_TYPES = ['about', 'schedule', 'speakers', 'sponsors', 'venue', 'faqs', 'contact'];
const FONTS = ['sans', 'serif', 'rounded', 'mono'];
const TEMPLATES = ['classic', 'modern'];
const SECTION_TITLES = { about: 'About the event', schedule: 'Event schedule', speakers: 'Speakers & guests', sponsors: 'Sponsors', venue: 'Venue details', faqs: 'FAQs', contact: 'Contact us' };

const defaultFields = () => [
  { key: 'full_name', label: 'Full name', type: 'text', required: true },
  { key: 'email', label: 'Email', type: 'email', required: true },
  { key: 'phone', label: 'Phone', type: 'phone', required: false },
];
const defaultSections = () => SECTION_TYPES.map((type) => ({
  id: type, type, title: SECTION_TITLES[type], content: '', items: [],
  enabled: ['about', 'venue', 'contact'].includes(type),
}));
const defaultPage = () => ({
  template: 'classic', heading: '', tagline: '', highlights: [],
  theme: { primary: '#0f766e', background: '#ffffff', text: '#1b1f2a', font: 'sans' },
  sections: defaultSections(),
});
module.exports = { FIELD_TYPES, CHOICE_TYPES, SECTION_TYPES, FONTS, TEMPLATES, SECTION_TITLES, defaultFields, defaultSections, defaultPage };
