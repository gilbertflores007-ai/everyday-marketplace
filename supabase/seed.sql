insert into public.listings (
  id, name, category, category_label, badge, rating, reviews, description,
  price, price_label, action, image, image_alt, is_active, sort_order
) values
  ('juniper-table', 'Juniper Table', 'food', 'Cafe · New American', 'NEIGHBORHOOD PICK', 4.9, 248, 'Seasonal plates and the kind of brunch you linger over.', 18, 'From $18', 'Order food', 'assets/juniper-table.svg', 'A colorful table of freshly prepared food', true, 1),
  ('stillwater-studio', 'Stillwater Studio', 'wellness', 'Massage · Wellness', 'AVAILABLE TODAY', 5.0, 96, 'A little reset with thoughtful, restorative bodywork.', 75, 'From $75', 'Book a time', 'assets/stillwater-studio.svg', 'A calm wellness studio with soft natural light', true, 2),
  ('goodhands-home', 'Goodhands Home', 'home', 'Home · Cleaning', 'TRUSTED LOCAL PRO', 4.8, 174, 'Reliable home cleaning, with care in every detail.', 65, 'From $65', 'Book a service', 'assets/goodhands-home.svg', 'A bright, freshly cleaned living space', true, 3),
  ('clay-and-co', 'Clay & Co.', 'experiences', 'Workshop · Creative', 'SMALL GROUPS', 4.9, 62, 'Make something with your hands and meet lovely people.', 42, 'From $42', 'Book a spot', 'assets/clay-and-co.svg', 'Handmade pottery arranged in a ceramics studio', true, 4),
  ('corner-bloom', 'Corner Bloom', 'appointments', 'Florist · Appointments', 'LOCAL FAVORITE', 4.9, 113, 'Seasonal flowers, wrapped by hand and made to brighten a day.', 35, 'From $35', 'Book a visit', 'assets/corner-bloom.svg', 'A fresh bouquet of seasonal flowers', true, 5),
  ('morning-ritual', 'Morning Ritual', 'food', 'Coffee · Bakery', 'JUST AROUND THE CORNER', 4.8, 189, 'Really good coffee and a pastry for the walk home.', 6, 'From $6', 'Order food', 'assets/morning-ritual.svg', 'Fresh coffee and pastries on a cafe counter', true, 6),
  ('petal-and-pour', 'Petal & Pour', 'experiences', 'Experience · Social', 'WEEKEND FAVORITE', 4.9, 84, 'Sip something lovely and learn to make your own bouquet.', 55, 'From $55', 'Book a spot', 'assets/petal-and-pour.svg', 'A warmly set table ready for a small gathering', true, 7),
  ('the-good-cut', 'The Good Cut', 'appointments', 'Barber · Appointments', 'OPEN THIS WEEK', 4.9, 137, 'A great cut, a good chat, and a little time for yourself.', 38, 'From $38', 'Book a time', 'assets/the-good-cut.svg', 'A welcoming neighborhood barbershop', true, 8)
on conflict (id) do update set
  name = excluded.name,
  category = excluded.category,
  category_label = excluded.category_label,
  badge = excluded.badge,
  rating = excluded.rating,
  reviews = excluded.reviews,
  description = excluded.description,
  price = excluded.price,
  price_label = excluded.price_label,
  action = excluded.action,
  image = excluded.image,
  image_alt = excluded.image_alt,
  is_active = excluded.is_active,
  sort_order = excluded.sort_order;
