require('dotenv').config();
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const Org = require('./models/Organization');
const Event = require('./models/Event');
const Ticket = require('./models/TicketCategory');
const { defaultPage } = require('./lib/defaults');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const upsert = async (email, data, password) => Org.findOneAndUpdate({ email }, { ...data, email, passwordHash: await bcrypt.hash(password, 12) }, { upsert: true, new: true });
  await upsert(process.env.ADMIN_EMAIL || 'admin@eventhub.local', { name: 'Platform Admin', role: 'admin', phone: '+910000000000' }, process.env.ADMIN_PASSWORD || 'Admin@12345');
  const org = await upsert('demo@eventhub.local', { name: 'Demo Tech Club', role: 'org', phone: '+919876543210', description: 'Student tech community.' }, 'Demo@12345');
  if (!(await Event.findOne({ slug: 'techfest-2027' }))) {
    const page = defaultPage(); page.heading = 'TechFest 2027'; page.tagline = 'Two days of talks, workshops and a hackathon.'; page.highlights = ['20+ speakers', 'Hands-on workshops', '24h hackathon'];
    page.sections[0].content = 'TechFest brings together students and professionals to learn, build and network.';
    const e = await Event.create({ org: org._id, name: 'TechFest 2027', slug: 'techfest-2027', description: 'Annual tech festival.', category: 'Technology', date: '2027-02-20', startTime: '09:00', endTime: '18:00', mode: 'offline', venue: 'Convention Centre, New Delhi', organizerName: 'Demo Tech Club', contactEmail: 'hello@example.com', status: 'published', page });
    await Ticket.create([{ event: e._id, name: 'General', quantity: 100 }, { event: e._id, name: 'Student Pass', quantity: 50 }, { event: e._id, name: 'VIP', quantity: 10 }]);
  }
  console.log('Seeded. Admin and demo org are ready.');
  await mongoose.disconnect();
})();
